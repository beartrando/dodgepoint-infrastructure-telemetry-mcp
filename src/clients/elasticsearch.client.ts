import { config } from "../config/env";
import { requestJson } from "../utils/http";

export interface LogEntry {
  timestamp: string | null;
  service: string | null;
  direction: string | null;
  channel: string | null;
  traceId: string | null;
  spanId: string | null;
  payload: unknown;
}

export interface SearchLogsParams {
  service?: string;
  from?: string;
  to?: string;
  traceId?: string;
  query?: string;
  limit?: number;
}

export interface SearchErrorsParams {
  service?: string;
  from?: string;
  to?: string;
  limit?: number;
}

export class ElasticsearchClient {
  private readonly baseUrl = config.elasticsearchUrl.replace(/\/$/, "");
  private readonly index = config.elasticsearchIndex;
  private readonly auth = Buffer.from(
    `${config.elasticsearchUsername}:${config.elasticsearchPassword}`,
  ).toString("base64");

  private headers(): Record<string, string> {
    return {
      "Content-Type": "application/json",
      Authorization: `Basic ${this.auth}`,
    };
  }

  private capLimit(limit?: number): number {
    const requested = limit ?? config.maxResults;
    return Math.min(Math.max(1, requested), config.maxResults);
  }

  private timeRange(from?: string, to?: string): Record<string, unknown> | undefined {
    if (!from && !to) return undefined;
    const range: Record<string, string> = {};
    if (from) range.gte = from;
    if (to) range.lte = to;
    return { "@timestamp": range };
  }

  async searchLogs(params: SearchLogsParams): Promise<LogEntry[]> {
    const must: unknown[] = [];
    const filter: unknown[] = [];

    if (params.service) {
      filter.push({ term: { "service.keyword": params.service } });
    }
    if (params.traceId) {
      filter.push({ term: { "trace_id.keyword": params.traceId } });
    }

    const range = this.timeRange(params.from, params.to);
    if (range) filter.push({ range });

    if (params.query) {
      must.push({
        multi_match: {
          query: params.query,
          fields: ["channel", "payload.*"],
          type: "best_fields",
        },
      });
    }

    const body = {
      size: this.capLimit(params.limit),
      sort: [{ "@timestamp": { order: "desc" } }],
      query: {
        bool: {
          ...(must.length ? { must } : {}),
          ...(filter.length ? { filter } : {}),
        },
      },
    };

    const result = await requestJson<{ hits?: { hits?: Array<{ _source?: Record<string, unknown> }> } }>(
      `${this.baseUrl}/${this.index}/_search`,
      {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify(body),
      },
      config.requestTimeoutMs,
    );

    if (!result.ok || !result.data) {
      throw new Error(`Elasticsearch search failed: ${result.error}`);
    }

    return (result.data.hits?.hits ?? []).map((hit) => {
      const source = hit._source ?? {};
      return {
        timestamp: (source["@timestamp"] as string) ?? null,
        service: (source.service as string) ?? null,
        direction: (source.direction as string) ?? null,
        channel: (source.channel as string) ?? null,
        traceId: (source.trace_id as string) ?? null,
        spanId: (source.span_id as string) ?? null,
        payload: source.payload ?? null,
      };
    });
  }

  async searchErrors(params: SearchErrorsParams): Promise<LogEntry[]> {
    const filter: unknown[] = [];

    if (params.service) {
      filter.push({ term: { "service.keyword": params.service } });
    }

    const range = this.timeRange(params.from, params.to);
    if (range) filter.push({ range });

    filter.push({ exists: { field: "payload.error" } });

    const body = {
      size: this.capLimit(params.limit),
      sort: [{ "@timestamp": { order: "desc" } }],
      query: {
        bool: { filter },
      },
    };

    const result = await requestJson<{ hits?: { hits?: Array<{ _source?: Record<string, unknown> }> } }>(
      `${this.baseUrl}/${this.index}/_search`,
      {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify(body),
      },
      config.requestTimeoutMs,
    );

    if (!result.ok || !result.data) {
      throw new Error(`Elasticsearch error search failed: ${result.error}`);
    }

    return (result.data.hits?.hits ?? []).map((hit) => {
      const source = hit._source ?? {};
      return {
        timestamp: (source["@timestamp"] as string) ?? null,
        service: (source.service as string) ?? null,
        direction: (source.direction as string) ?? null,
        channel: (source.channel as string) ?? null,
        traceId: (source.trace_id as string) ?? null,
        spanId: (source.span_id as string) ?? null,
        payload: source.payload ?? null,
      };
    });
  }

  async getLogsByTraceId(traceId: string, limit?: number): Promise<LogEntry[]> {
    const body = {
      size: this.capLimit(limit),
      sort: [{ "@timestamp": { order: "asc" } }],
      query: {
        bool: {
          filter: [{ term: { "trace_id.keyword": traceId } }],
        },
      },
    };

    const result = await requestJson<{ hits?: { hits?: Array<{ _source?: Record<string, unknown> }> } }>(
      `${this.baseUrl}/${this.index}/_search`,
      {
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify(body),
      },
      config.requestTimeoutMs,
    );

    if (!result.ok || !result.data) {
      throw new Error(`Elasticsearch trace lookup failed: ${result.error}`);
    }

    return (result.data.hits?.hits ?? []).map((hit) => {
      const source = hit._source ?? {};
      return {
        timestamp: (source["@timestamp"] as string) ?? null,
        service: (source.service as string) ?? null,
        direction: (source.direction as string) ?? null,
        channel: (source.channel as string) ?? null,
        traceId: (source.trace_id as string) ?? null,
        spanId: (source.span_id as string) ?? null,
        payload: source.payload ?? null,
      };
    });
  }
}
