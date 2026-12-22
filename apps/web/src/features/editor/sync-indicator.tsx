"use client";

import { Cloud, CloudOff, HardDrive, Loader2, LogIn } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Link } from "@/i18n/navigation";
import type { useServerSync } from "./use-server-sync";

export function SyncIndicator({ sync }: { sync: ReturnType<typeof useServerSync> }) {
  const t = useTranslations("Sync");
  const { status, saveToAccount } = sync;

  if (status === "guest") {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/login?next=/editor">
              <HardDrive />
              <span className="hidden lg:inline">{t("local")}</span>
            </Link>
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <LogIn className="mr-1 inline size-3" />
          {t("loginToSave")}
        </TooltipContent>
      </Tooltip>
    );
  }
  if (status === "local") {
    return (
      <Button variant="outline" size="sm" onClick={() => void saveToAccount()}>
        <Cloud />
        <span className="hidden md:inline">{t("saveToAccount")}</span>
      </Button>
    );
  }
  const icon =
    status === "saving" ? <Loader2 className="size-4 animate-spin" /> : status === "error" ? <CloudOff className="size-4 text-destructive" /> : <Cloud className="size-4" />;
  const label = status === "saving" ? t("saving") : status === "error" ? t("offline") : t("saved");
  return (
    <span className="flex items-center gap-1.5 px-2 text-xs text-muted-foreground" role="status" aria-live="polite">
      {icon}
      <span className="hidden lg:inline">{label}</span>
    </span>
  );
}
