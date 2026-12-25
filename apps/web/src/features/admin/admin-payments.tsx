"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Check, Loader2, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMe } from "@/features/auth/use-auth";
import { useRouter } from "@/i18n/navigation";
import { groupThousands } from "@/features/billing/premium-view";
import { api, json } from "@/lib/api";

const pad = (n: number) => String(n).padStart(2, "0");
const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

type Status = "pending" | "approved" | "rejected";
interface PaymentRow {
  id: string;
  method: "p2p" | "stars";
  status: Status;
  amount: number;
  currency: string;
  note: string | null;
  createdAt: string;
  hasReceipt: boolean;
  user: { id: string; name: string; telegramUsername: string | null; email: string | null; plan: "free" | "premium" };
}

/** To'lovlarni tasdiqlash paneli. Faqat admin (ADMIN_TELEGRAM_IDS) ko'radi, API ham tekshiradi. */
export function AdminPayments() {
  const t = useTranslations("Admin");
  const router = useRouter();
  const qc = useQueryClient();
  const { data: me, isLoading } = useMe();
  const [status, setStatus] = useState<Status>("pending");
  const [notes, setNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isLoading && !me) router.replace("/login?next=/admin");
  }, [isLoading, me, router]);

  const list = useQuery({
    queryKey: ["admin", "payments", status],
    queryFn: () => api<PaymentRow[]>(`/admin/payments?status=${status}`),
    enabled: me?.role === "admin",
    refetchInterval: 30_000,
  });

  const review = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: "approve" | "reject" }) =>
      api(`/admin/payments/${id}/${decision}`, { method: "POST", body: json(decision === "reject" ? { note: notes[id] ?? "" } : {}) }),
    onSuccess: (_d, v) => {
      toast.success(v.decision === "approve" ? t("approved") : t("rejected"));
      return qc.invalidateQueries({ queryKey: ["admin", "payments"] });
    },
    onError: () => toast.error(t("error")),
  });

  if (isLoading || !me) return <Skeleton className="h-64 rounded-xl" />;
  if (me.role !== "admin")
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t("forbidden")}</CardTitle>
        </CardHeader>
      </Card>
    );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
        <Button variant="outline" size="sm" onClick={() => void list.refetch()} disabled={list.isFetching}>
          <RefreshCw className={list.isFetching ? "animate-spin" : undefined} />
          {t("refresh")}
        </Button>
      </div>
      <Tabs value={status} onValueChange={(v) => setStatus(v as Status)}>
        <TabsList>
          {(["pending", "approved", "rejected"] as const).map((s) => (
            <TabsTrigger key={s} value={s}>
              {t(`status.${s}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {list.isLoading ? (
        <Skeleton className="h-48 rounded-xl" />
      ) : !list.data?.length ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.data.map((p) => (
            <Card key={p.id}>
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                  {p.user.name}
                  <Badge variant="secondary">{p.method === "p2p" ? t("card") : "Stars"}</Badge>
                  {p.user.plan === "premium" && <Badge>Premium</Badge>}
                </CardTitle>
                <CardDescription>
                  {[p.user.telegramUsername ? `@${p.user.telegramUsername}` : p.user.email, fmtDate(p.createdAt)]
                    .filter(Boolean)
                    .join(" · ")}
                  <br />
                  {p.currency === "UZS" ? `${groupThousands(p.amount)} so'm` : `${p.amount} ⭐`}
                  {p.note ? ` · ${p.note}` : ""}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {p.hasReceipt && (
                  <a href={`/api/v1/admin/payments/${p.id}/receipt`} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element -- himoyalangan API rasmi */}
                    <img src={`/api/v1/admin/payments/${p.id}/receipt`} alt={t("receipt")} className="max-h-72 w-full rounded-lg border object-contain" loading="lazy" />
                  </a>
                )}
                {p.status === "pending" && (
                  <>
                    <Input
                      placeholder={t("notePh")}
                      value={notes[p.id] ?? ""}
                      onChange={(e) => setNotes((n) => ({ ...n, [p.id]: e.target.value }))}
                      maxLength={300}
                    />
                    <div className="flex gap-2">
                      <Button className="flex-1" disabled={review.isPending} onClick={() => review.mutate({ id: p.id, decision: "approve" })}>
                        {review.isPending && review.variables?.id === p.id ? <Loader2 className="animate-spin" /> : <Check />}
                        {t("approve")}
                      </Button>
                      <Button variant="outline" className="flex-1" disabled={review.isPending} onClick={() => review.mutate({ id: p.id, decision: "reject" })}>
                        <X />
                        {t("reject")}
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
