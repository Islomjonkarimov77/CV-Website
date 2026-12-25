import { Module } from "@nestjs/common";
import { AdminPaymentsController, BillingController } from "./billing.controller.js";
import { BillingService } from "./billing.service.js";
import { TelegramWebhookController } from "./telegram-webhook.controller.js";

@Module({ controllers: [BillingController, AdminPaymentsController, TelegramWebhookController], providers: [BillingService] })
export class BillingModule {}
