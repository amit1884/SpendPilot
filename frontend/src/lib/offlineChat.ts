import type { AgentUIResponse, ChatRequest, Widget } from "../types/mmm";
import { evaluate, optimize, overspend, revenue, weeklySplit } from "./mmmEngine";
import { formatINR, signedINR } from "./formatters";

export const defaultWidgets: Widget[] = ["budget_reallocator", "saturation_curve"];

export function offlineChat({ message, brand, liveSpendMap }: ChatRequest): AgentUIResponse {
  const text = message.toLowerCase();
  const baseline = evaluate(brand, liveSpendMap);
  const focus = brand.channels.find(channel => text.includes(channel.id) || text.includes(channel.name.toLowerCase()));
  const percent = text.match(/(\d+(?:\.\d+)?)\s*(?:%|percent)/);
  const cut = /\b(cut|reduce|reduction|trim|stress)\b/.test(text) && (percent || !focus);
  if (!cut && /lingering|youtube|carry.over|immediate|weeks/.test(text)) {
    const channel = focus ?? brand.channels.find(channel => channel.id === "youtube") ?? brand.channels[0];
    const [first, ...later] = weeklySplit(revenue(liveSpendMap[channel.id], channel), channel.decay);
    return {
      replyMarkdown: `**${channel.name}** projects ${formatINR(first)} in week-one sales and **${formatINR(later.reduce((a, b) => a + b, 0))}** across weeks 2–4. Review the full four-week window before cutting spend.`,
      activeWidgets: [...defaultWidgets, "lingering_impact"], focusedChannelId: channel.id,
    };
  }

  if (cut || /reallocat|optimi[sz]|maximi[sz]|redistribute|rebalance/.test(text)) {
    const amount = text.match(/₹\s*([\d,.]+)\s*(crore|cr\b|lakhs?\b|l\b|k\b)?/);
    const units: Record<string, number> = { crore: 1e7, cr: 1e7, lakh: 1e5, lakhs: 1e5, l: 1e5, k: 1e3 };
    const reduction = percent ? Number(percent[1]) : 20;
    const budget = cut ? baseline.totalSpend * (1 - reduction / 100)
      : amount ? Number(amount[1].replaceAll(",", "")) * (units[amount[2]] ?? 1)
      : baseline.totalSpend;
    if (cut && reduction > 100) return { replyMarkdown: "Supply a cut percentage between 0 and 100.", activeWidgets: defaultWidgets };
    let allocation;
    try {
      allocation = optimize(brand.channels, budget);
    } catch {
      return { replyMarkdown: "Enter a supported INR budget, such as ₹50L.", activeWidgets: defaultWidgets };
    }
    const projection = evaluate(brand, allocation);
    const protectedPercent = baseline.totalRevenue ? 100 * projection.totalRevenue / baseline.totalRevenue : 0;
    return {
      replyMarkdown: cut
        ? `A **${reduction}% spend cut** projects **${formatINR(projection.totalRevenue)}** in monthly revenue, retaining **${protectedPercent.toFixed(1)}%** of baseline sales.`
        : `The **${formatINR(budget)}** allocation projects **${formatINR(projection.totalRevenue)}** in monthly revenue (${signedINR(projection.totalRevenue - baseline.totalRevenue)} vs current projection).`,
      activeWidgets: defaultWidgets, proposedAllocation: allocation,
      scenarioLabel: cut ? `${reduction}% budget cut` : "Revenue-maximizing plan",
    };
  }

  const worst = brand.channels.map(channel => ({ channel, waste: overspend(liveSpendMap[channel.id], channel) }))
    .reduce((a, b) => a.waste >= b.waste ? a : b);
  return {
    replyMarkdown: worst.waste
      ? `**${formatINR(baseline.totalOverspend)}** is beyond the 1.5× Next-Rupee Return threshold. **${worst.channel.name}** has the largest flagged amount at **${formatINR(worst.waste)}**.`
      : "All funded channels are within the 1.5× Next-Rupee Return threshold.",
    activeWidgets: defaultWidgets, focusedChannelId: worst.waste ? worst.channel.id : undefined,
  };
}
