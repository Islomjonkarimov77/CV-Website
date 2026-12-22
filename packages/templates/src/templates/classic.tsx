import { Page, Text, View } from "@react-pdf/renderer";
import { ChipList, Description, EntryBlock, Photo } from "../parts.js";
import { contactItems, visibleSections } from "../normalize.js";
import type { TemplateProps } from "../types.js";

/** Klassik: bir ustun, ATS uchun eng xavfsiz. Rasm bo'lsa o'ng yuqorida. */
export function ClassicTemplate({ resume, labels, fontFamily, pageSize }: TemplateProps) {
  const { basics, summary } = resume.content;
  const accent = resume.theme.color;
  const ink = "#111827";
  const muted = "#4B5563";
  const sections = visibleSections(resume, labels);
  const entry = {
    wrap: { marginBottom: 9 },
    title: { fontSize: 10.5, fontWeight: 600, color: ink },
    subtitle: { fontSize: 9.5, color: muted, marginTop: 1 },
    date: { fontSize: 9, color: muted },
    body: { fontSize: 9.5, color: ink, lineHeight: 1.45, marginTop: 2 },
    link: { fontSize: 9, color: accent, textDecoration: "none" as const, marginTop: 1 },
  };

  const SectionTitle = ({ children }: { children: string }) => (
    <View style={{ marginTop: 14, marginBottom: 7, borderBottomWidth: 1, borderBottomColor: accent, paddingBottom: 3 }} wrap={false}>
      <Text style={{ fontSize: 10.5, fontWeight: 700, color: accent, letterSpacing: 1, textTransform: "uppercase" }}>
        {children}
      </Text>
    </View>
  );

  return (
    <Page size={pageSize} style={{ fontFamily, padding: 40, fontSize: 9.5, color: ink }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 24, fontWeight: 700, color: ink }}>{basics.fullName}</Text>
          {basics.headline ? <Text style={{ fontSize: 12, color: accent, marginTop: 3 }}>{basics.headline}</Text> : null}
          <Text style={{ fontSize: 9, color: muted, marginTop: 6 }}>{contactItems(resume).join("  ·  ")}</Text>
        </View>
        <Photo src={basics.photo} size={72} />
      </View>

      {summary.trim() ? (
        <View>
          <SectionTitle>{labels.summary}</SectionTitle>
          <Description text={summary} styles={entry} accent={accent} />
        </View>
      ) : null}

      {sections.map((s) => (
        <View key={s.id}>
          <SectionTitle>{s.title}</SectionTitle>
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
    </Page>
  );
}
