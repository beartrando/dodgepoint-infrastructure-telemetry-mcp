import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ElasticsearchClient } from "../clients/elasticsearch.client";
import { PrometheusClient } from "../clients/prometheus.client";
import { TempoClient } from "../clients/tempo.client";
import { registerElasticsearchTools } from "./tools/elasticsearch.tools";
import { registerPrometheusTools } from "./tools/prometheus.tools";
import { registerTempoTools } from "./tools/tempo.tools";

export function createMcpServer(): McpServer {
  const server = new McpServer({
    name: "infrastructure-telemetry-mcp",
    version: "1.0.0",
  });

  registerElasticsearchTools(server, new ElasticsearchClient());
  registerPrometheusTools(server, new PrometheusClient());
  registerTempoTools(server, new TempoClient());

  return server;
}
