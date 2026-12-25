import { Page, Text, View } from "@react-pdf/renderer";
import { ChipList, Description, Photo, tint } from "../parts.js";
import { contactItems, visibleSections, type Entry } from "../normalize.js";
import type { TemplateProps } from "../types.js";

/** Vaqt chizig'i: chapda sanalar, o'rtada nuqtali chiziq. Karyera yo'li bir qarashda ko'rinadi. */
export function TimelineTemplate({ resume, labels, fontFamily, pageSize }: TemplateProps) {
  const { basics, summary } = resume.content;
  const accent = resume.theme.color;
  const ink = "#0F172A";
  const muted = "#64748B";
  const sections = visibleSections(resume, labels);
  const DATE_W = 78;
  const body = { fontSize: 9.5, color: ink, lineHeight: 1.45, marginTop: 2 };

  const Title = ({ children }: { children: string }) => (
    <Text style={{ fontSize: 11, fontWeight: 700, color: accent, marginTop: 16, marginBottom: 8, marginLeft: DATE_W + 18 }}>{children}</Text>
  );

  const Item = ({ e, last }: { e: Entry; last: boolean }) => {
    const subtitle = [e.subtitle, e.location].filter(Boolean).join(" · ");
    return (
      <View style={{ flexDirection: "row" }} wrap={false}>
        <Text style={{ width: DATE_W, fontSize: 8.5, color: muted, textAlign: "right", paddingTop: 1 }}>{e.date}</Text>
        <View style={{ width: 18, alignItems: "center" }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: accent, marginTop: 3 }} />
          {!last ? <View style={{ flex: 1, width: 1.5, backgroundColor: tint(accent, 0.7), marginTop: 2 }} /> : null}
        </View>
        <View style={{ flex: 1, paddingBottom: 10 }}>
          {e.title ? <Text style={{ fontSize: 10.5, fontWeight: 600 }}>{e.title}</Text> : null}
          {subtitle ? <Text style={{ fontSize: 9.5, color: accent, marginTop: 1 }}>{subtitle}</Text> : null}
          {e.url ? <Text style={{ fontSize: 8.5, color: muted, marginTop: 1 }}>{e.url.replace(/^https?:\/\//, "")}</Text> : null}
          <Description text={e.description} styles={{ body }} accent={accent} />
        </View>
      </View>
    );
  };

  return (
    <Page size={pageSize} style={{ fontFamily, padding: 40, fontSize: 9.5, color: ink }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 4 }}>
        <Photo src={basics.photo} size={64} round />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 24, fontWeight: 700 }}>{basics.fullName}</Text>
          {basics.headline ? <Text style={{ fontSize: 12, color: accent, marginTop: 3 }}>{basics.headline}</Text> : null}
          <Text style={{ fontSize: 9, color: muted, marginTop: 5 }}>{contactItems(resume).join("  ·  ")}</Text>
        </View>
      </View>
      {summary.trim() ? (
        <View style={{ marginTop: 12, padding: 10, backgroundColor: tint(accent, 0.93), borderRadius: 4 }}>
          <Description text={summary} styles={{ body }} accent={accent} />
        </View>
      ) : null}
      {sections.map((s) => (
        <View key={s.id}>
          <Title>{s.title}</Title>
          {s.kind === "entries" ? (
            s.entries.map((e, i) => <Item key={e.id} e={e} last={i === s.entries.length - 1} />)
          ) : (
            <View style={{ marginLeft: DATE_W + 18 }}>
              <ChipList
                chips={s.chips}
                separator
                textStyle={{ fontSize: 9.5, color: ink, lineHeight: 1.5 }}
                detailStyle={{ color: muted }}
                color={accent}
                muted="#E2E8F0"
              />
            </View>
          )}
        </View>
      ))}
    </Page>
  );
}
