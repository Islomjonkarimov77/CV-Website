import { Page, Text, View } from "@react-pdf/renderer";
import { ChipList, Description, EntryBlock, Photo, tint } from "../parts.js";
import { contactItems, visibleSections } from "../normalize.js";
import type { TemplateProps } from "../types.js";

/** Kreativ: rangli sarlavha bloki, dumaloq rasm, bo'lim nomlari rangli yorliqda. */
export function CreativeTemplate({ resume, labels, fontFamily, pageSize }: TemplateProps) {
  const { basics, summary } = resume.content;
  const accent = resume.theme.color;
  const ink = "#1F2937";
  const muted = "#6B7280";
  const sections = visibleSections(resume, labels);
  const entry = {
    wrap: { marginBottom: 10, paddingLeft: 10, borderLeftWidth: 2, borderLeftColor: tint(accent, 0.7) },
    title: { fontSize: 10.5, fontWeight: 600, color: ink },
    subtitle: { fontSize: 9.5, color: accent, marginTop: 1 },
    date: { fontSize: 9, color: muted },
    body: { fontSize: 9.5, color: ink, lineHeight: 1.45, marginTop: 2 },
    link: { fontSize: 9, color: accent, textDecoration: "none" as const, marginTop: 1 },
  };

  const Tag = ({ children }: { children: string }) => (
    <View style={{ flexDirection: "row", marginTop: 16, marginBottom: 8 }} wrap={false}>
      <Text
        style={{
          fontSize: 9.5,
          fontWeight: 700,
          color: "#FFFFFF",
          backgroundColor: accent,
          paddingHorizontal: 8,
          paddingVertical: 3,
          borderRadius: 4,
          textTransform: "uppercase",
          letterSpacing: 0.8,
        }}
      >
        {children}
      </Text>
    </View>
  );

  return (
    <Page size={pageSize} style={{ fontFamily, fontSize: 9.5, color: ink, paddingBottom: 36 }}>
      <View style={{ backgroundColor: tint(accent, 0.88), paddingHorizontal: 40, paddingVertical: 28, flexDirection: "row", alignItems: "center", gap: 18 }}>
        <Photo src={basics.photo} size={84} round />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 26, fontWeight: 700, color: accent }}>{basics.fullName}</Text>
          {basics.headline ? <Text style={{ fontSize: 12, color: ink, marginTop: 3 }}>{basics.headline}</Text> : null}
          <Text style={{ fontSize: 9, color: muted, marginTop: 6 }}>{contactItems(resume).join("  ·  ")}</Text>
        </View>
      </View>
      <View style={{ paddingHorizontal: 40 }}>
        {summary.trim() ? (
          <View>
            <Tag>{labels.summary}</Tag>
            <Description text={summary} styles={entry} accent={accent} />
          </View>
        ) : null}
        {sections.map((s) => (
          <View key={s.id}>
            <Tag>{s.title}</Tag>
            {s.kind === "entries" ? (
              s.entries.map((e) => <EntryBlock key={e.id} entry={e} styles={entry} accent={accent} />)
            ) : (
              <ChipList
                chips={s.chips}
                separator
                textStyle={{ fontSize: 9.5, color: ink, lineHeight: 1.5 }}
                detailStyle={{ color: muted }}
                color={accent}
                muted="#E5E7EB"
              />
            )}
          </View>
        ))}
      </View>
    </Page>
  );
}
