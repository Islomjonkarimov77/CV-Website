import { Body, Controller, ForbiddenException, Get, HttpCode, Post, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { canUseAi, CV_LOCALES } from "@cv/schema";
import { z } from "zod";
import { AuthGuard, CurrentUser } from "../auth/auth.guard.js";
import { ZodValidationPipe } from "../common/zod-validation.pipe.js";
import type { User } from "../generated/prisma/client.js";
import { AI_KINDS, AiService } from "./ai.service.js";

const runSchema = z.object({
  kind: z.enum(AI_KINDS),
  text: z.string().trim().min(3).max(3000),
  locale: z.enum(CV_LOCALES),
  target: z.enum(CV_LOCALES).optional(),
  headline: z.string().max(120).optional(),
});

@Controller("ai")
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Get("status")
  status() {
    return { enabled: this.ai.enabled };
  }

  @Post()
  @HttpCode(200)
  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  run(@CurrentUser() user: User, @Body(new ZodValidationPipe(runSchema)) body: z.infer<typeof runSchema>) {
    if (!canUseAi(user.plan)) throw new ForbiddenException({ code: "PLAN_PREMIUM_REQUIRED", message: "AI is a Premium feature" });
    return this.ai.run(user.id, body.kind, body.text, body.locale, { target: body.target, headline: body.headline });
  }
}
