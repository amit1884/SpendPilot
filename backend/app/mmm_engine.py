from math import ceil

from .models import BrandDataset, ChannelConfig

INCREMENT = 25_000
MAX_SPEND = 100_000_000


def calculate_channel_revenue(spend: float, ch: ChannelConfig) -> float:
    strength = spend ** ch.alpha
    return ch.vMax * strength / (strength + ch.gamma ** ch.alpha)


def calculate_next_rupee_return(spend: float, ch: ChannelConfig, step: float = 10_000) -> float:
    return (calculate_channel_revenue(spend + step, ch) - calculate_channel_revenue(spend, ch)) / step


def calculate_channel_overspend(spend: float, ch: ChannelConfig) -> float:
    if calculate_next_rupee_return(spend, ch) >= 1.5:
        return 0
    for index in range(ceil(spend / INCREMENT) - 1, -1, -1):
        probe = index * INCREMENT
        if calculate_next_rupee_return(probe, ch) >= 1.5:
            return spend - probe
    return spend


def calculate_weekly_lingering_split(total_rev: float, decay: float) -> list[float]:
    weights = [1, decay, decay**2, decay**3]
    return [total_rev * weight / sum(weights) for weight in weights]


def evaluate_portfolio(brand: BrandDataset, spend_map: dict[str, float]) -> dict:
    results = {}
    for channel in brand.channels:
        spend = spend_map[channel.id]
        revenue = calculate_channel_revenue(spend, channel)
        results[channel.id] = {
            "spend": spend, "revenue": revenue,
            "averageRoas": revenue / spend if spend else 0,
            "nextRupeeReturn": calculate_next_rupee_return(spend, channel),
            "overspendAmount": calculate_channel_overspend(spend, channel),
            "weeklyCarryover": calculate_weekly_lingering_split(revenue, channel.decay),
        }
    spend = sum(spend_map.values())
    paid_revenue = sum(row["revenue"] for row in results.values())
    return {
        "totalSpend": spend,
        "totalRevenue": paid_revenue + brand.baseOrganicRevenue,
        "blendedRoas": paid_revenue / spend if spend else 0,
        "totalOverspend": sum(row["overspendAmount"] for row in results.values()),
        "channels": results,
    }


def optimize_budget(channels: list[ChannelConfig], target_total_budget: float,
                    min_spend: float = 100_000) -> dict[str, float]:
    if not 0 <= target_total_budget <= MAX_SPEND * len(channels):
        raise ValueError("Target budget is outside the supported range")
    floor = min(min_spend, target_total_budget / len(channels))
    allocation = {channel.id: floor for channel in channels}
    remaining = max(0, target_total_budget - floor * len(channels))
    while remaining > 1e-6:
        best = max(
            (channel for channel in channels if allocation[channel.id] < MAX_SPEND),
            key=lambda channel: calculate_next_rupee_return(allocation[channel.id], channel),
        )
        increment = min(INCREMENT, remaining, MAX_SPEND - allocation[best.id])
        allocation[best.id] += increment
        remaining -= increment
    return allocation
