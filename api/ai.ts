const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const MAX_MESSAGE = 4000;
const MAX_CONTEXT = 7000;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
}

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return json({ error: "Atlas AI is not configured yet. Add GEMINI_API_KEY to the Vercel environment variables." }, 503);
  }

  let body: { message?: unknown; context?: unknown; history?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: "The request body must be valid JSON." }, 400);
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  const context = typeof body.context === "string" ? body.context.slice(0, MAX_CONTEXT) : "";
  if (!message || message.length > MAX_MESSAGE) {
    return json({ error: `Enter a message between 1 and ${MAX_MESSAGE} characters.` }, 400);
  }

  const history = Array.isArray(body.history)
    ? body.history.slice(-8).flatMap((item: any) => {
        if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string") return [];
        return [{
          role: item.role === "assistant" ? "model" : "user",
          parts: [{ text: item.content.slice(0, 1800) }]
        }];
      })
    : [];

  if (history[0]?.role === "model") history.shift();

  const system = [
    "You are Atlas, a careful and practical data-analysis assistant.",
    "Help analysts interpret datasets, choose appropriate statistical methods, and understand results.",
    "Use only the dataset context and calculated results supplied to you. Never invent figures, rows, correlations, tests, or findings.",
    "If the supplied context does not contain enough information to answer, say what additional analysis is needed.",
    "Distinguish association from causation. Explain assumptions and limitations in plain language.",
    "Prefer concise, structured answers. Use Markdown tables only when they materially improve clarity.",
    context ? "Current dataset context (summaries only; not the full source file):\n" + context : "No dataset has been attached to this conversation."
  ].join("\n\n");

  const contents = [
    ...history,
    { role: "user", parts: [{ text: message }] }
  ];

  try {
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`,
      {
        method: "POST",
        headers: {
          "x-goog-api-key": apiKey,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents,
          generationConfig: {
            maxOutputTokens: 1200,
            temperature: 0.25
          }
        }),
        signal: AbortSignal.timeout(45000)
      }
    );

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      if (upstream.status === 429) {
        return json({ error: "Gemini's current request or daily quota has been reached. Atlas's non-AI analysis tools remain available; try again when the quota resets." }, 429);
      }
      if (upstream.status === 503) {
        return json({ error: "Gemini is temporarily busy. Please try your request again shortly." }, 503);
      }
      const providerMessage = typeof data?.error?.message === "string"
        ? data.error.message
        : "Gemini could not complete this request.";
      return json({ error: providerMessage.slice(0, 350) }, upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502);
    }

    const parts = data?.candidates?.[0]?.content?.parts;
    const answer = Array.isArray(parts)
      ? parts.map((part: any) => typeof part?.text === "string" ? part.text : "").join("").trim()
      : "";
    if (!answer) {
      return json({ error: "Gemini returned an empty answer. Please try again." }, 502);
    }

    return json({ answer, model: MODEL });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown upstream error";
    return json({
      error: message.toLowerCase().includes("timeout")
        ? "The AI request timed out. Please try again."
        : "Atlas could not reach Gemini. Please try again shortly."
    }, 502);
  }
}
