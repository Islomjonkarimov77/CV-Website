"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useMe } from "@/features/auth/use-auth";
import { api, ApiError, json, type ResumeDto } from "@/lib/api";
import { useEditorStore } from "./store";

export type SyncStatus = "guest" | "local" | "saving" | "saved" | "error";

const DEBOUNCE_MS = 1500;
const RETRY_MS = 10_000;

/**
 * Kirgan foydalanuvchi uchun CV'ni serverga avtomatik saqlaydi.
 * Versiya ziddiyatida (409) serverdagi eng so'nggi variant yuklanadi.
 */
export function useServerSync() {
  const t = useTranslations("Sync");
  const qc = useQueryClient();
  const { data: me } = useMe();
  const remoteId = useEditorStore((s) => s.remoteId);
  const revision = useEditorStore((s) => s.revision);
  const syncedRevision = useEditorStore((s) => s.syncedRevision);
  const [status, setStatus] = useState<SyncStatus>("local");
  const inFlight = useRef(false);

  const push = useCallback(async () => {
    const st = useEditorStore.getState();
    if (!st.remoteId || inFlight.current || st.revision === st.syncedRevision) return;
    inFlight.current = true;
    const rev = st.revision;
    setStatus("saving");
    try {
      const dto = await api<ResumeDto>(`/resumes/${st.remoteId}`, {
        method: "PUT",
        body: json({ resume: st.resume, version: st.remoteVersion }),
      });
      useEditorStore.getState().markSynced({ id: dto.id, version: dto.version }, rev);
      setStatus("saved");
      void qc.invalidateQueries({ queryKey: ["resumes"] });
    } catch (err) {
      if (err instanceof ApiError && err.code === "RESUME_VERSION_CONFLICT") {
        const latest = await api<ResumeDto>(`/resumes/${st.remoteId}`);
        useEditorStore.getState().load(latest.resume, { id: latest.id, version: latest.version });
        toast.warning(t("conflict"));
        setStatus("saved");
      } else if (err instanceof ApiError && (err.status === 404 || err.status === 403)) {
        // CV o'chirilgan yoki boshqa akkaunt: mahalliy qoralama sifatida qoladi
        useEditorStore.getState().detach();
        setStatus("local");
      } else {
        setStatus("error");
      }
    } finally {
      inFlight.current = false;
    }
  }, [qc, t]);

  // O'zgarishdan keyin debounce bilan saqlash
  useEffect(() => {
    if (!me || !remoteId || revision === syncedRevision) return;
    const id = setTimeout(push, status === "error" ? RETRY_MS : DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [me, remoteId, revision, syncedRevision, push, status]);

  // Sahifadan chiqishda saqlanmagan o'zgarish bo'lsa ogohlantirish
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      const st = useEditorStore.getState();
      if (st.remoteId && st.revision !== st.syncedRevision) e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  /** Mehmon qoralamasini akkauntga birinchi marta saqlash */
  const saveToAccount = useCallback(async () => {
    const st = useEditorStore.getState();
    setStatus("saving");
    try {
      const dto = await api<ResumeDto>("/resumes", { method: "POST", body: json({ resume: st.resume }) });
      useEditorStore.getState().markSynced({ id: dto.id, version: dto.version }, st.revision);
      setStatus("saved");
      toast.success(t("savedToAccount"));
      void qc.invalidateQueries({ queryKey: ["resumes"] });
      return true;
    } catch (err) {
      setStatus("local");
      toast.error(err instanceof ApiError && err.code === "PLAN_LIMIT_RESUMES" ? t("limit") : t("offline"));
      return false;
    }
  }, [qc, t]);

  const effective: SyncStatus = !me ? "guest" : !remoteId ? "local" : revision !== syncedRevision && status === "saved" ? "saving" : status === "local" ? "saved" : status;
  return { status: effective, me, saveToAccount };
}
