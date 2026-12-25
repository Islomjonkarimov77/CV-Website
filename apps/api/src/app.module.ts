import { type DynamicModule, Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "./auth/auth.module.js";
import { AiModule } from "./ai/ai.module.js";
import { BillingModule } from "./billing/billing.module.js";
import { ResumesModule } from "./resumes/resumes.module.js";
import { TelegramModule } from "./telegram/telegram.module.js";
import { ENV, type Env } from "./config/env.js";
import { HealthController } from "./health/health.controller.js";
import { PrismaModule } from "./prisma/prisma.module.js";

@Module({})
export class AppModule {
  static forRoot(env: Env): DynamicModule {
    return {
      module: AppModule,
      global: true,
      imports: [
        PrismaModule,
        ThrottlerModule.forRoot({ throttlers: [{ ttl: 60_000, limit: 120 }], skipIf: () => env.NODE_ENV === "test" }),
        TelegramModule,
        AuthModule,
        ResumesModule,
        BillingModule,
        AiModule,
      ],
      controllers: [HealthController],
      providers: [{ provide: ENV, useValue: env }, { provide: APP_GUARD, useClass: ThrottlerGuard }],
      exports: [ENV],
    };
  }
}
