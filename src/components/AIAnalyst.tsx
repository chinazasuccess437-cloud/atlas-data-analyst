import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ArrowUp, Bot, CircleStop, Sparkles, Stars, Trash2, WandSparkles } from "lucide-react";

type Message = { role: "user" | "assistant"; content: string };
type Props = { datasetName: string; context: string; rowCount: number; columnCount: number };

const suggestions = [
  "Summarise the most important things I should investigate in this dataset.",
  "What statistical analyses would be appropriate for this data?",
  "What limitations should I be aware of before presenting these findings?",
  "Help me turn the available findings into an executive summary."
];

export default function AIAnalyst({ datasetName, context, rowCount, columnCount }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const canAsk = useMemo(() => draft.trim().length > 0 && !busy, [draft, busy]);

  async function send(text = draft) {
    const question = text.trim();
    if (!question || busy) return;
    const next = [...messages, { role: "user" as const, content: question }];
    setMessages(next);
    setDraft("");
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: question,
          context,
          history: messages.slice(-8)
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Atlas could not complete that request.");
      setMessages(current => [...current, { role: "assistant", content: result.answer }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void send();
  }

  return <div className="ai-workspace">
    <div className="ai-intro">
      <div className="ai-orb"><div><Sparkles size={25}/></div></div>
      <div>
        <span className="eyebrow">ATLAS INTELLIGENCE</span>
        <h2>Your AI data analyst.</h2>
        <p>Ask better questions. Understand your data. Make evidence-led decisions.</p>
      </div>
      <div className="ai-model-pill"><span/> AI assistant</div>
    </div>
    <div className="ai-layout">
      <section className="ai-chat panel">
        <div className="ai-chat-head">
          <div className="ai-avatar"><Bot size={18}/></div>
          <div><b>Atlas Analyst</b><small>Reasoning assistant · Dataset-aware</small></div>
          <button className="icon-button" title="Clear conversation" onClick={() => { setMessages([]); setError(""); }}><Trash2 size={16}/></button>
        </div>
        <div className="ai-messages">
          {messages.length === 0 && <div className="ai-welcome">
            <div className="welcome-spark"><WandSparkles size={22}/></div>
            <h3>Let's explore your data.</h3>
            <p>I'm ready to help interpret your current dataset. I use the analysis context Atlas provides, and I'll tell you when the available evidence isn't enough.</p>
            <div className="suggestion-grid">
              {suggestions.map((item, i) => <button key={i} onClick={() => void send(item)}><span>{item}</span><ArrowUp size={14}/></button>)}
            </div>
          </div>}
          {messages.map((message, i) => <div className={`message-row ${message.role}`} key={i}>
            {message.role === "assistant" && <div className="message-avatar"><Sparkles size={14}/></div>}
            <div className="message-bubble">{message.content}</div>
          </div>)}
          {busy && <div className="message-row assistant"><div className="message-avatar"><Sparkles size={14}/></div><div className="message-bubble typing"><i/><i/><i/> <span>Analysing your question…</span></div></div>}
          {error && <div className="ai-error">{error}</div>}
        </div>
        <form className="ai-composer" onSubmit={submit}>
          <textarea value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} placeholder="Ask Atlas about your dataset…" rows={2} maxLength={4000}/>
          <div className="composer-bottom"><span>Enter to send · Shift + Enter for a new line</span><button type="submit" disabled={!canAsk} aria-label="Send message">{busy ? <CircleStop size={17}/> : <ArrowUp size={18}/>}</button></div>
        </form>
      </section>
      <aside className="ai-side">
        <div className="panel context-card">
          <span className="mini-label">ACTIVE DATASET</span>
          <div className="context-file"><div className="context-file-icon">CSV</div><div><b>{datasetName}</b><small>{rowCount > 0 ? "Loaded in this workspace" : "Waiting for a dataset"}</small></div></div>
          <div className="context-metrics"><div><b>{rowCount.toLocaleString()}</b><small>Rows</small></div><div><b>{columnCount}</b><small>Columns</small></div></div>
          <div className="context-note"><span/> {rowCount > 0 ? "Dataset summary available to AI" : "No dataset summary shared yet"}</div>
        </div>
        <div className="panel ai-capabilities">
          <span className="mini-label">WHAT ATLAS CAN HELP WITH</span>
          {["Interpret statistical findings","Explain correlations and trends","Suggest suitable analysis methods","Structure an executive summary"].map((item, i) => <div key={i}><span className="cap-icon"><Stars size={14}/></span>{item}</div>)}
        </div>
        <div className="privacy-note"><span className="privacy-lock">✦</span><p><b>Designed with data minimisation</b>Your original CSV is processed in your browser. Atlas sends a limited summary and your question to the AI provider, not the complete source file.</p></div>
      </aside>
    </div>
  </div>;
}
