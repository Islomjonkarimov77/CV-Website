import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
import type { User } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { ACCESS_COOKIE } from "./cookies.js";
import { TokensService } from "./tokens.service.js";

export type AuthedRequest = Request & { user?: User };

/** Kirgan foydalanuvchini talab qiladi. Tarif har so'rovda bazadan olinadi (to'lovdan keyin darhol yangilanadi). */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly tokens: TokensService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const token: unknown = req.cookies?.[ACCESS_COOKIE];
    const userId = typeof token === "string" ? await this.tokens.verifyAccess(token) : null;
    if (!userId) throw new UnauthorizedException({ code: "UNAUTHENTICATED", message: "Login required" });
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException({ code: "UNAUTHENTICATED", message: "Login required" });
    req.user = user;
    return true;
  }
}

@Injectable()
export class AdminGuard extends AuthGuard {
  override async canActivate(ctx: ExecutionContext): Promise<boolean> {
    await super.canActivate(ctx);
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    if (req.user?.role !== "admin") throw new ForbiddenException({ code: "FORBIDDEN", message: "Admins only" });
    return true;
  }
}

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): User => {
  const user = ctx.switchToHttp().getRequest<AuthedRequest>().user;
  if (!user) throw new UnauthorizedException();
  return user;
});
