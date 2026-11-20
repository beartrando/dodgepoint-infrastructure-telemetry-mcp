export interface AppConfig {
  mcpHost: string;
  mcpPort: number;
  logLevel: string;
  requestTimeoutMs: number;
  maxResults: number;
  maxTimeRangeMs: number;

  elasticsearchUrl: string;
  elasticsearchIndex: string;
  elasticsearchUsername: string;
  elasticsearchPassword: string;

  prometheusUrl: string;
  tempoUrl: string;
}

function env(name: string, fallback?: string): string {
  const value = process.env[name];
  if (value !== undefined && value !== "") return value;
  if (fallback !== undefined) return fallback;
  return "";
}

function envNumber(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const config: AppConfig = {
  mcpHost: env("MCP_HOST", "0.0.0.0"),
  mcpPort: envNumber("MCP_PORT", 3000),
  logLevel: env("LOG_LEVEL", "info"),
  requestTimeoutMs: envNumber("REQUEST_TIMEOUT", 10000),
  maxResults: envNumber("MAX_RESULTS", 100),
  maxTimeRangeMs: envNumber("MAX_TIME_RANGE_MS", 7 * 24 * 60 * 60 * 1000),

  elasticsearchUrl: env("ELASTICSEARCH_URL", "http://elasticsearch:9200"),
  elasticsearchIndex: env(
    "ELASTICSEARCH_MESSAGES_INDEX",
    env("ELASTICSEARCH_INDEX", "tic-tac-toe-uat.service-messages"),
  ),
  elasticsearchUsername: env(
    "ELASTICSEARCH_USERNAME",
    env("ELASTIC_METRICS_USER", "elastic"),
  ),
  elasticsearchPassword: env(
    "ELASTICSEARCH_PASSWORD",
    env("ELASTIC_METRICS_PASSWORD", "changeme"),
  ),

  prometheusUrl: env("PROMETHEUS_URL", "http://prometheus:9090"),
  tempoUrl: env("TEMPO_URL", "http://tempo:3200"),
};
