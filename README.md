# Infrastructure Telemetry MCP Service

Read-only MCP (Model Context Protocol) service that gives AI agents access to
infrastructure telemetry:

- **Elasticsearch** — transport logs (`service-messages` index).
- **Prometheus** — metrics (instant and range queries).
- **Tempo** — distributed traces.

The service never modifies telemetry data and has no write/admin capabilities.

## Run

### Docker Compose (local dev)

The service is included in `docker-compose.yml` / `docker-compose.yml.dist`:

```bash
docker compose up -d infrastructure-telemetry-mcp
```

Health check:

```bash
curl http://localhost:3000/health
```

MCP endpoint (Streamable HTTP):

```text
http://<host>:3000/mcp
```

### Environment variables

| Variable | Default | Description |
|---|---|---|
| `MCP_HOST` | `0.0.0.0` | HTTP bind host |
| `MCP_PORT` | `3000` | HTTP port |
| `LOG_LEVEL` | `info` | Log level |
| `REQUEST_TIMEOUT` | `10000` | External request timeout (ms) |
| `MAX_RESULTS` | `100` | Max results per query |
| `ELASTICSEARCH_URL` | `http://elasticsearch:9200` | Elasticsearch URL |
| `ELASTICSEARCH_MESSAGES_INDEX` | `tic-tac-toe-uat.service-messages` | Logs index |
| `ELASTICSEARCH_USERNAME` | `elastic` | Elasticsearch user |
| `ELASTICSEARCH_PASSWORD` | `changeme` | Elasticsearch password |
| `PROMETHEUS_URL` | `http://prometheus:9090` | Prometheus URL |
| `TEMPO_URL` | `http://tempo:3200` | Tempo HTTP API URL |

## Connect from OpenCode

Add to OpenCode MCP configuration:

```json
{
  "mcpServers": {
    "infrastructure-telemetry": {
      "type": "streamable-http",
      "url": "http://<host>:3000/mcp"
    }
  }
}
```

No authentication is required (service is intended for internal network use only).

## Available MCP tools

### Elasticsearch

- `search_logs` — search logs by service, time range, trace ID, free text.
- `search_errors` — search documents containing `payload.error`.
- `get_log_by_trace_id` — get all logs for a trace ID.

### Prometheus

- `query_metrics` — instant PromQL query.
- `query_metrics_range` — range PromQL query (`from`, `to`, `step`).
- `get_service_metrics` — basic metrics for a service (missing metrics return empty arrays).

### Tempo

- `search_traces` — search traces by service, duration, status, time range.
- `get_trace` — get full trace by trace ID.

## Typical AI workflow

1. Find an error in Elasticsearch (`search_errors` or `search_logs`).
2. Extract `trace_id`.
3. Get related logs (`get_log_by_trace_id`).
4. Get the trace from Tempo (`get_trace`).
5. Query Prometheus metrics for the relevant time range (`query_metrics_range`).
6. Correlate findings manually.

## Notes

- The service is read-only.
- Results are capped by `MAX_RESULTS`.
- External request timeouts are controlled by `REQUEST_TIMEOUT`.
- Elasticsearch index name is configurable and may differ by environment.
