"use client";

import { LANGUAGE_LEVELS, type Section } from "@cv/schema";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { AiButton } from "./ai-button";
import { MonthField, TextField } from "./form-fields";
import { isHttpUrl } from "./validators";

type Item = Section["items"][number];

/** Bitta yozuvning sarlavhasi (yig'ilgan kartochkada ko'rinadi). */
export function itemLabel(type: Section["type"], item: Item): string {
  const i = item as Record<string, unknown>;
  const parts =
    type === "experience" ? [i.position, i.company]
    : type === "education" ? [i.institution, i.degree]
    : type === "custom" ? [i.title, i.subtitle]
    : [i.name];
  return parts.filter((p) => typeof p === "string" && p.trim()).join(" · ");
}

export function ItemForm({
  type,
  item,
  onChange,
}: {
  type: Section["type"];
  item: Item;
  onChange: (patch: Record<string, unknown>) => void;
}) {
  const t = useTranslations("Editor");
  const f = (k: string) => t(`fields.${k}` as "fields.position");
  const i = item as Record<string, string | number | boolean>;
  const text = (key: string, label: string, ph?: string, extra?: Partial<Parameters<typeof TextField>[0]>) => (
    <TextField label={f(label)} placeholder={ph ? f(ph) : undefined} value={String(i[key] ?? "")} onChange={(v) => onChange({ [key]: v })} maxLength={120} {...extra} />
  );
  const description = (
    <TextField
      className="sm:col-span-2"
      label={f("description")}
      placeholder={f("descriptionPh")}
      value={String(i.description ?? "")}
      onChange={(v) => onChange({ description: v })}
      multiline
      rows={5}
      maxLength={3000}
      hint={t("section.descriptionTip")}
      action={<AiButton kind="description" value={String(i.description ?? "")} onChange={(v) => onChange({ description: v })} />}
    />
  );
  const url = text("url", "url", undefined, {
    type: "url",
    inputMode: "url",
    maxLength: 500,
    placeholder: "https://",
    validate: (v) => (isHttpUrl(v) ? null : t("basics.urlError")),
  });
  const dates = (
    <>
      <MonthField label={f("startDate")} value={String(i.startDate)} onChange={(v) => onChange({ startDate: v })} />
      <MonthField label={f("endDate")} value={i.current ? "" : String(i.endDate)} disabled={Boolean(i.current)} onChange={(v) => onChange({ endDate: v })} />
      <CurrentSwitch label={f("current")} checked={Boolean(i.current)} onChange={(v) => onChange({ current: v, ...(v ? { endDate: "" } : {}) })} />
    </>
  );

  switch (type) {
    case "experience":
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          {text("position", "position", "positionPh")}
          {text("company", "company", "companyPh")}
          {text("location", "location", "locationPh")}
          <div className="hidden sm:block" />
          {dates}
          {description}
        </div>
      );
    case "education":
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          {text("institution", "institution", "institutionPh", { className: "sm:col-span-2" })}
          {text("degree", "degree", "degreePh")}
          {text("field", "field", "fieldPh")}
          {dates}
          {description}
        </div>
      );
    case "skills":
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          {text("name", "skill", "skillPh")}
          <LevelSelect
            label={f("level")}
            value={String(i.level)}
            options={[{ value: "0", label: f("levelNone") }, ...[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${"●".repeat(n)}${"○".repeat(5 - n)}` }))]}
            onChange={(v) => onChange({ level: Number(v) })}
          />
        </div>
      );
    case "languages":
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          {text("name", "language", "languagePh")}
          <LevelSelect
            label={f("level")}
            value={String(i.level)}
            options={LANGUAGE_LEVELS.map((l) => ({ value: l, label: t(`languageLevels.${l}`) }))}
            onChange={(v) => onChange({ level: v })}
          />
        </div>
      );
    case "certificates":
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          {text("name", "certificate", "certificatePh")}
          {text("issuer", "issuer", "issuerPh")}
          <MonthField label={f("date")} value={String(i.date)} onChange={(v) => onChange({ date: v })} />
          {url}
        </div>
      );
    case "projects":
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          {text("name", "project", "projectPh")}
          {text("role", "role", "rolePh")}
          <div className="sm:col-span-2">{url}</div>
          {description}
        </div>
      );
    case "custom":
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          {text("title", "customTitle")}
          {text("subtitle", "customSubtitle")}
          {text("date", "customDate")}
          <div className="hidden sm:block" />
          {description}
        </div>
      );
  }
}

function CurrentSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <Field orientation="horizontal" className="sm:col-span-2">
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
      <FieldLabel htmlFor={id} className="font-normal">
        {label}
      </FieldLabel>
    </Field>
  );
}

function LevelSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (v: string) => void;
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
