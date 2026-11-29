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

  return <section className="panel chart-panel">
    <div className="panel-heading">
      <span className="section-icon"><ChartNoAxesCombined size={17} /></span>
      <div><h2>Diminishing Returns</h2><p>Projected paid revenue by channel spend</p></div>
      <select className="chart-select" value={channel.id} onChange={event => focus(event.target.value)} aria-label="Chart channel">
        {brand.channels.map(item => <option key={item.id} value={item.id}>{item.id === "qcomm" ? "Quick-Commerce" : item.name}</option>)}
      </select>
    </div>
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart data={data} margin={{ top: 12, right: 15, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="#edeaf3" strokeDasharray="4 5" />
          <XAxis dataKey="spend" type="number" domain={[0, limit]} tickCount={6} tickFormatter={formatINR} tickLine={false} axisLine={false} tickMargin={9} />
          <YAxis width={63} tickFormatter={formatINR} tickLine={false} axisLine={false} tickMargin={8} />
          <Tooltip labelFormatter={value => "Spend " + formatINR(Number(value))} formatter={value => [formatINR(Number(value)), "Projected sales"]} />
          <Line type="monotone" dataKey="revenue" stroke="#7865df" strokeWidth={3} dot={false} isAnimationActive={false} />
          <ReferenceDot x={current} y={revenue(current, channel)} r={6} fill="#7865df" stroke="white" strokeWidth={2} />
          {target !== undefined && <ReferenceDot x={target} y={revenue(target, channel)} r={6} fill="white" stroke="#7865df" strokeWidth={2} />}
        </LineChart>
      </ResponsiveContainer>
    </div>
    <div className="chart-legend"><span><i />Current spend · {formatINR(current)}</span>
      {target !== undefined && <span><i className="hollow" />AI plan · {formatINR(target)}</span>}</div>
  </section>;
}
