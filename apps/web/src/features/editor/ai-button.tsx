"use client";

import { canUseAi, type CvLocale } from "@cv/schema";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Crown, Languages, Loader2, Sparkles, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useMe } from "@/features/auth/use-auth";
import { useRouter } from "@/i18n/navigation";
import { api, ApiError, json } from "@/lib/api";
import { useEditorStore } from "./store";

type Kind = "summary" | "description";
type Action = { kind: Kind | "translate"; target?: CvLocale };

/** AI yordamchi (Premium): matnni yaxshilash yoki tarjima. Natija qo'yiladi, "Bekor qilish" bilan qaytariladi. */
export function AiButton({ kind, value, onChange }: { kind: Kind; value: string; onChange: (v: string) => void }) {
  const t = useTranslations("Ai");
  const router = useRouter();
  const { data: me } = useMe();
  const status = useQuery({ queryKey: ["ai", "status"], queryFn: () => api<{ enabled: boolean }>("/ai/status"), staleTime: 10 * 60_000 });
  const locale = useEditorStore((s) => s.resume.locale);
  const headline = useEditorStore((s) => s.resume.content.basics.headline);

  const run = useMutation({
    mutationFn: (a: Action) =>
      api<{ text: string; remaining: number }>("/ai", {
        method: "POST",
        body: json({ kind: a.kind, target: a.target, text: value, locale, headline: headline || undefined }),
      }),
    onSuccess: (res) => {
      const before = value;
      onChange(res.text);
      toast.success(t("done"), { action: { label: t("undo"), onClick: () => onChange(before) } });
    },
    onError: (err) => {
      const code = err instanceof ApiError ? err.code : "";
      toast.error(code === "AI_LIMIT" ? t("limit") : code === "AI_BUSY" ? t("busy") : t("error"));
    },
  });

  if (!status.data?.enabled) return null;

  function start(a: Action) {
    if (!me || !canUseAi(me.plan)) {
      toast.info(t("premium"), { action: { label: "Premium", onClick: () => router.push("/premium") } });
      return;
    }
    if (value.trim().length < 3) {
      toast.info(t("empty"));
      return;
    }
    run.mutate(a);
  }

  const premium = me ? canUseAi(me.plan) : false;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-primary" disabled={run.isPending}>
          {run.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
          {run.isPending ? t("working") : t("button")}
          {!premium && <Crown className="size-3.5 text-muted-foreground" />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuItem onSelect={() => start({ kind })}>
          <Wand2 />
          {t(kind === "summary" ? "improveSummary" : "improveDescription")}
        </DropdownMenuItem>
        {(["en", "ru", "uz"] as const)
          .filter((l) => l !== locale)
          .map((l) => (
            <DropdownMenuItem key={l} onSelect={() => start({ kind: "translate", target: l })}>
              <Languages />
              {t(`translate.${l}`)}
            </DropdownMenuItem>
          ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
