import { Global, Module } from "@nestjs/common";
import { AuthController } from "./auth.controller.js";
import { AdminGuard, AuthGuard } from "./auth.guard.js";
import { AuthService } from "./auth.service.js";
import { TokensService } from "./tokens.service.js";

@Global()
@Module({
  controllers: [AuthController],
  providers: [AuthService, TokensService, AuthGuard, AdminGuard],
  exports: [TokensService, AuthGuard, AdminGuard],
})
export class AuthModule {}
