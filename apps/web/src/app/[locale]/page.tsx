import { use } from "react";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { ArrowRight, Download, LayoutTemplate, PencilLine } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SiteHeader } from "@/components/layout/site-header";
import { Link } from "@/i18n/navigation";
import { siteConfig } from "@/config/site";

export default function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = use(params);
  setRequestLocale(locale as "uz" | "ru" | "en");
  const t = useTranslations();

  const steps = [
    { icon: LayoutTemplate, key: "s1" },
    { icon: PencilLine, key: "s2" },
    { icon: Download, key: "s3" },
  ] as const;

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 py-20 text-center sm:py-28">
          <Badge variant="secondary">{t("Hero.badge")}</Badge>
          <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-6xl">{t("Hero.title")}</h1>
          <p className="max-w-xl text-lg text-pretty text-muted-foreground">{t("Hero.subtitle")}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button size="lg" asChild>
              <Link href="/editor">
                {t("Hero.cta")}
                <ArrowRight />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/templates">{t("Hero.secondary")}</Link>
            </Button>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-24">
          <h2 className="mb-8 text-center text-2xl font-semibold">{t("Steps.title")}</h2>
          <ol className="grid gap-4 sm:grid-cols-3">
            {steps.map(({ icon: Icon, key }, i) => (
              <li key={key}>
                <Card className="h-full">
                  <CardContent className="flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                        {i + 1}
                      </span>
                      <Icon className="size-5 text-muted-foreground" aria-hidden />
                    </div>
                    <h3 className="font-semibold">{t(`Steps.${key}.title`)}</h3>
                    <p className="text-sm text-muted-foreground">{t(`Steps.${key}.text`)}</p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} {siteConfig.name}. {t("Footer.rights")}
      </footer>
    </>
  );
}
