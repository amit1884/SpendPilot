import type { AgentUIResponse, ChatRequest, StreamStep } from "../types/mmm";

export const apiUrl = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");

export class LiveAgentConfigurationError extends Error {}

export async function streamChat(req: ChatRequest, onStep: (step: StreamStep) => void, signal: AbortSignal, access?: { token: string; workspaceId: string }) {
  const headers = new Headers({ "Content-Type": "application/json", Accept: "text/event-stream" });
  if (access) {
    headers.set("Authorization", `Bearer ${access.token}`);
    headers.set("X-Workspace-Id", access.workspaceId);
  }
  const response = await fetch(apiUrl + "/api/chat/stream", {
    method: "POST", headers,
    body: JSON.stringify(req), signal,
  });
  if (response.status === 503) {
    const error = await response.json().catch(() => null);
    if (error?.detail?.code === "gemini_key_missing" && typeof error.detail.message === "string") {
      throw new LiveAgentConfigurationError(error.detail.message);
    }
  }
  if (!response.ok || !response.body) throw new Error("Backend stream unavailable");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) throw new Error("Stream ended without a final response");
      buffer += value;
      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() ?? "";
      for (const frame of frames) {
        const lines = frame.split(/\r?\n/);
        const event = lines.find(line => line.startsWith("event:"))?.slice(6).trim();
        const data = lines.filter(line => line.startsWith("data:")).map(line => line.slice(5).trimStart()).join("\n");
        if (!data) continue;
        if (event === "step") onStep(JSON.parse(data) as StreamStep);
        if (event === "final") return JSON.parse(data) as AgentUIResponse;
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}
