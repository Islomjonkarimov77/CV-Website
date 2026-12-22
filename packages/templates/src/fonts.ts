import { Font } from "@react-pdf/renderer";
import type { Theme } from "@cv/schema";

/** PDF shriftlari (to'liq kirill va o'zbek lotin harflari bilan). */
export const FONT_FAMILIES: Record<Theme["font"], string> = {
  inter: "Inter",
  roboto: "Roboto",
  merriweather: "Merriweather",
};

const FILES: Record<Theme["font"], Array<{ file: string; fontWeight: number; fontStyle?: "italic" }>> = {
  inter: [
    { file: "Inter_400Regular.ttf", fontWeight: 400 },
    { file: "Inter_400Regular_Italic.ttf", fontWeight: 400, fontStyle: "italic" },
    { file: "Inter_600SemiBold.ttf", fontWeight: 600 },
    { file: "Inter_700Bold.ttf", fontWeight: 700 },
  ],
  roboto: [
    { file: "Roboto_400Regular.ttf", fontWeight: 400 },
    { file: "Roboto_400Regular_Italic.ttf", fontWeight: 400, fontStyle: "italic" },
    { file: "Roboto_600SemiBold.ttf", fontWeight: 600 },
    { file: "Roboto_700Bold.ttf", fontWeight: 700 },
  ],
  merriweather: [
    { file: "Merriweather_400Regular.ttf", fontWeight: 400 },
    // Kursiv va 600 fayllari yo'q: hajmni kamaytirish uchun eng yaqinlari ishlatiladi
    { file: "Merriweather_400Regular.ttf", fontWeight: 400, fontStyle: "italic" },
    { file: "Merriweather_700Bold.ttf", fontWeight: 600 },
    { file: "Merriweather_700Bold.ttf", fontWeight: 700 },
  ],
};

export const FONT_FILE_NAMES = [...new Set(Object.values(FILES).flatMap((f) => f.map((x) => x.file)))];

let registered = false;

/**
 * Shriftlarni ro'yxatdan o'tkazadi. `resolve` fayl nomini manzilga aylantiradi:
 * brauzerda URL (`/fonts/Inter_400Regular.ttf`), serverda fayl yo'li.
 */
export function registerFonts(resolve: (file: string) => string): void {
  if (registered) return;
  for (const [key, files] of Object.entries(FILES) as Array<[Theme["font"], (typeof FILES)["inter"]]>) {
    Font.register({
      family: FONT_FAMILIES[key],
      fonts: files.map(({ file, fontWeight, fontStyle }) => ({ src: resolve(file), fontWeight, fontStyle })),
    });
  }
  // Inglizcha bo'g'in ko'chirish o'zbek/rus so'zlarini noto'g'ri bo'ladi: o'chiramiz
  Font.registerHyphenationCallback((word) => [word]);
  registered = true;
}
