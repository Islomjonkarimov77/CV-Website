"use client";

import { useTranslations } from "next-intl";
import { FieldGroup } from "@/components/ui/field";
import { AiButton } from "../ai-button";
import { TextField } from "../form-fields";
import { useEditorStore } from "../store";

export function SummaryStep() {
  const t = useTranslations("Editor.summary");
  const summary = useEditorStore((s) => s.resume.content.summary);
  const setSummary = useEditorStore((s) => s.setSummary);
  return (
    <FieldGroup>
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      <TextField
        label={t("label")}
        placeholder={t("placeholder")}
        value={summary}
        onChange={setSummary}
        multiline
        rows={7}
        maxLength={3000}
        action={<AiButton kind="summary" value={summary} onChange={setSummary} />}
        hint={`${t("tip")} (${summary.trim().length}/3000)`}
      />
    </FieldGroup>
  );
}
