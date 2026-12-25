import { Page, Text, View } from "@react-pdf/renderer";
import { ChipList, Description, EntryBlock } from "../parts.js";
import { contactItems, visibleSections } from "../normalize.js";
import type { TemplateProps } from "../types.js";

/**
 * Talaba: tajribasi kam bo'lganlar uchun. Ta'lim va loyihalar birinchi turadi,
 * ko'nikma va tillar ikki ustunda ixcham. Rasmsiz, ATS uchun xavfsiz.
 */
export function StudentTemplate({ resume, labels, fontFamily, pageSize }: TemplateProps) {
  const { basics, summary } = resume.content;
  const accent = resume.theme.color;
  const ink = "#111827";
  const muted = "#6B7280";
  const typeOf = new Map(resume.content.sections.map((s) => [s.id, s.type]));
  const rank = (id: string) => {
    const t = typeOf.get(id);
    return t === "education" ? 0 : t === "projects" ? 1 : t === "experience" ? 2 : 3;
  };
  const all = visibleSections(resume, labels);
  const entries = all.filter((s) => s.kind === "entries").sort((a, b) => rank(a.id) - rank(b.id));
  const chips = all.filter((s) => s.kind === "chips");
  const entry = {
    wrap: { marginBottom: 9 },
    title: { fontSize: 10.5, fontWeight: 600, color: ink },
    subtitle: { fontSize: 9.5, color: muted, marginTop: 1 },
    date: { fontSize: 9, color: accent, fontWeight: 600 },
    body: { fontSize: 9.5, color: ink, lineHeight: 1.45, marginTop: 2 },
    link: { fontSize: 9, color: accent, textDecoration: "none" as const, marginTop: 1 },
  };

  const Title = ({ children }: { children: string }) => (
    <View style={{ flexDirection: "row", alignItems: "center", marginTop: 14, marginBottom: 7 }} wrap={false}>
      <Text style={{ fontSize: 11, fontWeight: 700, color: ink }}>{children}</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: "#E5E7EB", marginLeft: 8 }} />
    </View>
  );

  return (
    <Page size={pageSize} style={{ fontFamily, padding: 40, fontSize: 9.5, color: ink }}>
      <View style={{ borderLeftWidth: 4, borderLeftColor: accent, paddingLeft: 12 }}>
        <Text style={{ fontSize: 24, fontWeight: 700 }}>{basics.fullName}</Text>
        {basics.headline ? <Text style={{ fontSize: 12, color: accent, marginTop: 3 }}>{basics.headline}</Text> : null}
        <Text style={{ fontSize: 9, color: muted, marginTop: 6 }}>{contactItems(resume).join("  |  ")}</Text>
      </View>

      {summary.trim() ? (
        <View>
          <Title>{labels.summary}</Title>
          <Description text={summary} styles={entry} accent={accent} />
        </View>
      ) : null}

      {entries.map((s) =>
        s.kind === "entries" ? (
          <View key={s.id}>
            <Title>{s.title}</Title>
            {s.entries.map((e) => (
              <EntryBlock key={e.id} entry={e} styles={entry} accent={accent} />
            ))}
          </View>
        ) : null,
      )}

      {chips.length > 0 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 24 }}>
          {chips.map((s) =>
            s.kind === "chips" ? (
              <View key={s.id} style={{ width: chips.length > 1 ? "46%" : "100%" }}>
                <Title>{s.title}</Title>
                <ChipList
                  chips={s.chips}
                  textStyle={{ fontSize: 9.5, color: ink }}
                  detailStyle={{ fontSize: 9, color: muted }}
                  color={accent}
                  muted="#E5E7EB"
                />
              </View>
            ) : null,
          )}
        </View>
      ) : null}
    </Page>
  );
}
