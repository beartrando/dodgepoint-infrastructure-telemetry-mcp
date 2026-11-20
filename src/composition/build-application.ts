import { HttpServer } from "../http/server";
import Application from "../application/application";

function buildApplication(): Application {
  const httpServer = new HttpServer();
  return new Application(httpServer);
}

export default buildApplication;
