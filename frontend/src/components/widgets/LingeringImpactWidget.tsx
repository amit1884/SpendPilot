import { Card } from "../ui/card";
import { TimerReset } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAppStore } from "../../store/useAppStore";
import { revenue, weeklySplit } from "../../lib/mmmEngine";
import { formatINR } from "../../lib/formatters";

export function LingeringImpactWidget() {
  const { brand, liveSpend, focused } = useAppStore();
  const channel = brand.channels.find(item => item.id === focused) ?? brand.channels[0];
  const weeks = weeklySplit(revenue(liveSpend[channel.id], channel), channel.decay);
  const data = weeks.map((sale, i) => ({ week: `Week ${i + 1}`, immediate: i === 0 ? sale : 0, lingering: i ? sale : 0 }));

  return <Card className="gap-0 py-0 panel chart-panel">
    <div className="panel-heading">
      <span className="section-icon"><TimerReset size={17} /></span>
      <div><h2>Lingering Sales Effect</h2><p>{channel.name} · Four-week sales projection</p></div>
    </div>
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: 0 }} barSize={38}>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="4 5" />
          <XAxis dataKey="week" tickLine={false} axisLine={false} />
          <YAxis width={63} tickFormatter={formatINR} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={{ background: "var(--card)", color: "var(--foreground)", border: "1px solid var(--border)", borderRadius: 9 }} formatter={(value, key) => [formatINR(Number(value)), key === "immediate" ? "Immediate sales" : "Lingering sales"]} />
          <Bar dataKey="immediate" stackId="sales" fill="var(--chart-primary)" radius={[5, 5, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="lingering" stackId="sales" fill="var(--chart-secondary)" radius={[5, 5, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
    <div className="chart-legend"><span><i />Immediate sales</span><span><i className="soft" />Lingering sales</span></div>
  </Card>;
}
