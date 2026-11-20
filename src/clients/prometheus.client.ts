import { config } from "../config/env";
import { requestJson } from "../utils/http";

export interface PrometheusResult {
  resultType: string;
  result: unknown;
}

export class PrometheusClient {
  private readonly baseUrl = config.prometheusUrl.replace(/\/$/, "");

  async instantQuery(query: string): Promise<PrometheusResult> {
    const url = `${this.baseUrl}/api/v1/query?query=${encodeURIComponent(query)}`;
    const result = await requestJson<{ data?: PrometheusResult }>(url, {}, config.requestTimeoutMs);
    if (!result.ok || !result.data?.data) {
      throw new Error(`Prometheus instant query failed: ${result.error}`);
    }
    return result.data.data;
  }

  async rangeQuery(
    query: string,
    from: string,
    to: string,
    step: string,
  ): Promise<PrometheusResult> {
    const params = new URLSearchParams({
      query,
      start: toUnixSeconds(from),
      end: toUnixSeconds(to),
      step,
    });
    const url = `${this.baseUrl}/api/v1/query_range?${params.toString()}`;
    const result = await requestJson<{ data?: PrometheusResult }>(url, {}, config.requestTimeoutMs);
    if (!result.ok || !result.data?.data) {
      throw new Error(`Prometheus range query failed: ${result.error}`);
    }
    return result.data.data;
  }

  async getServiceMetrics(service: string, from: string, to: string): Promise<Record<string, unknown>> {
    const metrics = [
      "up",
      "process_cpu_seconds_total",
      "process_resident_memory_bytes",
      "process_open_fds",
    ];

    const output: Record<string, unknown> = {};
    for (const metric of metrics) {
      for (const label of [`service="${service}"`, `job="${service}"`]) {
        const query = `${metric}{${label}}`;
        try {
          const instant = await this.instantQuery(query);
          const series = (instant.result as Array<unknown>) ?? [];
          if (Array.isArray(series) && series.length > 0) {
            output[metric] = series;
            break;
          }
        } catch {
          // ignore missing metric
        }
      }
      if (!(metric in output)) {
        output[metric] = [];
      }
    }

    // Range samples for the first available metric are not required; keep result compact.
    output._range = { from, to };
    return output;
  }
}

function toUnixSeconds(value: string): string {
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return value;
  return String(Math.floor(parsed / 1000));
}
