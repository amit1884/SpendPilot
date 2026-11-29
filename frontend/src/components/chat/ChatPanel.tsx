import { Card } from "../ui/card";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Check, CircleHelp, LoaderCircle, Sparkles } from "lucide-react";
import Markdown from "react-markdown";
import { useAppStore } from "../../store/useAppStore";
import { QuickPrompts } from "./QuickPrompts";

export function ChatPanel() {
  const { chat, pending, steps, send, apply, liveSpend, agentMode, access } = useAppStore();
  const subtitle = agentMode === "live" ? "Live Agent · Gemini 2.5 Flash"
    : access?.demo ? "Demo workspace · simulated responses"
    : "Demo Mode · switch to Live Agent in the top bar";
  const [draft, setDraft] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const feed = bottom.current?.parentElement;
    if (feed) feed.scrollTop = feed.scrollHeight;
  }, [chat, steps]);

  return <Card className="gap-0 py-0 panel chat-panel" role="region" aria-label="Growth Copilot">
    <div className="panel-heading chat-heading">
      <span className="copilot-icon"><Sparkles size={19} /></span>
      <div><h2>Growth Copilot</h2><p>{subtitle}</p></div>
      <span className="chat-help" title="Ask about spend, returns, and sales projections" aria-label="Copilot help"><CircleHelp size={17} /></span>
    </div>
    <div className="chat-feed" role="log" aria-label="Conversation">
      <div className="welcome-icon"><Sparkles size={17} /></div>
      <div className="welcome"><h3>What are we optimizing?</h3>
        <p>Find waste in your ad spend, model a better allocation, or see how a budget cut would affect sales.</p></div>
      <QuickPrompts />
      {chat.map(message => <article key={message.id} className={`message ${message.role}`} role={message.role === "error" ? "alert" : undefined}>
        {message.source && <div className="response-source">{message.source === "live" ? "Live Agent" : "Demo Mode"}</div>}
        {message.role !== "assistant" ? message.text : <Markdown skipHtml disallowedElements={["img", "a"]} unwrapDisallowed>{message.text}</Markdown>}
        {message.result?.proposedAllocation && (() => {
          const plan = message.result.proposedAllocation;
          const applied = Object.entries(plan).every(([key, value]) => Math.abs(liveSpend[key] - value) < .01);
          return <Button variant="link" className="text-action" disabled={applied} onClick={() => apply(plan)}>
            {applied && <Check size={14} />}{applied ? "Plan applied" : "Apply Plan to Sliders"}
          </Button>;
        })()}
      </article>)}
      {pending ? <div className="agent-progress" role="status" aria-label="Analysis progress">
        <div className="agent-progress-title"><Sparkles size={14} />{agentMode === "demo" ? "Demo simulation" : "Live analysis"}</div>
        {(steps.length ? steps : [{ status: "Connecting to the analysis engine" }]).map((step, index, items) =>
          <div className="agent-progress-step" key={index}>
            {index === items.length - 1 ? <LoaderCircle className="agent-spinner" size={14} aria-hidden="true" />
              : <Check size={14} aria-hidden="true" />}
            {step.status.replaceAll("_", " ")}
          </div>)}
      </div> : steps.length > 0 && <div className="steps" aria-label="Execution steps">
        {steps.map((step, index) => <span className="step" key={index}><i />{step.status.replaceAll("_", " ")}</span>)}
      </div>}
      <div ref={bottom} />
    </div>
    <div className="composer-area">
      <form className="composer" onSubmit={event => {
        event.preventDefault();
        if (draft.trim() && !pending) { void send(draft); setDraft(""); }
      }}>
        <Input value={draft} onChange={event => setDraft(event.target.value)} maxLength={2000} placeholder="Ask about your ad spend…" aria-label="Ask about your ad spend" />
        <Button type="submit" aria-label="Send message" disabled={!draft.trim() || pending}><ArrowUp size={19} /></Button>
      </form>
      <p>Projections are estimates based on the selected dataset.</p>
    </div>
  </Card>;
}
