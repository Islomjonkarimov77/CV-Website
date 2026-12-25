"use client";

import { SECTION_TYPES, type SectionType } from "@cv/schema";
import { sampleResume } from "@cv/templates/sample";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  FilePlus2,
  ListChecks,
  MoreHorizontal,
  PencilLine,
  Plus,
  Sparkles,
  Wand2,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { siteConfig } from "@/config/site";
import { useHydrated } from "@/hooks/use-hydrated";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { CompletenessMeter } from "./completeness-meter";
import { DownloadButton } from "./download-button";
import { GuidedMode } from "./guided/guided-mode";
import { SyncIndicator } from "./sync-indicator";
import { useServerSync } from "./use-server-sync";
import { PdfPreview } from "./preview/pdf-preview";
import { BasicsStep } from "./steps/basics-step";
import { DesignStep } from "./steps/design-step";
import { SectionStep } from "./steps/section-step";
import { SummaryStep } from "./steps/summary-step";
import { useEditorStore } from "./store";

type StepId = "basics" | "summary" | "design" | `section:${string}`;

export function EditorShell({ locale }: { locale: "uz" | "ru" | "en" }) {
  const hydrated = useHydrated();
  if (!hydrated) return <EditorSkeleton />;
  return <Editor locale={locale} />;
}

