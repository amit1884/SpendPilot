import { apiUrl } from "./sseClient";
import type { BrandDataset, SpendMap } from "../types/mmm";

export interface Session { token: string; email: string; demo?: boolean }
export interface Member { email: string; role: "owner" | "member" }
export interface Workspace { id: string; name: string; role: Member["role"] }
export interface Scenario { brand: BrandDataset; liveSpendMap: SpendMap; imported: boolean }

export async function workspaceApi<T>(path: string, token?: string, method = "GET", body?: object): Promise<T> {
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (body) headers.set("Content-Type", "application/json");
  const response = await fetch(apiUrl + "/api" + path, {
    method, headers, body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    const detail = typeof error.detail === "string" ? error.detail : error.detail?.[0]?.msg;
    throw new Error(detail || `Request failed (${response.status})`);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}
