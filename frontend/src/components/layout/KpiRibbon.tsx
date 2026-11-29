import { Card } from "../ui/card";
import { ArrowDownRight, ArrowUpRight, ChartNoAxesCombined, CircleAlert, Wallet, Zap } from "lucide-react";
import { useAppStore } from "../../store/useAppStore";
import { evaluate } from "../../lib/mmmEngine";
import { formatINR, signedINR } from "../../lib/formatters";

export function KpiRibbon() {
  const { brand, liveSpend, baseline } = useAppStore();
  const metrics = evaluate(brand, liveSpend);
  const delta = metrics.totalRevenue - evaluate(brand, baseline).totalRevenue;
  const cards = [
    { label: "Monthly ad spend", value: formatINR(metrics.totalSpend), note: `Across ${brand.channels.length} channels`, Icon: Wallet, tone: "violet" },
    { label: "Projected revenue", value: formatINR(metrics.totalRevenue), note: "Incl. organic sales", Icon: ChartNoAxesCombined, tone: "mint" },
    { label: "Blended ROAS", value: metrics.blendedRoas.toFixed(2) + "×", note: "Paid revenue / ad spend", Icon: Zap, tone: "blue" },
    { label: "Waste alert", value: formatINR(metrics.totalOverspend), note: "Below 1.5× Next-Rupee Return", Icon: CircleAlert, tone: "amber" },
  ];
  return <section className="kpis" aria-label="Portfolio metrics">{cards.map(({ label, value, note, Icon, tone }) =>
    <Card key={label} className="gap-0 kpi">
      <div className="kpi-top"><span className={`kpi-icon ${tone}`}><Icon size={17} /></span><span>{label}</span></div>
      <div className="kpi-value">{value}{label === "Projected revenue" && Math.abs(delta) >= 1 &&
        <span className={`delta ${delta < 0 ? "negative" : ""}`}>{delta < 0 ? <ArrowDownRight size={12} /> : <ArrowUpRight size={12} />}{signedINR(delta)}</span>}</div>
      <p>{note}</p>
    </Card>)}</section>;
}
