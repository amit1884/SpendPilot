import type { BrandDataset, ChannelConfig, SpendMap } from "../types/mmm";

const increment = 25_000;
export const maxSpend = 100_000_000;

export function revenue(spend: number, channel: ChannelConfig) {
  const strength = spend ** channel.alpha;
  return channel.vMax * strength / (strength + channel.gamma ** channel.alpha);
}

export function nextRupee(spend: number, channel: ChannelConfig) {
  return (revenue(spend + 10_000, channel) - revenue(spend, channel)) / 10_000;
}

export function overspend(spend: number, channel: ChannelConfig) {
  if (nextRupee(spend, channel) >= 1.5) return 0;
  for (let i = Math.ceil(spend / increment) - 1; i >= 0; i--) {
    if (nextRupee(i * increment, channel) >= 1.5) return spend - i * increment;
  }
  return spend;
}

export function weeklySplit(total: number, decay: number) {
  const weights = [1, decay, decay ** 2, decay ** 3];
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map(weight => total * weight / sum);
}

export function total(spend: SpendMap) {
  return Object.values(spend).reduce((a, b) => a + b, 0);
}

export function initialSpend(brand: BrandDataset): SpendMap {
  return Object.fromEntries(brand.channels.map(channel => [channel.id, channel.currentSpend]));
}

export function evaluate(brand: BrandDataset, spend: SpendMap) {
  const paidRevenue = brand.channels.reduce((sum, channel) => sum + revenue(spend[channel.id], channel), 0);
  const totalSpend = total(spend);
  return {
    totalSpend,
    totalRevenue: brand.baseOrganicRevenue + paidRevenue,
    blendedRoas: totalSpend ? paidRevenue / totalSpend : 0,
    totalOverspend: brand.channels.reduce((sum, channel) => sum + overspend(spend[channel.id], channel), 0),
  };
}

export function optimize(channels: ChannelConfig[], target: number): SpendMap {
  if (!Number.isFinite(target) || target < 0 || target > maxSpend * channels.length) {
    throw new RangeError("Budget is outside the supported range");
  }
  const floor = Math.min(100_000, target / channels.length);
  const allocation = Object.fromEntries(channels.map(channel => [channel.id, floor]));
  let remaining = Math.max(0, target - floor * channels.length);
  while (remaining > 1e-6) {
    let best: ChannelConfig | undefined;
    let bestReturn = -Infinity;
    for (const channel of channels) {
      if (allocation[channel.id] >= maxSpend) continue;
      const score = nextRupee(allocation[channel.id], channel);
      if (score > bestReturn) {
        best = channel;
        bestReturn = score;
      }
    }
    if (!best) break;
    const step = Math.min(increment, remaining, maxSpend - allocation[best.id]);
    allocation[best.id] += step;
    remaining -= step;
  }
  return allocation;
}
