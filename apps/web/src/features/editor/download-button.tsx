"use client";

import { canExportDocx, canUseTemplate } from "@cv/schema";
import { ChevronDown, Download, FileText, ImageIcon, Loader2, Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useMe } from "@/features/auth/use-auth";
import { api, ApiError, apiBlob, json, type ResumeDto } from "@/lib/api";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { downloadBlob, pdfToPng, renderResumePdf, resumeFileName } from "./preview/render-pdf";
import { useEditorStore } from "./store";

/** Saqlanmagan o'zgarishlarni serverga yozib, eksport so'nggi variantdan bo'lishini ta'minlaydi. */
async function flushToServer(): Promise<string> {
  const st = useEditorStore.getState();
  if (!st.remoteId) {
    const dto = await api<ResumeDto>("/resumes", { method: "POST", body: json({ resume: st.resume }) });
    st.markSynced({ id: dto.id, version: dto.version }, st.revision);
    return dto.id;
  }
  if (st.revision !== st.syncedRevision) {
    const dto = await api<ResumeDto>(`/resumes/${st.remoteId}`, {
      method: "PUT",
      body: json({ resume: st.resume, version: st.remoteVersion }),
    });
    st.markSynced({ id: dto.id, version: dto.version }, st.revision);
  }
  return st.remoteId;
}

/**
 * Bepul shablonlar PDF'i brauzerda yaratiladi (serverga yuk yo'q).
 * Premium shablon va Word (DOCX) server orqali, tarif tekshirilgan holda beriladi.
 */
export function DownloadButton({ className }: { className?: string }) {
  const t = useTranslations("Editor");
  const ts = useTranslations("Sync");
  const { data: me } = useMe();
  const plan = me?.plan ?? "free";
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function run(format: "pdf" | "docx" | "png") {
    const resume = useEditorStore.getState().resume;
    const needsServer = format === "docx" || !canUseTemplate("free", resume.theme.templateId);
    if (needsServer && (format === "docx" ? !canExportDocx(plan) : !canUseTemplate(plan, resume.theme.templateId))) {
      toast.info(format === "docx" ? ts("premiumDocx") : t("downloadPremium"), {
        action: { label: ts("premiumCta"), onClick: () => router.push("/premium") },
      });
      return;
    }
    setBusy(true);
    try {
      const serverFormat = format === "docx" ? "docx" : "pdf";
      const source = needsServer
        ? await apiBlob(`/resumes/${await flushToServer()}/export?format=${serverFormat}`)
        : await renderResumePdf(resume);
      // PNG brauzerda PDF'dan chiziladi: shablon va tarif qoidalari PDF bilan bir xil
      const blob = format === "png" ? await pdfToPng(source) : source;
      downloadBlob(blob, resumeFileName(resume, format));
      toast.success(t("downloadDone"));
    } catch (err) {
      console.error(err);
      toast.error(t("downloadError"));
    } finally {
      setBusy(false);
    }
  }

  async function sendToTelegram() {
    const resume = useEditorStore.getState().resume;
    if (!canUseTemplate(plan, resume.theme.templateId)) {
      toast.info(t("downloadPremium"), { action: { label: ts("premiumCta"), onClick: () => router.push("/premium") } });
      return;
    }
    setBusy(true);
    try {
      await api(`/resumes/${await flushToServer()}/send-telegram`, { method: "POST" });
      toast.success(ts("telegramSent"));
    } catch (err) {
      toast.error(err instanceof ApiError && err.code === "BOT_NOT_STARTED" ? ts("telegramStart") : t("downloadError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={cn("inline-flex", className)}>
      <Button onClick={() => void run("pdf")} disabled={busy} className="flex-1 rounded-r-none">
        {busy ? <Loader2 className="animate-spin" /> : <Download />}
        {busy ? t("downloading") : t("download")}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button disabled={busy} size="icon" className="rounded-l-none border-l border-primary-foreground/20" aria-label={ts("downloadWord")}>
            <ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => void run("pdf")}>
            <Download />
            PDF
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void run("png")}>
            <ImageIcon />
            {ts("downloadPng")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void run("docx")}>
            <FileText />
            {ts("downloadWord")}
          </DropdownMenuItem>
          {me?.hasTelegram && (
            <DropdownMenuItem onSelect={() => void sendToTelegram()}>
              <Send />
              {ts("sendTelegram")}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
