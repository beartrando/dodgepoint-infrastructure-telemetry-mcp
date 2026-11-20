import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { PrometheusClient } from "../../clients/prometheus.client";

export function registerPrometheusTools(server: McpServer, client: PrometheusClient): void {
  server.tool(
    "query_metrics",
    "Run an instant PromQL query (read-only).",
    {
      query: z.string().describe("PromQL query"),
    },
    async (args) => {
      try {
        const result = await client.instantQuery(args.query);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.tool(
    "query_metrics_range",
    "Run a PromQL range query (read-only).",
    {
      query: z.string().describe("PromQL query"),
      from: z.string().describe("Start time (ISO 8601)"),
      to: z.string().describe("End time (ISO 8601)"),
      step: z.string().describe("Step duration, e.g. 15s"),
    },
    async (args) => {
      try {
        const result = await client.rangeQuery(args.query, args.from, args.to, args.step);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.tool(
    "get_service_metrics",
    "Get basic metrics for a service (read-only). Missing metrics return empty arrays.",
    {
      service: z.string().describe("Service name"),
      from: z.string().optional().describe("Start time (ISO 8601)"),
      to: z.string().optional().describe("End time (ISO 8601)"),
    },
    async (args) => {
      try {
        const now = new Date();
        const from = args.from ?? new Date(now.getTime() - 60 * 60 * 1000).toISOString();
        const to = args.to ?? now.toISOString();
        const result = await client.getServiceMetrics(args.service, from, to);
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      } catch (error) {
        return errorResult(error);
      }
    },
  );
}

function errorResult(error: unknown): { isError: true; content: [{ type: "text"; text: string }] } {
  const message = error instanceof Error ? error.message : String(error);
  return {
    isError: true,
    content: [{ type: "text", text: JSON.stringify({ error: message }) }],
  };
}
