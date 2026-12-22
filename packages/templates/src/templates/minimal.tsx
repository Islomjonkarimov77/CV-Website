import { Page, Text, View } from "@react-pdf/renderer";
import { ChipList, Description, EntryBlock } from "../parts.js";
import { contactItems, visibleSections } from "../normalize.js";
import type { TemplateProps } from "../types.js";

/** Minimal: bo'lim nomi chap tor ustunda, mazmun o'ngda. Rasmsiz, ko'p bo'sh joy. */
export function MinimalTemplate({ resume, labels, fontFamily, pageSize }: TemplateProps) {
  const { basics, summary } = resume.content;
  const accent = resume.theme.color;
  const ink = "#18181B";
  const muted = "#71717A";
  const sections = visibleSections(resume, labels);
  const entry = {
    wrap: { marginBottom: 10 },
    title: { fontSize: 10.5, fontWeight: 600, color: ink },
    subtitle: { fontSize: 9.5, color: muted, marginTop: 1 },
    date: { fontSize: 9, color: muted },
    body: { fontSize: 9.5, color: ink, lineHeight: 1.5, marginTop: 2 },
    link: { fontSize: 9, color: accent, textDecoration: "none" as const, marginTop: 1 },
  };
  const LABEL_W = 110;

  const Row = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <View style={{ flexDirection: "row", marginTop: 16 }}>
      <Text style={{ width: LABEL_W, fontSize: 9, fontWeight: 600, color: accent, textTransform: "uppercase", letterSpacing: 0.8, paddingTop: 1 }}>
        {title}
      </Text>
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );

  return (
    <Page size={pageSize} style={{ fontFamily, paddingVertical: 48, paddingHorizontal: 48, fontSize: 9.5, color: ink }}>
      <View style={{ marginLeft: LABEL_W }}>
        <Text style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.5 }}>{basics.fullName}</Text>
        {basics.headline ? <Text style={{ fontSize: 12, color: muted, marginTop: 4 }}>{basics.headline}</Text> : null}
      </View>

      <Row title={labels.contact}>
        {contactItems(resume).map((c) => (
          <Text key={c} style={{ fontSize: 9.5, color: ink, marginBottom: 1 }}>
            {c}
          </Text>
        ))}
      </Row>

      {summary.trim() ? (
        <Row title={labels.summary}>
          <Description text={summary} styles={entry} accent={accent} />
        </Row>
      ) : null}

      {sections.map((s) => (
        <Row key={s.id} title={s.title}>
          {s.kind === "entries" ? (
            s.entries.map((e) => <EntryBlock key={e.id} entry={e} styles={entry} accent={accent} />)
          ) : (
            <ChipList
              chips={s.chips}
              separator
              textStyle={{ fontSize: 9.5, color: ink, lineHeight: 1.5 }}
              detailStyle={{ color: muted }}
              color={accent}
              muted="#E4E4E7"
            />
          )}
        </Row>
      ))}
    </Page>
  );
}
