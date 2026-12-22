"use client";

import { computeCompleteness } from "@cv/schema";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { useEditorStore } from "./store";

export function CompletenessMeter() {
  const t = useTranslations("Editor");
  const content = useEditorStore((s) => s.resume.content);
  const { score, missing } = useMemo(() => computeCompleteness(content), [content]);
  return (
    <Popover>
      <PopoverTrigger className="flex min-w-32 flex-col gap-1 rounded-md px-2 py-1 text-left text-xs text-muted-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
        <span>{t("completeness", { score })}</span>
        <Progress value={score} className="h-1.5" aria-label={t("completeness", { score })} />
      </PopoverTrigger>
      {missing.length > 0 ? (
        <PopoverContent align="start" className="w-64">
          <ul className="flex list-disc flex-col gap-1 pl-4 text-sm">
            {missing.map((m) => (
              <li key={m}>{t(`hints.${m}`)}</li>
            ))}
          </ul>
        </PopoverContent>
      ) : null}
    </Popover>
  );
}
