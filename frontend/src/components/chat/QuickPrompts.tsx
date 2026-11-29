import { Button } from "../ui/button";
import { ArrowUpRight, ChartNoAxesCombined, CircleAlert, Scissors, TimerReset } from "lucide-react";
import { useAppStore } from "../../store/useAppStore";
import { total } from "../../lib/mmmEngine";

export function QuickPrompts() {
  const { liveSpend, pending, send } = useAppStore();
  const prompts = [
    ["Audit ad waste", "Where am I wasting ad spend right now?", CircleAlert],
    ["Reallocate budget", `Reallocate my ${"₹" + total(liveSpend).toLocaleString("en-IN", { maximumFractionDigits: 2 })} budget to maximize next month's revenue.`, ChartNoAxesCombined],
    ["Stress-test a 20% cut", "I need to cut total ad spend by 20% without tanking sales—what's the safest plan?", Scissors],
    ["Explain YouTube sales", "Why shouldn't I cut YouTube if immediate clicks look slow?", TimerReset],
  ] as const;
  return <div className="quick-prompts">{prompts.map(([label, prompt, Icon]) =>
    <Button variant="outline" key={label} title={prompt} disabled={pending} onClick={() => void send(prompt)}>
      <Icon size={15} /><span>{label}</span><ArrowUpRight size={13} />
    </Button>)}</div>;
}
