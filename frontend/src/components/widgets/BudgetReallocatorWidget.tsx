import { Slider } from "../ui/slider";
import { Switch } from "../ui/switch";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { ArrowDownToLine, Check, LockKeyhole, SlidersHorizontal, UnlockKeyhole } from "lucide-react";
import { useAppStore } from "../../store/useAppStore";
import { nextRupee, total } from "../../lib/mmmEngine";
import { formatINR, signedINR } from "../../lib/formatters";

export function BudgetReallocatorWidget() {
  const { brand, liveSpend, locked, toggleLock, setSpend, focus, proposed, scenario, apply } = useAppStore();
  const applied = proposed && Object.entries(proposed).every(([key, value]) => Math.abs(liveSpend[key] - value) < .01);
  return <Card className="gap-0 py-0 panel budget-panel">
    <div className="panel-heading">
      <span className="section-icon"><SlidersHorizontal size={17} /></span>
      <div><h2>Budget allocation</h2><p>Adjust channel spend to compare outcomes</p></div>
      <label className="lock-button">
        {locked ? <LockKeyhole size={14} /> : <UnlockKeyhole size={14} />}<span>Lock budget</span>
        <Switch size="sm" checked={locked} onCheckedChange={toggleLock} />
      </label>
    </div>
    {proposed && <div className="plan-banner"><span><strong>{scenario ?? "Copilot plan"}</strong> · {formatINR(total(proposed))}</span>
      <Button onClick={() => apply(proposed)} disabled={!!applied}>{applied ? <Check size={14} /> : <ArrowDownToLine size={14} />}{applied ? "Plan applied" : "Apply AI Plan"}</Button></div>}
    <div className="allocation-heading"><span>Channel</span><span>Next-Rupee Return</span></div>
    <div className="channel-list">{brand.channels.map(channel => {
      const value = liveSpend[channel.id];
      const max = Math.max(4_500_000, Math.ceil(Math.max(value, proposed?.[channel.id] ?? 0) / 50_000) * 50_000);
      const score = nextRupee(value, channel);
      const delta = proposed ? proposed[channel.id] - value : 0;
      return <div className="channel-row" key={channel.id} style={{ "--channel": channel.color } as React.CSSProperties}>
        <Button variant="ghost" className="channel-name" onClick={() => focus(channel.id)} title={channel.name}><i />{channel.id === "qcomm" ? "Quick-Commerce" : channel.name}</Button>
        <div className="channel-spend">
          <Slider className="budget-slider" min={0} max={max} step={50_000} value={[value]}
            thumbLabel={channel.name + " spend"} thumbValueText={formatINR(value)}
            onValueChange={([amount]) => setSpend(channel.id, amount)}
            onKeyDown={event => {
              const increase = event.key === "ArrowRight" || event.key === "ArrowUp";
              const decrease = event.key === "ArrowLeft" || event.key === "ArrowDown";
              if (increase || decrease) {
                event.preventDefault();
                setSpend(channel.id, Math.max(0, Math.min(max, value + (increase ? 50_000 : -50_000))));
              }
            }} />
          <span>{formatINR(value)}</span>
        </div>
        <div className="channel-return"><Badge variant="secondary" title="Next-Rupee Return" className={`return-pill ${score < 1.5 ? "low" : score <= 2.5 ? "medium" : "high"}`}>{score.toFixed(2)}×</Badge>
          {Math.abs(delta) >= 1 && <span className="target-delta" title="Change to proposed allocation">{signedINR(delta)}</span>}</div>
      </div>;
    })}</div>
    <div className="allocation-footer"><span>Total allocated</span><strong>{formatINR(total(liveSpend))}</strong></div>
  </Card>;
}
