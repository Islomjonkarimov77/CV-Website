"use client";

import type { Section, SectionType } from "@cv/schema";
import { useTranslations } from "next-intl";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { AiButton } from "../ai-button";
import { DownloadButton } from "../download-button";
import { TextField } from "../form-fields";
import { ItemForm } from "../item-forms";
import { DesignStep } from "../steps/design-step";
import { useEditorStore } from "../store";
import { isEmail } from "../validators";

/**
 * "Oddiy rejim": CV'ni bitta-bitta savolga javob berib to'ldirish. Ma'lumot o'sha editor store'ga yoziladi,
 * shuning uchun istalgan payt to'liq rejimga o'tish mumkin va jonli ko'rinish yangilanib turadi.
 */
const QUESTIONS = ["name", "headline", "contacts", "location", "experience", "education", "skills", "languages", "summary", "design", "done"] as const;
type QuestionId = (typeof QUESTIONS)[number];

/** Bo'lim turi bo'yicha birinchi bo'limni topadi, bo'lmasa yaratadi. */
function ensureSection(type: SectionType): Section {
  const st = useEditorStore.getState();
  const found = st.resume.content.sections.find((s) => s.type === type);
  if (found) return found;
  const id = st.addSection(type);
  return useEditorStore.getState().resume.content.sections.find((s) => s.id === id)!;
}

export function GuidedMode({ onFinish }: { onFinish: () => void }) {
  const t = useTranslations("Guided");
  const [index, setIndex] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const id: QuestionId = QUESTIONS[index]!;
  const last = index === QUESTIONS.length - 1;

  function go(next: number) {
    setIndex(Math.max(0, Math.min(QUESTIONS.length - 1, next)));
    top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  return (
    <div ref={top} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{t("progress", { current: index + 1, total: QUESTIONS.length })}</span>
          {!last && (
            <button type="button" className="underline-offset-4 hover:underline" onClick={() => go(index + 1)}>
              {t("skip")}
            </button>
          )}
        </div>
        <Progress value={((index + 1) / QUESTIONS.length) * 100} aria-label={t("progressLabel")} />
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-semibold tracking-tight text-balance">{t(`q.${id}.title`)}</h2>
        <p className="text-sm text-muted-foreground">{t(`q.${id}.hint`)}</p>
      </div>

      <form
        className="flex flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!last) go(index + 1);
        }}
      >
        <Question id={id} onFinish={onFinish} />

        <div className="flex items-center justify-between gap-2 border-t pt-5">
          <Button type="button" variant="ghost" disabled={index === 0} onClick={() => go(index - 1)}>
            <ArrowLeft />
            {t("back")}
          </Button>
          {!last && (
            <Button type="submit" size="lg">
              {t("next")}
              <ArrowRight />
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}

function Question({ id, onFinish }: { id: QuestionId; onFinish: () => void }) {
  const t = useTranslations("Guided");
  const te = useTranslations("Editor");
  const basics = useEditorStore((s) => s.resume.content.basics);
  const summary = useEditorStore((s) => s.resume.content.summary);
  const updateBasics = useEditorStore((s) => s.updateBasics);
  const setSummary = useEditorStore((s) => s.setSummary);

  switch (id) {
    case "name":
      return (
        <TextField
          label={te("basics.fullName")}
          placeholder={te("basics.fullNamePh")}
          value={basics.fullName}
          onChange={(v) => updateBasics({ fullName: v })}
          autoComplete="name"
          maxLength={120}
        />
      );
    case "headline":
      return (
        <div className="flex flex-col gap-3">
          <TextField
            label={te("basics.headline")}
            placeholder={te("basics.headlinePh")}
            value={basics.headline}
            onChange={(v) => updateBasics({ headline: v })}
            autoComplete="organization-title"
            maxLength={120}
          />
          <Chips items={t.raw("headlineChips") as string[]} onPick={(v) => updateBasics({ headline: v })} active={basics.headline} />
        </div>
      );
    case "contacts":
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label={te("basics.phone")}
            placeholder={te("basics.phonePh")}
            value={basics.phone}
            onChange={(v) => updateBasics({ phone: v })}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={40}
          />
          <TextField
            label={te("basics.email")}
            placeholder={te("basics.emailPh")}
            value={basics.email}
            onChange={(v) => updateBasics({ email: v })}
            type="email"
            inputMode="email"
            autoComplete="email"
            maxLength={120}
            validate={(v) => (isEmail(v) ? null : te("basics.emailError"))}
          />
        </div>
      );
    case "location":
      return (
        <div className="flex flex-col gap-3">
          <TextField
            label={te("basics.location")}
            placeholder={te("basics.locationPh")}
            value={basics.location}
            onChange={(v) => updateBasics({ location: v })}
            autoComplete="address-level2"
            maxLength={120}
          />
          <Chips items={t.raw("cityChips") as string[]} onPick={(v) => updateBasics({ location: v })} active={basics.location} />
        </div>
      );
    case "experience":
      return <DatedItems type="experience" askFirst />;
    case "education":
      return <DatedItems type="education" />;
    case "skills":
      return <SkillsQuestion />;
    case "languages":
      return <LanguagesQuestion />;
    case "summary":
      return (
        <div className="flex flex-col gap-3">
          <TextField
            label={te("summary.label")}
            placeholder={te("summary.placeholder")}
            value={summary}
            onChange={setSummary}
            multiline
            rows={5}
            maxLength={2000}
            hint={te("summary.tip")}
            action={<AiButton kind="summary" value={summary} onChange={setSummary} />}
          />
          <p className="text-xs font-medium text-muted-foreground">{t("summaryStarters")}</p>
          <Chips
            items={t.raw("summaryChips") as string[]}
            onPick={(v) => setSummary(summary.trim() ? `${summary.trim()} ${v}` : v)}
          />
        </div>
      );
    case "design":
      return <DesignStep />;
    case "done":
      return (
        <div className="flex flex-col items-start gap-4 rounded-xl border bg-muted/40 p-5">
          <div className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check className="size-5" />
          </div>
          <p className="text-sm text-muted-foreground">{t("doneText")}</p>
          <div className="flex flex-wrap gap-2">
            <DownloadButton />
            <Button type="button" variant="outline" onClick={onFinish}>
              {t("openFull")}
            </Button>
          </div>
        </div>
      );
  }
}

function Chips({ items, onPick, active }: { items: string[]; onPick: (v: string) => void; active?: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onPick(c)}
          className={cn(
            "rounded-full border px-3 py-1 text-sm transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
            active === c && "border-primary bg-primary/10 text-primary",
          )}
        >
          {c}
        </button>
      ))}
    </div>
  );
}

