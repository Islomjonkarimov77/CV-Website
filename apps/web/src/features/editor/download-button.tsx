"use client";

import { canUseTemplate } from "@cv/schema";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { downloadBlob, renderResumePdf, resumeFileName } from "./preview/render-pdf";
import { useEditorStore } from "./store";

/**
 * Bepul shablonlar PDF'i brauzerda yaratiladi (serverga yuk yo'q).
 * Premium shablonlar keyinroq server orqali, tarif tekshirilgan holda beriladi.
 */
export function DownloadButton({ className }: { className?: string }) {
  const t = useTranslations("Editor");
  const [busy, setBusy] = useState(false);

  async function onClick() {
    const resume = useEditorStore.getState().resume;
    if (!canUseTemplate("free", resume.theme.templateId)) {
      toast.info(t("downloadPremium"));
      return;
    }
    setBusy(true);
    try {
      downloadBlob(await renderResumePdf(resume), resumeFileName(resume, "pdf"));
      toast.success(t("downloadDone"));
    } catch (err) {
      console.error(err);
      toast.error(t("downloadError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button onClick={onClick} disabled={busy} className={className}>
      {busy ? <Loader2 className="animate-spin" /> : <Download />}
      {busy ? t("downloading") : t("download")}
    </Button>
  );
}
