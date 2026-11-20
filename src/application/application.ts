import logger from "@shared/logger";
import { HttpServer } from "../http/server";

export class Application {
  constructor(private readonly httpServer: HttpServer) {}

  async start(): Promise<void> {
    const shutdown = async () => {
      logger.info("Shutting down...");
      await this.stop();
      process.exit(0);
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);

    try {
      await this.httpServer.start();
      logger.info("Infrastructure Telemetry MCP service started");
    } catch (err) {
      logger.error({ err }, "Failed to start Infrastructure Telemetry MCP service");
      process.exit(1);
    }
  }

  async stop(): Promise<void> {
    await this.httpServer.stop();
  }
}

export default Application;
