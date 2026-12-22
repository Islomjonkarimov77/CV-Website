import { ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { canCreateResume, type Resume, resumeSchema } from "@cv/schema";
import type { Prisma, Resume as ResumeRow, User } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";

export interface ResumeDto {
  id: string;
  version: number;
  updatedAt: string;
  resume: Resume;
}

export interface ResumeSummary {
  id: string;
  title: string;
  templateId: string;
  locale: string;
  updatedAt: string;
}

function toDto(row: ResumeRow): ResumeDto {
  // Bazadagi JSON har doim sxema orqali yozilgan; o'qishda ham tekshiramiz (eski/buzilgan yozuvga qarshi)
  const resume = resumeSchema.parse({ title: row.title, locale: row.locale, theme: row.theme, content: row.content });
  return { id: row.id, version: row.version, updatedAt: row.updatedAt.toISOString(), resume };
}

const asJson = (v: unknown) => v as Prisma.InputJsonValue;

@Injectable()
export class ResumesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: User): Promise<ResumeSummary[]> {
    const rows = await this.prisma.resume.findMany({
      where: { userId: user.id, deletedAt: null },
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true, theme: true, locale: true, updatedAt: true },
      take: 100,
    });
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      templateId: String((r.theme as { templateId?: string } | null)?.templateId ?? "classic"),
      locale: r.locale,
      updatedAt: r.updatedAt.toISOString(),
    }));
  }

  /** Faqat egasi ko'ra oladi; begona CV "topilmadi" deb qaytadi (mavjudligini ham oshkor qilmaymiz). */
  async getOwned(user: User, id: string): Promise<ResumeRow> {
    const row = await this.prisma.resume.findFirst({ where: { id, userId: user.id, deletedAt: null } });
    if (!row) throw new NotFoundException({ code: "RESUME_NOT_FOUND", message: "Resume not found" });
    return row;
  }

  async get(user: User, id: string): Promise<ResumeDto> {
    return toDto(await this.getOwned(user, id));
  }

  async create(user: User, resume: Resume): Promise<ResumeDto> {
    const count = await this.prisma.resume.count({ where: { userId: user.id, deletedAt: null } });
    if (!canCreateResume(user.plan, count)) {
      throw new ForbiddenException({ code: "PLAN_LIMIT_RESUMES", message: "Free plan allows one resume. Upgrade to Premium." });
    }
    const row = await this.prisma.resume.create({
      data: {
        userId: user.id,
        title: resume.title,
        locale: resume.locale,
        theme: asJson(resume.theme),
        content: asJson(resume.content),
        schemaVersion: resume.content.schemaVersion,
      },
    });
    return toDto(row);
  }

  /** To'liq almashtirish; `version` eski bo'lsa 409 (boshqa tab yoki qurilmada o'zgartirilgan). */
  async update(user: User, id: string, resume: Resume, version: number): Promise<ResumeDto> {
    await this.getOwned(user, id);
    const result = await this.prisma.resume.updateMany({
      where: { id, userId: user.id, deletedAt: null, version },
      data: {
        title: resume.title,
        locale: resume.locale,
        theme: asJson(resume.theme),
        content: asJson(resume.content),
        schemaVersion: resume.content.schemaVersion,
        version: { increment: 1 },
      },
    });
    if (result.count === 0) {
      throw new ConflictException({ code: "RESUME_VERSION_CONFLICT", message: "Resume was changed elsewhere. Reload to continue." });
    }
    return this.get(user, id);
  }

  async remove(user: User, id: string): Promise<void> {
    await this.getOwned(user, id);
    await this.prisma.resume.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  async duplicate(user: User, id: string): Promise<ResumeDto> {
    const { resume } = await this.get(user, id);
    return this.create(user, { ...resume, title: `${resume.title} (2)`.slice(0, 120) });
  }
}
