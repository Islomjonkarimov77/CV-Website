"use client";

import { canUseTemplate, CV_LOCALES, FONT_IDS, PAPER_SIZES, TEMPLATE_IDS, type TemplateId } from "@cv/schema";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { Check, Crown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useEditorStore } from "../store";

export const CV_COLORS = ["#1E40AF", "#0F766E", "#7C3AED", "#B91C1C", "#C2410C", "#0F172A", "#047857", "#BE185D"] as const;

const FONT_LABELS: Record<(typeof FONT_IDS)[number], string> = { inter: "Inter", roboto: "Roboto", merriweather: "Merriweather" };
const LOCALE_LABELS: Record<(typeof CV_LOCALES)[number], string> = { uz: "O'zbekcha", ru: "Русский", en: "English" };

/** Shablonning kichik sxematik ko'rinishi (rasm yuklamasdan, tez). */
/** Haqiqiy shablon ko'rinishi (namuna ma'lumot bilan oldindan chizilgan rasm). */
function TemplateThumb({ id }: { id: TemplateId }) {
  return (
    <Image
      src={`/templates/${id}.jpg`}
      alt=""
      width={827}
      height={1170}
      sizes="(min-width: 640px) 140px, 45vw"
      className="h-full w-full object-cover object-top"
    />
  );
}

export function DesignStep() {
  const t = useTranslations("Editor.design");
  const theme = useEditorStore((s) => s.resume.theme);
  const locale = useEditorStore((s) => s.resume.locale);
  const setTheme = useEditorStore((s) => s.setTheme);
  const setLocale = useEditorStore((s) => s.setLocale);
  const fontId = useId();
  const paperId = useId();
  const localeId = useId();

  return (
    <FieldGroup>
      <p className="text-sm text-muted-foreground">{t("intro")}</p>

      <FieldSet>
        <FieldLegend variant="label">{t("template")}</FieldLegend>
        <div role="radiogroup" aria-label={t("template")} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {TEMPLATE_IDS.map((id) => {
            const selected = theme.templateId === id;
            const premium = !canUseTemplate("free", id);
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setTheme({ templateId: id })}
                className={cn(
                  "group relative flex flex-col gap-2 rounded-lg border p-2 text-left transition-colors outline-none hover:border-primary/50 focus-visible:ring-3 focus-visible:ring-ring/50",
                  selected && "border-primary ring-2 ring-primary/20",
                )}
              >
                <div className="aspect-[1/1.3] overflow-hidden rounded-md bg-white ring-1 ring-border">
                  <TemplateThumb id={id} />
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-medium">{t(`templates.${id}`)}</span>
                  {selected ? <Check className="size-4 text-primary" aria-hidden /> : null}
                </div>
                {premium ? (
                  <Badge className="absolute top-3 right-3 gap-1" variant="secondary">
                    <Crown className="size-3" aria-hidden />
                    {t("premium")}
                  </Badge>
                ) : null}
              </button>
            );
          })}
        </div>
        {!canUseTemplate("free", theme.templateId) ? <FieldDescription>{t("premiumHint")}</FieldDescription> : null}
      </FieldSet>

      <FieldSet>
        <FieldLegend variant="label">{t("color")}</FieldLegend>
        <div role="radiogroup" aria-label={t("color")} className="flex flex-wrap gap-2">
          {CV_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={theme.color === c}
              aria-label={c}
              onClick={() => setTheme({ color: c })}
              className={cn(
                "flex size-8 items-center justify-center rounded-full ring-offset-2 ring-offset-background outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                theme.color === c && "ring-2 ring-foreground",
              )}
              style={{ backgroundColor: c }}
            >
              {theme.color === c ? <Check className="size-4 text-white" aria-hidden /> : null}
            </button>
          ))}
        </div>
      </FieldSet>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field>
          <FieldLabel htmlFor={fontId}>{t("font")}</FieldLabel>
          <Select value={theme.font} onValueChange={(v) => setTheme({ font: v as (typeof FONT_IDS)[number] })}>
            <SelectTrigger id={fontId} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FONT_IDS.map((f) => (
                <SelectItem key={f} value={f}>
                  {FONT_LABELS[f]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor={paperId}>{t("paper")}</FieldLabel>
          <Select value={theme.paper} onValueChange={(v) => setTheme({ paper: v as (typeof PAPER_SIZES)[number] })}>
            <SelectTrigger id={paperId} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="A4">A4</SelectItem>
              <SelectItem value="LETTER">US Letter</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor={localeId}>{t("cvLanguage")}</FieldLabel>
          <Select value={locale} onValueChange={(v) => setLocale(v as (typeof CV_LOCALES)[number])}>
            <SelectTrigger id={localeId} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CV_LOCALES.map((l) => (
                <SelectItem key={l} value={l}>
                  {LOCALE_LABELS[l]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldDescription>{t("cvLanguageHint")}</FieldDescription>
        </Field>
      </div>
    </FieldGroup>
  );
}