function Editor({ locale }: { locale: "uz" | "ru" | "en" }) {
  const sync = useServerSync();
  const t = useTranslations("Editor");
  const resume = useEditorStore((s) => s.resume);
  const sections = resume.content.sections;
  const [stepId, setStepId] = useState<StepId>("basics");
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");
  const [confirmNew, setConfirmNew] = useState(false);
  const formTop = useRef<HTMLDivElement>(null);
  // Yangi (bo'sh) CV oddiy rejimda ochiladi; tanlov brauzerda eslab qolinadi
  const [mode, setModeState] = useState<"guided" | "full">(() => {
    const saved =
      typeof window !== "undefined"
        ? window.localStorage.getItem("cvchi-mode")
        : null;
    if (saved === "guided" || saved === "full") return saved;
    return useEditorStore.getState().resume.content.basics.fullName
      ? "full"
      : "guided";
  });
  function setMode(next: "guided" | "full") {
    setModeState(next);
    window.localStorage.setItem("cvchi-mode", next);
  }

  // Birinchi kirishda CV tili interfeys tili bilan bir xil bo'ladi
  const revision = useEditorStore((s) => s.revision);
  useEffect(() => {
    const st = useEditorStore.getState();
    if (
      st.revision === 0 &&
      st.resume.locale !== locale &&
      !st.resume.content.basics.fullName
    )
      st.reset(locale);
  }, [locale, revision]);

  const steps = useMemo(
    () => [
      { id: "basics" as StepId, label: t("steps.basics") },
      { id: "summary" as StepId, label: t("steps.summary") },
      ...sections.map((s) => ({
        id: `section:${s.id}` as StepId,
        label: s.title || t(`sectionTypes.${s.type}`),
      })),
      { id: "design" as StepId, label: t("steps.design") },
    ],
    [sections, t],
  );
  const index = Math.max(
    0,
    steps.findIndex((s) => s.id === stepId),
  );
  const current = steps[index]!;

  function go(id: StepId) {
    setStepId(id);
    setMobileView("edit");
    formTop.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function addSection(type: SectionType) {
    go(`section:${useEditorStore.getState().addSection(type)}`);
  }

  const section = current.id.startsWith("section:")
    ? sections.find((s) => `section:${s.id}` === current.id)
    : undefined;

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3 sm:px-4">
        <Link href="/" className="mr-1 text-lg font-bold tracking-tight">
          {siteConfig.name}
          <span className="text-primary">.</span>
        </Link>
        <div className="hidden md:block">
          <CompletenessMeter />
        </div>
        <div className="ml-auto flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMode(mode === "guided" ? "full" : "guided")}
            aria-pressed={mode === "guided"}
          >
            {mode === "guided" ? <ListChecks /> : <Wand2 />}
            {mode === "guided" ? t("modeFull") : t("modeGuided")}
          </Button>
          <SyncIndicator sync={sync} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Menu">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onSelect={() => {
                  // Namuna matni o'zbekcha; sana va bo'lim nomlari tanlangan tilda chiqadi
                  const st = useEditorStore.getState();
                  st.load(sampleResume());
                  if (locale !== "uz") st.setLocale(locale);
                  setMode("full");
                }}
              >
                <Sparkles />
                {t("sample")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setConfirmNew(true)}>
                <FilePlus2 />
                {t("newCv")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <DownloadButton className="hidden sm:inline-flex" />
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,7fr)_minmax(0,6fr)]">
        {/* Forma */}
        <div
          className={cn(
            "flex min-h-0 min-w-0 flex-col",
            mobileView === "preview" && "hidden lg:flex",
          )}
        >
          <nav
            aria-label={t("title")}
            className={cn("shrink-0 border-b", mode === "guided" && "hidden")}
          >
            <ol className="flex gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none] sm:px-4">
              {steps.map((s, i) => (
                <li key={s.id} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => go(s.id)}
                    aria-current={s.id === current.id ? "step" : undefined}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      s.id === current.id
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <span className="tabular-nums opacity-70">{i + 1}</span>
                    {s.label}
                  </button>
                </li>
              ))}
              <li className="shrink-0">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="rounded-full text-muted-foreground"
                    >
                      <Plus />
                      {t("section.addSection")}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {SECTION_TYPES.map((type) => (
                      <DropdownMenuItem
                        key={type}
                        onSelect={() => addSection(type)}
                      >
                        {t(`sectionTypes.${type}`)}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            </ol>
          </nav>

          <div className="min-h-0 flex-1 overflow-y-auto">
            <div
              ref={formTop}
              className="mx-auto w-full max-w-2xl px-4 py-6 pb-28 sm:px-6 lg:pb-10"
            >
              {mode === "guided" ? (
                <GuidedMode onFinish={() => setMode("full")} />
              ) : (
                <>
                  <h1 className="mb-5 text-2xl font-semibold tracking-tight">
                    {current.label}
                  </h1>
                  {current.id === "basics" && <BasicsStep />}
                  {current.id === "summary" && <SummaryStep />}
                  {current.id === "design" && <DesignStep />}
                  {section && (
                    <SectionStep
                      key={section.id}
                      section={section}
                      onRemoved={() => go("design")}
                    />
                  )}

                  <div className="mt-8 flex items-center justify-between gap-2 border-t pt-5">
                    <Button
                      variant="ghost"
                      disabled={index === 0}
                      onClick={() => go(steps[index - 1]!.id)}
                    >
                      <ArrowLeft />
                      {t("back")}
                    </Button>
                    {index < steps.length - 1 ? (
                      <Button onClick={() => go(steps[index + 1]!.id)}>
                        {t("next")}
                        <ArrowRight />
                      </Button>
                    ) : (
                      <DownloadButton />
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Jonli ko'rinish */}
        <aside
          aria-label={t("preview")}
          className={cn(
            "min-h-0 overflow-y-auto bg-muted/60 px-4 py-6 lg:border-l",
            mobileView === "edit" && "hidden lg:block",
          )}
        >
          <div className="mx-auto w-full max-w-[640px] pb-24 lg:pb-0">
            <PdfPreview resume={resume} />
          </div>
        </aside>
      </div>

      {/* Mobil pastki panel */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t bg-background/95 p-3 backdrop-blur lg:hidden">
        <Button
          variant="outline"
          className="flex-1"
          onClick={() =>
            setMobileView((v) => (v === "edit" ? "preview" : "edit"))
          }
        >
          {mobileView === "edit" ? <Eye /> : <PencilLine />}
          {mobileView === "edit" ? t("preview") : t("edit")}
        </Button>
        <DownloadButton className="flex-1" />
      </div>

      <AlertDialog open={confirmNew} onOpenChange={setConfirmNew}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("newCv")}</AlertDialogTitle>
            <AlertDialogDescription>{t("newCvConfirm")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("section.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                useEditorStore.getState().reset(locale);
                setMode("guided");
                go("basics");
              }}
            >
              {t("newCv")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function EditorSkeleton() {
  return (
    <div className="flex h-dvh flex-col">
      <div className="h-14 border-b" />
      <div className="grid flex-1 gap-6 p-6 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-3/4" />
        </div>
        <Skeleton className="hidden aspect-[1/1.414] w-full lg:block" />
      </div>
    </div>
  );
}
