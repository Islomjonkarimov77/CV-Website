"use client";

import { canCreateResume, createEmptyResume, TEMPLATE_IDS, type CvLocale } from "@cv/schema";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, FilePlus2, FileText, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useEditorStore } from "@/features/editor/store";
import { useMe } from "@/features/auth/use-auth";
import { useRouter } from "@/i18n/navigation";
import { api, ApiError, type ResumeDto, type ResumeSummary } from "@/lib/api";

export function Dashboard() {
  const t = useTranslations("Dashboard");
  const ts = useTranslations("Sync");
  const tn = useTranslations("Editor.design.templates");
  const format = useFormatter();
  const locale = useLocale() as CvLocale;
  const router = useRouter();
  const qc = useQueryClient();
  const { data: me, isLoading: meLoading } = useMe();
  const [toDelete, setToDelete] = useState<ResumeSummary | null>(null);

  useEffect(() => {
    if (!meLoading && !me) router.replace("/login?next=/dashboard");
  }, [me, meLoading, router]);

  const list = useQuery({
    queryKey: ["resumes"],
    queryFn: () => api<ResumeSummary[]>("/resumes"),
    enabled: !!me,
  });

  const open = useMutation({
    mutationFn: (id: string) => api<ResumeDto>(`/resumes/${id}`),
    onSuccess: (dto) => {
      useEditorStore.getState().load(dto.resume, { id: dto.id, version: dto.version });
      router.push("/editor");
    },
    onError: () => toast.error(ts("offline")),
  });

  const duplicate = useMutation({
    mutationFn: (id: string) => api<ResumeDto>(`/resumes/${id}/duplicate`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["resumes"] }),
    onError: (err) => err instanceof ApiError && err.code === "PLAN_LIMIT_RESUMES"
        ? toast.info(t("limit"), { action: { label: ts("premiumCta"), onClick: () => router.push("/premium") } })
        : toast.error(ts("offline")),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api<void>(`/resumes/${id}`, { method: "DELETE" }),
    onSuccess: (_d, id) => {
      if (useEditorStore.getState().remoteId === id) useEditorStore.getState().detach();
      toast.success(t("deleted"));
      return qc.invalidateQueries({ queryKey: ["resumes"] });
    },
  });

  function createNew() {
    if (me && list.data && !canCreateResume(me.plan, list.data.length)) {
      toast.info(t("limit"), { action: { label: ts("premiumCta"), onClick: () => router.push("/premium") } });
      return;
    }
    useEditorStore.getState().load(createEmptyResume(locale));
    router.push("/editor");
  }

  if (!me || list.isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-36 rounded-xl" />
        ))}
      </div>
    );
  }

  const items = list.data ?? [];
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
          <Badge variant={me.plan === "premium" ? "default" : "secondary"}>{t(`plan.${me.plan}`)}</Badge>
        </div>
        <Button onClick={createNew}>
          <FilePlus2 />
          {t("new")}
        </Button>
      </div>

      {items.length === 0 ? (
        <Card className="items-center py-12 text-center">
          <FileText className="size-10 text-muted-foreground" />
          <CardDescription>{t("empty")}</CardDescription>
          <Button onClick={createNew}>{t("emptyCta")}</Button>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((r) => (
            <Card key={r.id} className="gap-4">
              <CardHeader className="flex-row items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <CardTitle className="truncate text-base">{r.title}</CardTitle>
                  <CardDescription>
                    {t("updated", { date: format.dateTime(new Date(r.updatedAt), { dateStyle: "medium", timeStyle: "short" }) })}
                  </CardDescription>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="-mr-2 -mt-1 shrink-0" aria-label="Menu">
                      <MoreVertical />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => duplicate.mutate(r.id)}>
                      <Copy />
                      {t("duplicate")}
                    </DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" onSelect={() => setToDelete(r)}>
                      <Trash2 />
                      {t("delete")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardHeader>
              <CardFooter className="mt-auto justify-between gap-2">
                <Badge variant="outline">{(TEMPLATE_IDS as readonly string[]).includes(r.templateId) ? tn(r.templateId as (typeof TEMPLATE_IDS)[number]) : r.templateId}</Badge>
                <Button size="sm" variant="secondary" onClick={() => open.mutate(r.id)} disabled={open.isPending}>
                  <Pencil />
                  {t("open")}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <AlertDialog open={!!toDelete} onOpenChange={(v) => !v && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{toDelete?.title}</AlertDialogTitle>
            <AlertDialogDescription>{t("deleteConfirm")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => toDelete && remove.mutate(toDelete.id)}
            >
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
