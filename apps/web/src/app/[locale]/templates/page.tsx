import { canUseTemplate, TEMPLATE_IDS } from "@cv/schema";
import { TEMPLATE_META } from "@cv/templates";
import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { UseTemplateButton } from "@/features/templates/use-template-button";
import type { AppLocale } from "@/i18n/routing";

const NAMES = { classic: "Classic", modern: "Modern", minimal: "Minimal", creative: "Creative" } as const;

export async function generateMetadata({ params }: PageProps<"/[locale]/templates">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as AppLocale, namespace: "Templates" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function TemplatesPage({ params }: PageProps<"/[locale]/templates">) {
  const { locale } = await params;
  setRequestLocale(locale as AppLocale);
  const t = await getTranslations("Templates");
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-8 max-w-2xl space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
          <p className="text-muted-foreground">{t("subtitle")}</p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {TEMPLATE_IDS.map((id) => {
            const meta = TEMPLATE_META[id];
            const free = canUseTemplate("free", id);
            return (
              <Card key={id} className="gap-4 overflow-hidden pt-0">
                <div className="border-b bg-muted/40 p-4">
                  <Image
                    src={`/templates/${id}.jpg`}
                    alt={NAMES[id]}
                    width={827}
                    height={1169}
                    className="w-full rounded-sm shadow-md ring-1 ring-black/5"
                    sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  />
                </div>
                <CardHeader className="flex-row items-center justify-between">
                  <CardTitle>{NAMES[id]}</CardTitle>
                  <Badge variant={free ? "secondary" : "default"}>{free ? t("free") : t("premium")}</Badge>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-1.5">
                  <Badge variant="outline">{meta.photo ? t("photo") : t("noPhoto")}</Badge>
                  {meta.columns === 2 && <Badge variant="outline">{t("twoCol")}</Badge>}
                </CardContent>
                <CardFooter className="mt-auto">
                  <UseTemplateButton id={id} label={t("use")} />
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </main>
    </>
  );
}
