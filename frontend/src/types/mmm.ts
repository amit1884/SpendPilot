export type SpendMap = Record<string, number>;

export interface ChannelConfig {
  id: string;
  name: string;
  color: string;
  currentSpend: number;
  vMax: number;
  gamma: number;
  alpha: number;
  decay: number;
}

export interface BrandDataset {
  id: string;
  name: string;
  category: string;
  baseOrganicRevenue: number;
  channels: ChannelConfig[];
}

export type Widget = "budget_reallocator" | "saturation_curve" | "lingering_impact";

export interface AgentUIResponse {
  replyMarkdown: string;
  activeWidgets: Widget[];
  focusedChannelId?: string | null;
  proposedAllocation?: SpendMap | null;
  scenarioLabel?: string | null;
}

export interface ChatRequest {
  message: string;
  brand: BrandDataset;
  liveSpendMap: SpendMap;
}

export interface StreamStep {
  status: string;
  mode: "adk" | "offline";
}
