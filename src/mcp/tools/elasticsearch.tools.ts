import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { ElasticsearchClient } from "../../clients/elasticsearch.client";

export function registerElasticsearchTools(server: McpServer, client: ElasticsearchClient): void {
  server.tool(
    "search_logs",
    "Search infrastructure logs from Elasticsearch (read-only).",
    {
      service: z.string().optional().describe("Service name"),
      level: z.string().optional().describe("Reserved; service-messages index has no log level field"),
      from: z.string().optional().describe("Start time (ISO 8601)"),
      to: z.string().optional().describe("End time (ISO 8601)"),
      trace_id: z.string().optional().describe("Trace ID"),
      query: z.string().optional().describe("Free-text query over channel/payload"),
      limit: z.number().int().positive().optional().describe("Max results"),
    },
    async (args) => {
      try {
        const logs = await client.searchLogs({
          service: args.service,
          from: args.from,
          to: args.to,
          traceId: args.trace_id,
          query: args.query,
          limit: args.limit,
        });
        return {
          content: [{ type: "text", text: JSON.stringify(logs, null, 2) }],
        };
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.tool(
    "search_errors",
    "Search error logs from Elasticsearch for a time range (read-only).",
    {
      service: z.string().optional().describe("Service name"),
      from: z.string().optional().describe("Start time (ISO 8601)"),
      to: z.string().optional().describe("End time (ISO 8601)"),
      limit: z.number().int().positive().optional().describe("Max results"),
    },
    async (args) => {
      try {
        const errors = await client.searchErrors({
          service: args.service,
          from: args.from,
          to: args.to,
          limit: args.limit,
        });
        return {
          content: [{ type: "text", text: JSON.stringify(errors, null, 2) }],
        };
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.tool(
    "get_log_by_trace_id",
    "Get logs related to a specific trace ID (read-only).",
    {
      trace_id: z.string().describe("Trace ID"),
      limit: z.number().int().positive().optional().describe("Max results"),
    },
    async (args) => {
      try {
        const logs = await client.getLogsByTraceId(args.trace_id, args.limit);
        return {
          content: [{ type: "text", text: JSON.stringify(logs, null, 2) }],
        };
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
