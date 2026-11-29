import { Card } from "../ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { ChartNoAxesCombined } from "lucide-react";
import { CartesianGrid, Line, LineChart, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAppStore } from "../../store/useAppStore";
import { revenue } from "../../lib/mmmEngine";
import { formatINR } from "../../lib/formatters";

export function SaturationCurveWidget() {
  const { brand, liveSpend, focused, focus, proposed } = useAppStore();
  const channel = brand.channels.find(item => item.id === focused) ?? brand.channels[0];
  const current = liveSpend[channel.id];
  const target = proposed?.[channel.id];
  const limit = Math.ceil(Math.max(4_500_000, current, target ?? 0) / 500_000) * 500_000;
  const data = Array.from({ length: 61 }, (_, i) => {
    const spend = (limit * i) / 60;
    return { spend, revenue: revenue(spend, channel) };
  });

  return <Card className="gap-0 py-0 panel chart-panel">
    <div className="panel-heading">
      <span className="section-icon"><ChartNoAxesCombined size={17} /></span>
      <div><h2>Diminishing Returns</h2><p>Projected paid revenue by channel spend</p></div>
      <Select value={channel.id} onValueChange={focus}>
        <SelectTrigger className="chart-select themed-select" aria-label="Chart channel" size="sm">
          <span className="select-channel-dot" style={{ backgroundColor: channel.color }} aria-hidden="true" />
          <SelectValue>{channel.id === "qcomm" ? "Quick-Commerce" : channel.name}</SelectValue>
        </SelectTrigger>
        <SelectContent className="themed-select-menu" position="popper" align="end">
          {brand.channels.map(item => <SelectItem className="themed-select-item" key={item.id} value={item.id}>
            <span className="select-channel-dot" style={{ backgroundColor: item.color }} aria-hidden="true" />
            {item.id === "qcomm" ? "Quick-Commerce" : item.name}
          </SelectItem>)}
        </SelectContent>
      </Select>
    </div>
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart data={data} margin={{ top: 12, right: 15, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="4 5" />
          <XAxis dataKey="spend" type="number" domain={[0, limit]} tickCount={6} tickFormatter={formatINR} tickLine={false} axisLine={false} tickMargin={9} />
          <YAxis width={63} tickFormatter={formatINR} tickLine={false} axisLine={false} tickMargin={8} />
          <Tooltip contentStyle={{ background: "var(--card)", color: "var(--foreground)", border: "1px solid var(--border)", borderRadius: 9 }} labelFormatter={value => "Spend " + formatINR(Number(value))} formatter={value => [formatINR(Number(value)), "Projected sales"]} />
          <Line type="monotone" dataKey="revenue" stroke="var(--chart-primary)" strokeWidth={3} dot={false} isAnimationActive={false} />
          <ReferenceDot x={current} y={revenue(current, channel)} r={6} fill="var(--chart-primary)" stroke="white" strokeWidth={2} />
          {target !== undefined && <ReferenceDot x={target} y={revenue(target, channel)} r={6} fill="white" stroke="var(--chart-primary)" strokeWidth={2} />}
        </LineChart>
      </ResponsiveContainer>
    </div>
    <div className="chart-legend"><span><i />Current spend · {formatINR(current)}</span>
      {target !== undefined && <span><i className="hollow" />AI plan · {formatINR(target)}</span>}</div>
  </Card>;
}
