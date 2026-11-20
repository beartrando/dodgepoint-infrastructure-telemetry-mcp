import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { TempoClient } from "../../clients/tempo.client";

export function registerTempoTools(server: McpServer, client: TempoClient): void {
  server.tool(
    "search_traces",
    "Search distributed traces in Tempo (read-only).",
    {
      service: z.string().optional().describe("Service name"),
      from: z.string().optional().describe("Start time (ISO 8601)"),
      to: z.string().optional().describe("End time (ISO 8601)"),
      min_duration: z.union([z.string(), z.number()]).optional().describe("Minimum duration, e.g. 100ms"),
      max_duration: z.union([z.string(), z.number()]).optional().describe("Maximum duration, e.g. 1s"),
      status: z.string().optional().describe("Trace status, e.g. ok or error"),
      limit: z.number().int().positive().optional().describe("Max results"),
    },
    async (args) => {
      try {
        const now = new Date();
        const from = args.from ?? new Date(now.getTime() - 60 * 60 * 1000).toISOString();
        const to = args.to ?? now.toISOString();
        const traces = await client.searchTraces({
          service: args.service,
          from,
          to,
          minDuration: args.min_duration,
          maxDuration: args.max_duration,
          status: args.status,
          limit: args.limit,
        });
        return { content: [{ type: "text", text: JSON.stringify(traces, null, 2) }] };
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.tool(
    "get_trace",
    "Get full trace details by trace ID (read-only).",
    {
      trace_id: z.string().describe("Trace ID"),
    },
    async (args) => {
      try {
        const trace = await client.getTrace(args.trace_id);
        return { content: [{ type: "text", text: JSON.stringify(trace, null, 2) }] };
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
