import { Page, Text, View } from "@react-pdf/renderer";
import { ChipList, Description, EntryBlock, Photo, tint } from "../parts.js";
import { contactItems, visibleSections } from "../normalize.js";
import type { TemplateProps } from "../types.js";

/** Ixcham: o'ngda och rangli tor ustun, mayda shrift. Ko'p tajribani bir sahifaga sig'diradi. */
export function CompactTemplate({ resume, labels, fontFamily, pageSize }: TemplateProps) {
  const { basics, summary } = resume.content;
  const accent = resume.theme.color;
  const ink = "#111827";
  const muted = "#6B7280";
  const all = visibleSections(resume, labels);
  const main = all.filter((s) => s.kind === "entries");
  const side = all.filter((s) => s.kind === "chips");
  const entry = {
    wrap: { marginBottom: 7 },
    title: { fontSize: 9.5, fontWeight: 700, color: ink },
    subtitle: { fontSize: 8.5, color: accent, marginTop: 1 },
    date: { fontSize: 8, color: muted },
    body: { fontSize: 8.5, color: ink, lineHeight: 1.4, marginTop: 1.5 },
    link: { fontSize: 8, color: accent, textDecoration: "none" as const, marginTop: 1 },
  };

  const Title = ({ children }: { children: string }) => (
    <Text style={{ fontSize: 9, fontWeight: 700, color: accent, textTransform: "uppercase", letterSpacing: 1, marginTop: 12, marginBottom: 5 }}>
      {children}
    </Text>
  );

  return (
    <Page size={pageSize} style={{ fontFamily, flexDirection: "row", fontSize: 8.5, color: ink }}>
      <View fixed style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: "30%", backgroundColor: tint(accent, 0.92) }} />
      <View style={{ flex: 1, paddingVertical: 30, paddingLeft: 30, paddingRight: 20 }}>
        <Text style={{ fontSize: 20, fontWeight: 700 }}>{basics.fullName}</Text>
        {basics.headline ? <Text style={{ fontSize: 10.5, color: accent, marginTop: 2 }}>{basics.headline}</Text> : null}
        {summary.trim() ? (
          <View>
            <Title>{labels.summary}</Title>
            <Description text={summary} styles={entry} accent={accent} />
          </View>
        ) : null}
        {main.map((s) =>
          s.kind === "entries" ? (
            <View key={s.id}>
              <Title>{s.title}</Title>
              {s.entries.map((e) => (
                <EntryBlock key={e.id} entry={e} styles={entry} accent={accent} />
              ))}
            </View>
          ) : null,
        )}
      </View>
      <View style={{ width: "30%", paddingVertical: 30, paddingHorizontal: 16 }}>
        {basics.photo ? (
          <View style={{ marginBottom: 6 }}>
            <Photo src={basics.photo} size={70} />
          </View>
        ) : null}
        <Title>{labels.contact}</Title>
        {contactItems(resume).map((c) => (
          <Text key={c} style={{ fontSize: 8.5, marginBottom: 3 }}>
            {c}
          </Text>
        ))}
        {side.map((s) =>
          s.kind === "chips" ? (
            <View key={s.id}>
              <Title>{s.title}</Title>
              <ChipList
                chips={s.chips}
                textStyle={{ fontSize: 8.5, color: ink }}
                detailStyle={{ fontSize: 8, color: muted }}
                color={accent}
                muted={tint(accent, 0.7)}
              />
            </View>
          ) : null,
        )}
      </View>
    </Page>
  );
}
