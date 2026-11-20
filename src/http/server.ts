import { Server } from "http";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import logger from "@shared/logger";
import { config } from "../config/env";
import { createMcpServer } from "../mcp/server";

export class HttpServer {
  private readonly app = createMcpExpressApp();
  private server?: Server;

  constructor() {
    this.app.get("/health", (_req, res) => {
      res.status(200).json({ status: "ok", service: "infrastructure-telemetry-mcp" });
    });

    this.app.get("/livez", (_req, res) => {
      res.status(200).json({ status: "ok" });
    });

    this.app.get("/readyz", (_req, res) => {
      res.status(200).json({ status: "ok" });
    });

    this.app.post("/mcp", async (req, res) => {
      const mcpServer = createMcpServer();
      try {
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: undefined,
        });
        await mcpServer.connect(transport);
        await transport.handleRequest(req, res, req.body);
        res.on("close", () => {
          transport.close();
          mcpServer.close();
        });
      } catch (error) {
        console.error("Error handling MCP request:", error);
        logger.error({ err: error }, "MCP request failed");
        if (!res.headersSent) {
          res.status(500).json({
            jsonrpc: "2.0",
            error: { code: -32603, message: "Internal server error" },
            id: null,
          });
        }
      }
    });

    this.app.get("/mcp", (_req, res) => {
      res.writeHead(405).end(
        JSON.stringify({
          jsonrpc: "2.0",
          error: { code: -32000, message: "Method not allowed." },
          id: null,
        }),
      );
    });

    this.app.delete("/mcp", (_req, res) => {
      res.writeHead(405).end(
        JSON.stringify({
          jsonrpc: "2.0",
          error: { code: -32000, message: "Method not allowed." },
          id: null,
        }),
      );
    });
  }

  async start(): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      this.server = this.app.listen(config.mcpPort, config.mcpHost, (err?: Error) => {
        if (err) reject(err);
        else {
          logger.info(`MCP HTTP server listening on ${config.mcpHost}:${config.mcpPort}`);
          resolve();
        }
      });
    });
  }

  async stop(): Promise<void> {
    if (!this.server) return;
    await new Promise<void>((resolve, reject) => {
      this.server!.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }
}
