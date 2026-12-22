"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useRouter } from "@/i18n/navigation";
import { api, json, type PublicUser } from "@/lib/api";
import { meKey, useMe, useProviders } from "./use-auth";
import { TelegramLoginButton, type TelegramUser } from "./telegram-login-button";

/** Faqat sayt ichidagi nisbiy yo'llarga qaytaramiz (open redirect'ning oldini olish). */
function safeNext(raw: string | null): string {
  return raw && /^\/[\w\-/]*$/.test(raw) && !raw.startsWith("//") ? raw : "/dashboard";
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z" />
    </svg>
  );
}

export function LoginCard() {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const router = useRouter();
  const qc = useQueryClient();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const { data: me } = useMe();
  const { data: providers, isLoading, isError } = useProviders();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (params.get("error")) toast.error(t("error"));
  }, [params, t]);

  useEffect(() => {
    if (me) router.replace(next);
  }, [me, next, router]);

  async function onTelegram(u: TelegramUser) {
    setBusy(true);
    try {
      const { user } = await api<{ user: PublicUser }>("/auth/telegram", { method: "POST", body: json(u) });
      qc.setQueryData(meKey, user);
    } catch {
      toast.error(t("error"));
      setBusy(false);
    }
  }

  const none = !isLoading && (isError || (!providers?.google && !providers?.telegram));

  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">{t("title")}</CardTitle>
        <CardDescription>{t("subtitle")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading || busy ? (
          <div className="space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            {busy && <Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" />}
          </div>
        ) : none ? (
          <p className="text-center text-sm text-muted-foreground">{t("noProviders")}</p>
        ) : (
          <>
            {providers?.google && (
              <Button variant="outline" className="w-full" size="lg" asChild>
                <a href={`/api/v1/auth/google?next=${encodeURIComponent(`/${locale}${next}`)}`}>
                  <GoogleIcon />
                  {t("google")}
                </a>
              </Button>
            )}
            {providers?.google && providers?.telegram && (
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <Separator className="flex-1" />
                {t("or")}
                <Separator className="flex-1" />
              </div>
            )}
            {providers?.telegram && <TelegramLoginButton bot={providers.telegram.bot} lang={locale} onAuth={onTelegram} />}
          </>
        )}
      </CardContent>
      <CardFooter className="flex-col gap-2 text-center text-xs text-muted-foreground">
        <p>{t("terms")}</p>
        <Link href="/editor" className="underline underline-offset-4 hover:text-foreground">
          {t("guestNote")}
        </Link>
      </CardFooter>
    </Card>
  );
}
