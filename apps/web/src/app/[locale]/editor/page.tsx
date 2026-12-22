import type { Metadata } from "next";
import { use } from "react";
import { setRequestLocale } from "next-intl/server";
import { EditorShell } from "@/features/editor/editor-shell";
import type { AppLocale } from "@/i18n/routing";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function EditorPage({ params }: PageProps<"/[locale]/editor">) {
  const { locale } = use(params);
  setRequestLocale(locale as AppLocale);
  return <EditorShell locale={locale as AppLocale} />;
}
