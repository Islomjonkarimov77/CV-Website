import { type INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { AppModule } from "./app.module.js";
import { originCheck } from "./common/origin-check.middleware.js";
import { AllExceptionsFilter } from "./common/http-exception.filter.js";
import { requestId } from "./common/request-id.middleware.js";
import type { Env } from "./config/env.js";

export async function createApp(env: Env): Promise<INestApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule.forRoot(env), {
    bufferLogs: false,
  });
  app.set("trust proxy", env.TRUST_PROXY_HOPS);
  app.use(requestId);
  app.use(helmet());
  app.use(cookieParser());
  app.use(originCheck([...env.WEB_ORIGIN.split(","), env.PUBLIC_WEB_URL].map((o) => o.trim()), ["/api/v1/webhooks/"]));
  app.useBodyParser("json", { limit: "1mb" });
  app.enableCors({
    origin: env.WEB_ORIGIN.split(",").map((o) => o.trim()),
    credentials: true,
  });
  app.setGlobalPrefix("api/v1");
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();
  return app;
}
