import { config } from "../config/env";
import { requestJson } from "../utils/http";

export interface TraceSummary {
  traceId: string;
  rootServiceName?: string;
  rootTraceName?: string;
  startTimeUnixNano?: string;
  durationMs?: number;
}

export interface SearchTracesParams {
  service?: string;
  from?: string;
  to?: string;
  minDuration?: string | number;
  maxDuration?: string | number;
  status?: string;
  limit?: number;
}

export class TempoClient {
  private readonly baseUrl = config.tempoUrl.replace(/\/$/, "");

  async searchTraces(params: SearchTracesParams): Promise<TraceSummary[]> {
    const query = new URLSearchParams();
    if (params.service) {
      query.set("tags", `service.name=${params.service}`);
    }
    if (params.from) query.set("start", toUnixSeconds(params.from));
    if (params.to) query.set("end", toUnixSeconds(params.to));
    if (params.minDuration !== undefined) {
      query.set("minDuration", toDuration(params.minDuration));
    }
    if (params.maxDuration !== undefined) {
      query.set("maxDuration", toDuration(params.maxDuration));
    }
    if (params.status) {
      query.set("tags", appendTag(query.get("tags"), `status.code=${params.status}`));
    }
    query.set("limit", String(Math.min(params.limit ?? config.maxResults, config.maxResults)));

    const url = `${this.baseUrl}/api/search?${query.toString()}`;
    const result = await requestJson<{ traces?: TraceSummary[] }>(url, {}, config.requestTimeoutMs);
    if (!result.ok || !result.data) {
      throw new Error(`Tempo search failed: ${result.error}`);
    }
    return result.data.traces ?? [];
  }

  async getTrace(traceId: string): Promise<unknown> {
    const url = `${this.baseUrl}/api/traces/${encodeURIComponent(traceId)}`;
    const result = await requestJson<unknown>(url, {}, config.requestTimeoutMs);
    if (!result.ok || !result.data) {
      throw new Error(`Tempo trace fetch failed: ${result.error}`);
    }
    return result.data;
  }
}

function toUnixSeconds(value: string): string {
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return value;
  return String(Math.floor(parsed / 1000));
}

function toDuration(value: string | number): string {
  if (typeof value === "number") return `${value}ms`;
  if (/^\d+$/.test(value)) return `${value}ms`;
  return value;
}

function appendTag(existing: string | null, tag: string): string {
  if (!existing) return tag;
  return `${existing} ${tag}`;
}
