"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Check, Clock, Copy, Crown, ImageUp, Loader2, Send, Star, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { meKey, useMe } from "@/features/auth/use-auth";
import { Link } from "@/i18n/navigation";
import { api, ApiError, json } from "@/lib/api";
import { billingKey, receiptFileToDataUrl, useBilling } from "./use-billing";

export const groupThousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

const BENEFITS = ["resumes", "templates", "docx", "ai", "forever"] as const;

export function PremiumView() {
  const t = useTranslations("Premium");
  const qc = useQueryClient();
  const { data: me, isLoading: meLoading } = useMe();
  const billing = useBilling(!!me && me.plan !== "premium", true);
  const data = billing.data;
  const wasPremium = useRef(me?.plan === "premium");

  // Admin tasdiqlagach yoki Stars to'langach tarifni yangilaymiz
  useEffect(() => {
    if (data?.plan === "premium" && me?.plan !== "premium") void qc.invalidateQueries({ queryKey: meKey });
  }, [data?.plan, me?.plan, qc]);
  useEffect(() => {
    if (me?.plan === "premium" && !wasPremium.current) {
      wasPremium.current = true;
      toast.success(t("activated"));
    }
  }, [me?.plan, t]);

  // Server va brauzerda bir xil chiqishi uchun (Intl turlicha bo'sh joy qo'yadi, hydration xatosi bo'ladi)
  const priceUzs = groupThousands(data?.price.uzs ?? 15000);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <section className="flex flex-col gap-5">
        <Badge variant="secondary" className="w-fit gap-1">
          <Crown className="size-3.5" />
          Premium
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">{t("title")}</h1>
        <p className="text-muted-foreground">{t("subtitle")}</p>
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-bold tabular-nums">{priceUzs}</span>
          <span className="text-lg text-muted-foreground">{t("currency")}</span>
          <span className="text-sm text-muted-foreground">· {t("oneTime")}</span>
        </div>
        <ul className="flex flex-col gap-3">
          {BENEFITS.map((b) => (
            <li key={b} className="flex items-start gap-3">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="size-3.5" />
              </span>
              <span>{t(`benefits.${b}`)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        {meLoading ? (
          <Skeleton className="h-80 rounded-xl" />
        ) : !me ? (
          <Card>
            <CardHeader>
              <CardTitle>{t("loginTitle")}</CardTitle>
              <CardDescription>{t("loginText")}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild size="lg">
                <Link href="/login?next=/premium">{t("login")}</Link>
              </Button>
            </CardContent>
          </Card>
        ) : me.plan === "premium" ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Crown className="size-5" />
                {t("havePremium")}
              </CardTitle>
              <CardDescription>{t("havePremiumText")}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild>
                <Link href="/dashboard">{t("toDashboard")}</Link>
              </Button>
            </CardContent>
          </Card>
        ) : !data ? (
          <Skeleton className="h-80 rounded-xl" />
        ) : !data.methods.p2p && !data.methods.stars ? (
          <Card>
            <CardHeader>
              <CardTitle>{t("unavailableTitle")}</CardTitle>
              <CardDescription>{t("unavailableText")}</CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>{t("payTitle")}</CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue={data.methods.p2p ? "p2p" : "stars"}>
                <TabsList className="mb-4 w-full">
                  {data.methods.p2p && <TabsTrigger value="p2p">{t("tabCard")}</TabsTrigger>}
                  {data.methods.stars && <TabsTrigger value="stars">{t("tabStars")}</TabsTrigger>}
                </TabsList>
                {data.methods.p2p && (
                  <TabsContent value="p2p">
                    <CardPayment priceUzs={priceUzs} card={data.methods.p2p} pending={data.pending} lastRejected={data.lastRejected} />
                  </TabsContent>
                )}
                {data.methods.stars && (
                  <TabsContent value="stars">
                    <StarsPayment stars={data.price.stars} />
                  </TabsContent>
                )}
              </Tabs>
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}

function CardPayment({
  priceUzs,
  card,
  pending,
  lastRejected,
}: {
  priceUzs: string;
  card: { cardNumber: string; cardHolder: string };
  pending: { id: string; createdAt: string } | null;
  lastRejected: { note: string | null } | null;
}) {
  const t = useTranslations("Premium");
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [reading, setReading] = useState(false);

  const submit = useMutation({
    mutationFn: (dataUrl: string) => api<{ id: string }>("/billing/p2p", { method: "POST", body: json({ receipt: dataUrl }) }),
    onSuccess: () => {
      setReceipt(null);
      toast.success(t("sent"));
      return qc.invalidateQueries({ queryKey: billingKey });
    },
    onError: (err) => toast.error(err instanceof ApiError && err.code === "PAYMENT_PENDING" ? t("alreadyPending") : t("sendError")),
  });

  async function onFile(file: File | undefined) {
    if (!file) return;
    setReading(true);
    try {
      setReceipt(await receiptFileToDataUrl(file));
    } catch {
      toast.error(t("fileError"));
    } finally {
      setReading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  if (pending)
    return (
      <div className="flex flex-col items-start gap-3 rounded-xl border bg-muted/40 p-5">
        <Clock className="size-6 text-muted-foreground" />
        <p className="font-medium">{t("pendingTitle")}</p>
        <p className="text-sm text-muted-foreground">{t("pendingText")}</p>
      </div>
    );

  const digits = card.cardNumber.replace(/\s+/g, "");
  return (
    <div className="flex flex-col gap-5">
      {lastRejected && (
        <div className="flex gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
          <TriangleAlert className="size-4 shrink-0 translate-y-0.5 text-destructive" />
          <span>
            {t("rejected")}
            {lastRejected.note ? ` ${t("reason")}: ${lastRejected.note}` : ""}
          </span>
        </div>
      )}
      <ol className="flex flex-col gap-5">
        <li className="flex flex-col gap-2">
          <span className="text-sm font-medium">1. {t("step1", { amount: priceUzs })}</span>
          <div className="flex items-center justify-between gap-3 rounded-xl border bg-muted/40 p-4">
            <div className="min-w-0">
              <div className="font-mono text-lg font-semibold tracking-wider tabular-nums sm:text-xl">{digits.replace(/(\d{4})(?=\d)/g, "$1 ")}</div>
              {card.cardHolder && <div className="text-sm text-muted-foreground">{card.cardHolder}</div>}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigator.clipboard.writeText(digits).then(() => toast.success(t("copied")), () => undefined)}
            >
              <Copy />
              {t("copy")}
            </Button>
          </div>
        </li>
        <li className="flex flex-col gap-2">
          <span className="text-sm font-medium">2. {t("step2")}</span>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
          {receipt ? (
            <div className="flex items-start gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- data URL preview */}
              <img src={receipt} alt={t("receiptAlt")} className="max-h-48 w-auto rounded-lg border" />
              <Button type="button" variant="ghost" size="sm" onClick={() => fileRef.current?.click()}>
                {t("change")}
              </Button>
            </div>
          ) : (
            <Button type="button" variant="outline" className="h-24 border-dashed" onClick={() => fileRef.current?.click()} disabled={reading}>
              {reading ? <Loader2 className="animate-spin" /> : <ImageUp />}
              {t("upload")}
            </Button>
          )}
        </li>
        <li className="flex flex-col gap-2">
          <span className="text-sm font-medium">3. {t("step3")}</span>
          <Button type="button" size="lg" disabled={!receipt || submit.isPending} onClick={() => receipt && submit.mutate(receipt)}>
            {submit.isPending ? <Loader2 className="animate-spin" /> : <Send />}
            {t("send")}
          </Button>
        </li>
      </ol>
    </div>
  );
}

function StarsPayment({ stars }: { stars: number }) {
  const t = useTranslations("Premium");
  const qc = useQueryClient();
  const [waiting, setWaiting] = useState(false);

  // To'lov Telegram ilovasida bo'ladi: qaytgunicha tarifni tez-tez tekshiramiz (3 daqiqa)
  useEffect(() => {
    if (!waiting) return;
    const iv = setInterval(() => void qc.invalidateQueries({ queryKey: billingKey }), 4000);
    const stop = setTimeout(() => setWaiting(false), 180_000);
    return () => {
      clearInterval(iv);
      clearTimeout(stop);
    };
  }, [waiting, qc]);

  const invoice = useMutation({
    // Yangi oyna bosish paytida ochiladi (keyin ochilsa brauzer bloklaydi), havola tayyor bo'lgach unga o'tadi
    mutationFn: async (win: Window | null) => ({ win, ...(await api<{ url: string }>("/billing/stars", { method: "POST" })) }),
    onSuccess: ({ win, url }) => {
      setWaiting(true);
      if (win) win.location.href = url;
      else window.location.href = url;
    },
    onError: (_e, win) => {
      win?.close();
      toast.error(t("sendError"));
    },
  });

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">{t("starsText")}</p>
      <Button size="lg" onClick={() => invoice.mutate(window.open("", "_blank"))} disabled={invoice.isPending}>
        {invoice.isPending ? <Loader2 className="animate-spin" /> : <Star />}
        {t("payStars", { stars })}
      </Button>
      {waiting && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          {t("starsWaiting")}
        </p>
      )}
    </div>
  );
}
