const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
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

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return json({ error: "Atlas AI is not configured yet. Add GROQ_API_KEY to Vercel environment variables." }, 503);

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
        return [{ role: item.role, content: item.content.slice(0, 1800) }];
      })
    : [];

  const system = [
    "You are Atlas, a careful and practical data-analysis assistant.",
    "Help analysts interpret datasets, choose appropriate statistical methods, and understand results.",
    "Use only the dataset context and calculated results supplied to you. Never invent figures, rows, correlations, tests, or findings.",
    "If the supplied context does not contain enough information to answer, say what additional analysis is needed.",
    "Distinguish association from causation. Explain assumptions and limitations in plain language.",
    "Prefer concise, structured answers. Use Markdown tables only when they materially improve clarity.",
    context ? "Current dataset context (summaries only; not the full source file):\n" + context : "No dataset has been attached to this conversation."
  ].join("\n\n");

  try {
    const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "system", content: system }, ...history, { role: "user", content: message }],
        max_tokens: 900,
        temperature: 0.25,
        stream: false
      }),
      signal: AbortSignal.timeout(45000)
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const providerMessage = typeof data?.error?.message === "string" ? data.error.message : "The AI provider could not complete this request.";
      if (upstream.status === 429) return json({ error: "The AI provider's current free usage limit has been reached. Atlas's non-AI analysis tools remain available; please try again after the provider's limit resets." }, 429);
      return json({ error: providerMessage.slice(0, 350) }, upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502);
    }

    const answer = data?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) return json({ error: "The AI provider returned an empty answer. Please try again." }, 502);
    return json({ answer: answer.trim(), model: MODEL });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown upstream error";
    return json({ error: message.includes("timeout") ? "The AI request timed out. Please try again." : "Atlas could not reach its AI provider. Please try again shortly." }, 502);
  }
}
