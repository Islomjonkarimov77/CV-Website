import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { SiteHeader } from "@/components/layout/site-header";
import { PremiumView } from "@/features/billing/premium-view";

export async function generateMetadata({ params }: PageProps<"/[locale]/premium">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Premium" });
  return { title: t("metaTitle"), robots: { index: true } };
}

export default async function Page({ params }: PageProps<"/[locale]/premium">) {
  const { locale } = await params;
  setRequestLocale(locale as AppLocale);
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <PremiumView />
      </main>
    </>
  );
}
