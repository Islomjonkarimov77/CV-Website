import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { siteConfig } from "@/config/site";
import { AccountMenu } from "@/features/auth/account-menu";
import { LocaleSwitcher } from "./locale-switcher";

export async function SiteHeader() {
  const t = await getTranslations("Nav");
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="text-lg font-bold tracking-tight">
          {siteConfig.name}
          <span className="text-primary">.</span>
        </Link>
        <nav className="flex items-center gap-1">
          <LocaleSwitcher />
          <AccountMenu loginLabel={t("login")} />
          <Button size="sm" asChild>
            <Link href="/editor">{t("create")}</Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}
