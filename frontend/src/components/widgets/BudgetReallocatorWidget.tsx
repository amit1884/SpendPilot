import { ArrowDownToLine, Check, LockKeyhole, SlidersHorizontal, UnlockKeyhole } from "lucide-react";
import { useAppStore } from "../../store/useAppStore";
import { nextRupee, total } from "../../lib/mmmEngine";
import { formatINR, signedINR } from "../../lib/formatters";

export function BudgetReallocatorWidget() {
  const { brand, liveSpend, locked, toggleLock, setSpend, focus, proposed, scenario, apply } = useAppStore();
  const applied = proposed && Object.entries(proposed).every(([key, value]) => Math.abs(liveSpend[key] - value) < .01);
  return <section className="panel budget-panel">
    <div className="panel-heading">
      <span className="section-icon"><SlidersHorizontal size={17} /></span>
      <div><h2>Budget allocation</h2><p>Adjust channel spend to compare outcomes</p></div>
      <button className={`lock-button ${locked ? "locked" : ""}`} onClick={toggleLock} aria-pressed={locked} title="Lock Total Budget">
        {locked ? <LockKeyhole size={14} /> : <UnlockKeyhole size={14} />}<span>Lock budget</span><span className="toggle"><i /></span>
      </button>
    </div>
    {proposed && <div className="plan-banner"><span><strong>{scenario ?? "Copilot plan"}</strong> · {formatINR(total(proposed))}</span>
      <button onClick={() => apply(proposed)} disabled={!!applied}>{applied ? <Check size={14} /> : <ArrowDownToLine size={14} />}{applied ? "Plan applied" : "Apply AI Plan"}</button></div>}
    <div className="allocation-heading"><span>Channel</span><span>Next-Rupee Return</span></div>
    <div className="channel-list">{brand.channels.map(channel => {
      const value = liveSpend[channel.id];
      const max = Math.max(4_500_000, Math.ceil(Math.max(value, proposed?.[channel.id] ?? 0) / 50_000) * 50_000);
      const score = nextRupee(value, channel);
      const delta = proposed ? proposed[channel.id] - value : 0;
      return <div className="channel-row" key={channel.id} style={{ "--channel": channel.color } as React.CSSProperties}>
        <button className="channel-name" onClick={() => focus(channel.id)} title={channel.name}><i />{channel.id === "qcomm" ? "Quick-Commerce" : channel.name}</button>
        <div className="channel-spend">
          <input type="range" min={0} max={max} step="any" value={value} aria-label={channel.name + " spend"} aria-valuetext={formatINR(value)}
            style={{ "--progress": `${100 * value / max}%` } as React.CSSProperties}
            onChange={event => setSpend(channel.id, Math.round(Number(event.target.value) / 50_000) * 50_000)}
            onKeyDown={event => {
              const keys: Record<string, number> = { ArrowRight: 50_000, ArrowUp: 50_000, ArrowLeft: -50_000, ArrowDown: -50_000 };
              if (event.key in keys) {
                event.preventDefault();
                setSpend(channel.id, Math.max(0, Math.min(max, value + keys[event.key])));
              }
            }} />
          <span>{formatINR(value)}</span>
        </div>
        <div className="channel-return"><span title="Next-Rupee Return" className={`return-pill ${score < 1.5 ? "low" : score <= 2.5 ? "medium" : "high"}`}>{score.toFixed(2)}×</span>
          {Math.abs(delta) >= 1 && <span className="target-delta" title="Change to proposed allocation">{signedINR(delta)}</span>}</div>
      </div>;
    })}</div>
    <div className="allocation-footer"><span>Total allocated</span><strong>{formatINR(total(liveSpend))}</strong></div>
  </section>;
}