/** Ish tajribasi va ta'lim: birinchi yozuv to'g'ridan-to'g'ri ochiq, keyin "Yana qo'shish". */
function DatedItems({ type, askFirst }: { type: "experience" | "education"; askFirst?: boolean }) {
  const t = useTranslations("Guided");
  const section = useEditorStore((s) => s.resume.content.sections.find((x) => x.type === type));
  const addItem = useEditorStore((s) => s.addItem);
  const updateItem = useEditorStore((s) => s.updateItem);
  const removeItem = useEditorStore((s) => s.removeItem);
  const items = section?.items ?? [];
  const [declined, setDeclined] = useState(false);

  function add() {
    const s = ensureSection(type);
    addItem(s.id);
  }

  if (items.length === 0) {
    if (askFirst && !declined)
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Button type="button" size="lg" variant="outline" className="h-auto justify-start py-4 text-left" onClick={add}>
            <Plus />
            {t("hasExperience")}
          </Button>
          <Button type="button" size="lg" variant="outline" className="h-auto justify-start py-4 text-left" onClick={() => setDeclined(true)}>
            <X />
            {t("noExperience")}
          </Button>
        </div>
      );
    if (askFirst && declined) return <p className="rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">{t("noExperienceTip")}</p>;
    return (
      <Button type="button" variant="outline" onClick={add} className="self-start">
        <Plus />
        {t("addFirst")}
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {items.map((item, i) => (
        <div key={item.id} className="flex flex-col gap-3 rounded-xl border p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">{t("entry", { n: i + 1 })}</span>
            <Button type="button" variant="ghost" size="sm" onClick={() => section && removeItem(section.id, item.id)}>
              <X />
              {t("remove")}
            </Button>
          </div>
          <ItemForm type={type} item={item} onChange={(patch) => section && updateItem(section.id, item.id, patch)} />
        </div>
      ))}
      <Button type="button" variant="outline" onClick={add} className="self-start">
        <Plus />
        {t("addAnother")}
      </Button>
    </div>
  );
}

