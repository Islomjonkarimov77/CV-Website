import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Res,
  ServiceUnavailableException,
  UseGuards,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { canExportDocx, canUseTemplate, resumeSchema } from "@cv/schema";
import type { Response } from "express";
import { z } from "zod";
import { AuthGuard, CurrentUser } from "../auth/auth.guard.js";
import { ZodValidationPipe } from "../common/zod-validation.pipe.js";
import type { User } from "../generated/prisma/client.js";
import { buildDocx } from "./docx-builder.js";
import { renderPdf } from "./pdf-renderer.js";
import { TelegramService } from "../telegram/telegram.service.js";
import { ResumesService } from "./resumes.service.js";

const createSchema = z.object({ resume: resumeSchema });
const updateSchema = z.object({ resume: resumeSchema, version: z.number().int().positive() });
const formatSchema = z.enum(["pdf", "docx"]);

function contentDisposition(name: string, ext: string) {
  const ascii = name.normalize("NFKD").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "CV";
  return `attachment; filename="${ascii}_CV.${ext}"; filename*=UTF-8''${encodeURIComponent(`${name || "CV"}_CV.${ext}`)}`;
}

@Controller("resumes")
@UseGuards(AuthGuard)
export class ResumesController {
  constructor(
    private readonly resumes: ResumesService,
    private readonly telegram: TelegramService,
  ) {}

  @Get()
  list(@CurrentUser() user: User) {
    return this.resumes.list(user);
  }

  @Post()
  create(@CurrentUser() user: User, @Body(new ZodValidationPipe(createSchema)) body: z.infer<typeof createSchema>) {
    return this.resumes.create(user, body.resume);
  }

  @Get(":id")
  get(@CurrentUser() user: User, @Param("id", ParseUUIDPipe) id: string) {
    return this.resumes.get(user, id);
  }

  @Put(":id")
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  update(
    @CurrentUser() user: User,
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateSchema)) body: z.infer<typeof updateSchema>,
  ) {
    return this.resumes.update(user, id, body.resume, body.version);
  }

  @Delete(":id")
  @HttpCode(204)
  async remove(@CurrentUser() user: User, @Param("id", ParseUUIDPipe) id: string) {
    await this.resumes.remove(user, id);
  }

  @Post(":id/duplicate")
  duplicate(@CurrentUser() user: User, @Param("id", ParseUUIDPipe) id: string) {
    return this.resumes.duplicate(user, id);
  }

  /** Saqlangan CV'ni PDF yoki DOCX qilib beradi. Tarif shu yerda, serverda tekshiriladi. */
  @Get(":id/export")
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async export(
    @CurrentUser() user: User,
    @Param("id", ParseUUIDPipe) id: string,
    @Query("format", new ZodValidationPipe(formatSchema)) format: z.infer<typeof formatSchema>,
    @Res() res: Response,
  ) {
    const { resume } = await this.resumes.get(user, id);
    if (format === "docx" && !canExportDocx(user.plan)) {
      throw new ForbiddenException({ code: "PREMIUM_REQUIRED", message: "Word export is a Premium feature" });
    }
    if (!canUseTemplate(user.plan, resume.theme.templateId)) {
      throw new ForbiddenException({ code: "PREMIUM_REQUIRED", message: "This template is a Premium feature" });
    }
    const name = resume.content.basics.fullName || resume.title;
    const buf = format === "pdf" ? await renderPdf(resume) : await buildDocx(resume);
    res.setHeader(
      "content-type",
      format === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
    res.setHeader("content-disposition", contentDisposition(name, format));
    res.setHeader("cache-control", "no-store");
    res.send(buf);
  }

  /** CV PDF'ini foydalanuvchining Telegram'iga bot orqali yuboradi (telefonda saqlash va ulashish oson). */
  @Post(":id/send-telegram")
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async sendTelegram(@CurrentUser() user: User, @Param("id", ParseUUIDPipe) id: string) {
    if (!this.telegram.enabled) throw new ServiceUnavailableException({ code: "TELEGRAM_DISABLED", message: "Telegram bot is not configured" });
    if (!user.telegramId) throw new BadRequestException({ code: "NO_TELEGRAM", message: "Log in with Telegram to use this" });
    const { resume } = await this.resumes.get(user, id);
    if (!canUseTemplate(user.plan, resume.theme.templateId)) {
      throw new ForbiddenException({ code: "PREMIUM_REQUIRED", message: "This template is a Premium feature" });
    }
    const name = resume.content.basics.fullName || resume.title;
    const ascii = name.normalize("NFKD").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "CV";
    try {
      await this.telegram.sendDocument(user.telegramId, await renderPdf(resume), `${ascii}_CV.pdf`, "application/pdf", "📄 CV'ingiz tayyor. Omad!");
    } catch (e) {
      // 403: foydalanuvchi botni bloklagan yoki hali /start bosmagan
      const blocked = (e as { code?: number }).code === 403 || (e as { code?: number }).code === 400;
      throw new ServiceUnavailableException({ code: blocked ? "BOT_NOT_STARTED" : "TELEGRAM_FAILED", message: (e as Error).message });
    }
    return { ok: true };
  }
}
