import { create } from "zustand";
import { emptyWorkspaceBrand } from "../data/brands";
import { initialSpend, total } from "../lib/mmmEngine";
import { defaultWidgets, offlineChat } from "../lib/offlineChat";
import type { Scenario } from "../lib/workspaceApi";
import { LiveAgentConfigurationError, streamChat } from "../lib/sseClient";
import type { AgentUIResponse, BrandDataset, SpendMap, StreamStep, Widget } from "../types/mmm";

type AgentMode = "live" | "demo";

interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "error";
  text: string;
  result?: AgentUIResponse;
  source?: AgentMode;
}

interface AppState {
  brand: BrandDataset;
  liveSpend: SpendMap;
  baseline: SpendMap;
  proposed: SpendMap | null;
  scenario: string | null;
  activeWidgets: Widget[];
  focused: string;
  locked: boolean;
  imported: boolean;
  steps: StreamStep[];
  chat: ChatMessage[];
  pending: boolean;
  agentMode: AgentMode;
  access?: { token: string; workspaceId: string; demo: boolean };
  savedScenario: Scenario | null;
  openWorkspace: (token?: string, workspaceId?: string, scenario?: Scenario | null, demo?: boolean) => void;
  setAgentMode: (mode: AgentMode) => void;
  selectBrand: (brand: BrandDataset, imported?: boolean) => void;
  reset: () => void;
  setSpend: (id: string, amount: number) => void;
  apply: (allocation: SpendMap) => void;
  focus: (id: string) => void;
  toggleLock: () => void;
  send: (message: string) => Promise<void>;
}

let request: AbortController | undefined;

function waitForDemoStep(delay: number, signal: AbortSignal) {
  return new Promise<void>(resolve => {
    if (signal.aborted) {
      resolve();
      return;
    }

    const finish = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", finish);
      resolve();
    };
    const timer = setTimeout(finish, delay);
    signal.addEventListener("abort", finish, { once: true });
  });
}

function workspace(brand: BrandDataset, imported = false) {
  const baseline = initialSpend(brand);
  return {
    brand, imported, liveSpend: baseline, baseline, proposed: null, scenario: null,
    activeWidgets: defaultWidgets, focused: brand.channels[0].id, locked: false,
    steps: [], chat: [], pending: false,
  };
}

export const useAppStore = create<AppState>((set, get) => ({
  ...workspace(emptyWorkspaceBrand),
  agentMode: "demo",
  savedScenario: null,
  openWorkspace: (token, workspaceId, scenario, demo = false) => {
    request?.abort();
    set({
      ...workspace(scenario?.brand ?? emptyWorkspaceBrand, scenario?.imported),
      savedScenario: scenario ?? null,
      ...(scenario && { liveSpend: scenario.liveSpendMap }),
      access: token && workspaceId ? { token, workspaceId, demo } : undefined,
      agentMode: "demo",
    });
  },
  setAgentMode: mode => {
    const { agentMode, chat, pending, send } = get();
    if (mode === agentMode) return;
    const lastMessage = chat.at(-1);
    if (pending && lastMessage?.role === "user") {
      request?.abort();
      set({ agentMode: mode, pending: false, chat: chat.slice(0, -1) });
      void send(lastMessage.text);
    } else {
      set({ agentMode: mode });
    }
  },
  selectBrand: (brand, imported) => {
    request?.abort();
    set(workspace(brand, imported));
  },
  reset: () => {
    const { access, savedScenario, openWorkspace } = get();
    openWorkspace(access?.token, access?.workspaceId, savedScenario, access?.demo);
  },
  setSpend: (id, amount) => {
    const { liveSpend, locked } = get();
    const otherSpend = total(liveSpend) - liveSpend[id];
    if (!locked) {
      set({ liveSpend: { ...liveSpend, [id]: amount } });
      return;
    }
    const otherIds = Object.keys(liveSpend).filter(key => key !== id);
    if (!otherIds.length) return;
    const budget = total(liveSpend);
    const allocation: SpendMap = { [id]: Math.min(amount, budget) };
    const remainder = budget - allocation[id];
    let unassigned = remainder;
    for (const key of otherIds.slice(0, -1)) {
      allocation[key] = otherSpend ? remainder * (liveSpend[key] / otherSpend) : remainder / otherIds.length;
      unassigned -= allocation[key];
    }
    allocation[otherIds[otherIds.length - 1]] = Math.max(0, unassigned);
    set({ liveSpend: allocation });
  },
  apply: allocation => set({ liveSpend: { ...allocation } }),
  focus: id => set({ focused: id }),
  toggleLock: () => set(state => ({ locked: !state.locked })),
  send: async raw => {
    const message = raw.trim();
    const { brand, liveSpend, pending, agentMode, access } = get();
    if (!message || pending) return;
    const controller = new AbortController();
    request = controller;
    const id = String(Date.now());
    set(state => ({
      chat: [...state.chat, { id, role: "user", text: message }], pending: true, steps: [],
    }));
    const body = { message, brand, liveSpendMap: liveSpend };
    const onStep = (step: StreamStep) => {
      if (!controller.signal.aborted) set(state => ({ steps: [...state.steps, step] }));
    };
    let result: AgentUIResponse;
    if (agentMode === "demo") {
      onStep({ mode: "offline", status: "Reading your brand and budget" });
      await waitForDemoStep(420, controller.signal);
      if (controller.signal.aborted) return;
      onStep({ mode: "offline", status: "Running the financial scenario" });
      result = offlineChat(body);
      await waitForDemoStep(650, controller.signal);
      if (controller.signal.aborted) return;
      onStep({ mode: "offline", status: "Preparing the answer and charts" });
      await waitForDemoStep(380, controller.signal);
    } else {
      try {
        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(50_000)]);
        result = await streamChat(body, onStep, signal, access);
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error instanceof LiveAgentConfigurationError) {
          set(state => ({
            pending: false,
            chat: [...state.chat, { id: id + "-error", role: "error", text: error.message }],
          }));
          return;
        }
        onStep({ mode: "offline", status: "Live Agent unavailable · completed in Demo Mode" });
        result = offlineChat(body);
      }
    }
    if (controller.signal.aborted) return;
    const source = get().steps.at(-1)?.mode === "adk" ? "live" : "demo";
    set(state => ({
      pending: false,
      chat: [...state.chat, { id: id + "-reply", role: "assistant", text: result.replyMarkdown, result, source }],
      activeWidgets: result.activeWidgets.length ? result.activeWidgets : defaultWidgets,
      focused: brand.channels.some(channel => channel.id === result.focusedChannelId)
        ? result.focusedChannelId! : state.focused,
      proposed: result.proposedAllocation ?? null,
      scenario: result.scenarioLabel ?? null,
    }));
  },
}));
