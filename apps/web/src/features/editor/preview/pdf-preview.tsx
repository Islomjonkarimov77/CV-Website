"use client";

import type { Resume } from "@cv/schema";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/utils";
import { renderResumePdf } from "./render-pdf";

type PdfJs = typeof import("pdfjs-dist");
let pdfjsPromise: Promise<PdfJs> | null = null;
function loadPdfJs(): Promise<PdfJs> {
  pdfjsPromise ??= import("pdfjs-dist").then((m) => {
    m.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    return m;
  });
  return pdfjsPromise;
}

/**
 * Jonli ko'rinish: CV yuklab olinadigan PDF bilan aynan bir xil hujjatdan chiziladi.
 * Yangi sahifalar fonda chiziladi va tayyor bo'lgach almashtiriladi (miltillamaydi).
 */
export function PdfPreview({ resume, className }: { resume: Resume; className?: string }) {
  const t = useTranslations("Editor");
  const debounced = useDebouncedValue(resume, 350);
  const containerRef = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => setWidth(Math.floor(entries[0]?.contentRect.width ?? 0)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (width < 50) return;
    let cancelled = false;
    (async () => {
      try {
        const [blob, pdfjs] = await Promise.all([renderResumePdf(debounced), loadPdfJs()]);
        const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) });
        const doc = await task.promise;
        const canvases: HTMLCanvasElement[] = [];
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: (width / base.width) * dpr });
          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.width = `${width}px`;
          canvas.className = "block rounded-sm bg-white shadow-md ring-1 ring-black/5";
          canvas.setAttribute("aria-hidden", "true");
          await page.render({ canvas, viewport }).promise;
          canvases.push(canvas);
        }
        await task.destroy();
        if (cancelled || !pagesRef.current) return;
        pagesRef.current.replaceChildren(...canvases);
        setStatus("ready");
      } catch (err) {
        if (!cancelled) {
          console.error(err);
          setStatus("error");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [debounced, width]);

  return (
    <div ref={containerRef} className={cn("relative w-full", className)} aria-label={t("preview")} role="img">
      <div ref={pagesRef} className="flex flex-col gap-4" />
      {status === "loading" && (
        <div className="flex aspect-[1/1.414] w-full items-center justify-center gap-2 rounded-sm bg-white text-sm text-muted-foreground shadow-md">
          <Loader2 className="size-4 animate-spin" />
          {t("previewLoading")}
        </div>
      )}
      {status === "error" && <p className="p-4 text-sm text-destructive">{t("previewError")}</p>}
    </div>
  );
}
