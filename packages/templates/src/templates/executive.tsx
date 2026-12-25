import { Page, Text, View } from "@react-pdf/renderer";
import { ChipList, Description, EntryBlock, Photo, tint } from "../parts.js";
import { contactItems, visibleSections } from "../normalize.js";
import type { TemplateProps } from "../types.js";

/** Rahbar: to'q rangli sarlavha bloki, markazda ism. Tajribali mutaxassislar uchun jiddiy ko'rinish. */
export function ExecutiveTemplate({ resume, labels, fontFamily, pageSize }: TemplateProps) {
  const { basics, summary } = resume.content;
  const accent = resume.theme.color;
  const ink = "#1F2937";
  const muted = "#6B7280";
  const sections = visibleSections(resume, labels);
  const entry = {
    wrap: { marginBottom: 10 },
    title: { fontSize: 10.5, fontWeight: 700, color: ink },
    subtitle: { fontSize: 9.5, color: accent, marginTop: 1, fontWeight: 600 },
    date: { fontSize: 9, color: muted },
    body: { fontSize: 9.5, color: ink, lineHeight: 1.5, marginTop: 2 },
    link: { fontSize: 9, color: accent, textDecoration: "none" as const, marginTop: 1 },
  };

  const Title = ({ children }: { children: string }) => (
    <View style={{ alignItems: "center", marginTop: 16, marginBottom: 8 }} wrap={false}>
      <Text style={{ fontSize: 10.5, fontWeight: 700, color: accent, letterSpacing: 2, textTransform: "uppercase" }}>{children}</Text>
      <View style={{ width: 28, height: 2, backgroundColor: accent, marginTop: 4 }} />
    </View>
  );

  return (
    <Page size={pageSize} style={{ fontFamily, fontSize: 9.5, color: ink, paddingBottom: 40 }}>
      <View style={{ backgroundColor: accent, paddingVertical: 28, paddingHorizontal: 40, alignItems: "center" }}>
        {basics.photo ? (
          <View style={{ marginBottom: 10, borderWidth: 3, borderColor: tint(accent, 0.4), borderRadius: 44 }}>
            <Photo src={basics.photo} size={82} round />
          </View>
        ) : null}
        <Text style={{ fontSize: 26, fontWeight: 700, color: "#FFFFFF", letterSpacing: 0.5 }}>{basics.fullName}</Text>
        {basics.headline ? (
          <Text style={{ fontSize: 11, color: tint(accent, 0.75), marginTop: 4, letterSpacing: 2, textTransform: "uppercase" }}>
            {basics.headline}
          </Text>
        ) : null}
      </View>
      <View style={{ backgroundColor: tint(accent, 0.9), paddingVertical: 8, paddingHorizontal: 40 }}>
        <Text style={{ fontSize: 9, color: ink, textAlign: "center" }}>{contactItems(resume).join("   •   ")}</Text>
      </View>

      <View style={{ paddingHorizontal: 48 }}>
        {summary.trim() ? (
          <View>
            <Title>{labels.summary}</Title>
            <Description text={summary} styles={{ ...entry, body: { ...entry.body, textAlign: "center" } }} accent={accent} />
          </View>
        ) : null}
        {sections.map((s) => (
          <View key={s.id}>
            <Title>{s.title}</Title>
            {s.kind === "entries" ? (
              s.entries.map((e) => <EntryBlock key={e.id} entry={e} styles={entry} accent={accent} />)
            ) : (
              <ChipList
                chips={s.chips}
                separator
                textStyle={{ fontSize: 9.5, color: ink, lineHeight: 1.5, textAlign: "center" }}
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
