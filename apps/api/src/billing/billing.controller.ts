import { BadRequestException, Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, Res, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { Response } from "express";
import { z } from "zod";
import { AdminGuard, AuthGuard, CurrentUser } from "../auth/auth.guard.js";
import { ZodValidationPipe } from "../common/zod-validation.pipe.js";
import type { User } from "../generated/prisma/client.js";
import { BillingService, parseReceipt } from "./billing.service.js";

const p2pSchema = z.object({ receipt: z.string().max(1_000_000) });
const listSchema = z.object({ status: z.enum(["pending", "approved", "rejected"]).optional() });
const rejectSchema = z.object({ note: z.string().max(300).optional() });

@Controller("billing")
@UseGuards(AuthGuard)
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @Get()
  overview(@CurrentUser() user: User) {
    return this.billing.overview(user);
  }

  @Post("p2p")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  submitP2p(@CurrentUser() user: User, @Body(new ZodValidationPipe(p2pSchema)) body: z.infer<typeof p2pSchema>) {
    const receipt = parseReceipt(body.receipt);
    if (!receipt) throw new BadRequestException({ code: "BAD_RECEIPT", message: "Receipt must be a JPEG/PNG/WebP image under 700 KB" });
    return this.billing.submitP2p(user, receipt);
  }

  @Post("stars")
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  stars(@CurrentUser() user: User) {
    return this.billing.createStarsInvoice(user);
  }
}

@Controller("admin/payments")
@UseGuards(AdminGuard)
export class AdminPaymentsController {
  constructor(private readonly billing: BillingService) {}

  @Get()
  list(@Query(new ZodValidationPipe(listSchema)) q: z.infer<typeof listSchema>) {
    return this.billing.list(q.status);
  }

  @Get(":id/receipt")
  async receipt(@Param("id", ParseUUIDPipe) id: string, @Res() res: Response) {
    const r = await this.billing.receipt(id);
    res.setHeader("content-type", r.mime);
    res.setHeader("cache-control", "private, max-age=3600");
    res.send(r.data);
  }

  @Post(":id/approve")
  @HttpCode(200)
  approve(@CurrentUser() admin: User, @Param("id", ParseUUIDPipe) id: string) {
    return this.billing.review(id, "approve", admin.id);
  }

  @Post(":id/reject")
  @HttpCode(200)
  reject(@CurrentUser() admin: User, @Param("id", ParseUUIDPipe) id: string, @Body(new ZodValidationPipe(rejectSchema)) body: z.infer<typeof rejectSchema>) {
    return this.billing.review(id, "reject", admin.id, body.note);
  }
}
