import { Image, Link, Text, View } from "@react-pdf/renderer";
import type { Styles } from "@react-pdf/renderer";

type Style = Styles[string];
import { splitDescription } from "./labels.js";
import type { Chip, Entry } from "./normalize.js";

export interface EntryStyles {
  wrap?: Style;
  head?: Style;
  title?: Style;
  subtitle?: Style;
  date?: Style;
  body?: Style;
  bulletRow?: Style;
  bulletDot?: Style;
  link?: Style;
}

export function Description({ text, styles, accent }: { text: string; styles: EntryStyles; accent: string }) {
  if (!text.trim()) return null;
  const { bullets, paragraphs } = splitDescription(text);
  return (
    <View>
      {paragraphs.map((p, i) => (
        <Text key={`p${i}`} style={styles.body}>
          {p}
        </Text>
      ))}
      {bullets.map((b, i) => (
        <View key={`b${i}`} style={[{ flexDirection: "row", marginTop: 2 }, styles.bulletRow ?? {}]}>
          <Text style={[{ width: 10, color: accent }, styles.bulletDot ?? {}]}>•</Text>
          <Text style={[{ flex: 1 }, styles.body ?? {}]}>{b}</Text>
        </View>
      ))}
    </View>
  );
}

export function EntryBlock({ entry, styles, accent }: { entry: Entry; styles: EntryStyles; accent: string }) {
  const subtitle = [entry.subtitle, entry.location].filter(Boolean).join(" · ");
  return (
    <View style={styles.wrap} wrap={false}>
      <View style={[{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }, styles.head ?? {}]}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          {entry.title ? <Text style={styles.title}>{entry.title}</Text> : null}
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        {entry.date ? <Text style={styles.date}>{entry.date}</Text> : null}
      </View>
      {entry.url ? (
        <Link src={entry.url} style={styles.link}>
          {entry.url.replace(/^https?:\/\//, "")}
        </Link>
      ) : null}
      <Description text={entry.description} styles={styles} accent={accent} />
    </View>
  );
}

export function LevelDots({ level, color, muted }: { level: number; color: string; muted: string }) {
  if (level <= 0) return null;
  return (
    <View style={{ flexDirection: "row", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <View key={n} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: n <= level ? color : muted }} />
      ))}
    </View>
  );
}

export function ChipList({ chips, textStyle, detailStyle, color, muted, separator }: {
  chips: Chip[];
  textStyle: Style;
  detailStyle: Style;
  color: string;
  muted: string;
  /** true bo'lsa bitta qatorda vergul bilan, aks holda ustun bo'lib */
  separator?: boolean;
}) {
  if (separator) {
    return (
      <Text style={textStyle}>
        {chips.map((c, i) => (
          <Text key={c.id}>
            {c.label}
            {c.detail ? <Text style={detailStyle}> ({c.detail})</Text> : null}
            {i < chips.length - 1 ? ", " : ""}
          </Text>
        ))}
      </Text>
    );
  }
  return (
    <View style={{ gap: 4 }}>
      {chips.map((c) => (
        <View key={c.id} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }} wrap={false}>
          <Text style={[{ flex: 1 }, textStyle]}>{c.label}</Text>
          {c.detail ? <Text style={detailStyle}>{c.detail}</Text> : <LevelDots level={c.level} color={color} muted={muted} />}
        </View>
      ))}
    </View>
  );
}

export function Photo({ src, size, round }: { src: string; size: number; round?: boolean }) {
  if (!src) return null;
  return (
    <Image
      src={src}
      style={{ width: size, height: size, borderRadius: round ? size / 2 : 6, objectFit: "cover" }}
    />
  );
}

/** #RRGGBB rangni oq bilan aralashtiradi (0..1), och fon uchun. */
export function tint(hex: string, amount: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}
