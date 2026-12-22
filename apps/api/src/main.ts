import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { createApp } from "./bootstrap.js";
import { loadEnv } from "./config/env.js";

const env = loadEnv();
const app = await createApp(env);
await app.listen(env.PORT, "0.0.0.0");
new Logger("Bootstrap").log(`API: http://localhost:${env.PORT}/api/v1`);