function SkillsQuestion() {
  const t = useTranslations("Guided");
  const section = useEditorStore((s) => s.resume.content.sections.find((x) => x.type === "skills"));
  const names = (section?.items ?? []).map((it) => ("name" in it ? it.name : "")).filter(Boolean);
  const [draft, setDraft] = useState("");

  function add(raw: string) {
    const st = useEditorStore.getState();
    const s = ensureSection("skills");
    const existing = new Set(names.map((n) => n.toLowerCase()));
    for (const name of raw.split(",").map((x) => x.trim()).filter(Boolean)) {
      if (existing.has(name.toLowerCase()) || s.items.length + existing.size >= 60) continue;
      existing.add(name.toLowerCase());
      const itemId = st.addItem(s.id);
      if (itemId) st.updateItem(s.id, itemId, { name: name.slice(0, 120) });
    }
    setDraft("");
  }

  function remove(name: string) {
    if (!section) return;
    const item = section.items.find((it) => "name" in it && it.name === name);
    if (item) useEditorStore.getState().removeItem(section.id, item.id);
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if ((e.key === "Enter" || e.key === ",") && draft.trim()) {
      e.preventDefault();
      add(draft);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <Input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKey} placeholder={t("skillPh")} aria-label={t("q.skills.title")} maxLength={200} />
        <Button type="button" variant="secondary" onClick={() => add(draft)} disabled={!draft.trim()}>
          <Plus />
          {t("add")}
        </Button>
      </div>
      {names.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {names.map((n) => (
            <span key={n} className="inline-flex items-center gap-1 rounded-full bg-primary/10 py-1 pr-1 pl-3 text-sm text-primary">
              {n}
              <button type="button" aria-label={`${t("remove")}: ${n}`} onClick={() => remove(n)} className="rounded-full p-0.5 hover:bg-primary/15">
                <X className="size-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
      <Suggestions title={t("suggested")} items={(t.raw("skillChips") as string[]).filter((c) => !names.includes(c))} onPick={add} />
    </div>
  );
}

function LanguagesQuestion() {
  const t = useTranslations("Guided");
  const te = useTranslations("Editor");
  const section = useEditorStore((s) => s.resume.content.sections.find((x) => x.type === "languages"));
  const items = (section?.items ?? []) as Extract<Section, { type: "languages" }>["items"];

  function add(name: string) {
    const st = useEditorStore.getState();
    const s = ensureSection("languages");
    const itemId = st.addItem(s.id);
    if (itemId) st.updateItem(s.id, itemId, { name });
  }

  return (
    <div className="flex flex-col gap-4">
      {items.map((item) => (
        <div key={item.id} className="flex flex-col gap-3 rounded-xl border p-4">
          <div className="flex justify-end">
            <Button type="button" variant="ghost" size="sm" onClick={() => section && useEditorStore.getState().removeItem(section.id, item.id)}>
              <X />
              {t("remove")}
            </Button>
          </div>
          <ItemForm type="languages" item={item} onChange={(patch) => section && useEditorStore.getState().updateItem(section.id, item.id, patch)} />
        </div>
      ))}
      <Suggestions
        title={items.length ? t("addLanguage") : t("suggested")}
        items={(t.raw("languageChips") as string[]).filter((c) => !items.some((i) => i.name === c))}
        onPick={add}
        extra={
          <button type="button" onClick={() => add("")} className="rounded-full border border-dashed px-3 py-1 text-sm text-muted-foreground hover:bg-muted">
            {te("section.add")}
          </button>
        }
      />
    </div>
  );
}

function Suggestions({ title, items, onPick, extra }: { title: string; items: string[]; onPick: (v: string) => void; extra?: ReactNode }) {
  if (!items.length && !extra) return null;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      <div className="flex flex-wrap gap-2">
        {items.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onPick(c)}
            className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Plus className="size-3.5" />
            {c}
          </button>
        ))}
        {extra}
      </div>
    </div>
  );
}
