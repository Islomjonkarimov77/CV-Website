import { Page, Text, View } from "@react-pdf/renderer";
import { ChipList, Description, EntryBlock, Photo, tint } from "../parts.js";
import { contactItems, visibleSections } from "../normalize.js";
import type { TemplateProps } from "../types.js";

/** Zamonaviy: chapda rangli yon panel (rasm, aloqa, ko'nikma, tillar), o'ngda tajriba. */
export function ModernTemplate({ resume, labels, fontFamily, pageSize }: TemplateProps) {
  const { basics, summary } = resume.content;
  const accent = resume.theme.color;
  const ink = "#0F172A";
  const muted = "#475569";
  const all = visibleSections(resume, labels);
  const side = all.filter((s) => s.kind === "chips");
  const main = all.filter((s) => s.kind === "entries");
  const sideText = "#FFFFFF";
  const sideMuted = tint(accent, 0.65);

  const entry = {
    wrap: { marginBottom: 10 },
    title: { fontSize: 10.5, fontWeight: 600, color: ink },
    subtitle: { fontSize: 9.5, color: accent, marginTop: 1 },
    date: { fontSize: 9, color: muted },
    body: { fontSize: 9.5, color: ink, lineHeight: 1.45, marginTop: 2 },
    link: { fontSize: 9, color: accent, textDecoration: "none" as const, marginTop: 1 },
  };

  const SideTitle = ({ children }: { children: string }) => (
    <Text style={{ fontSize: 9.5, fontWeight: 700, color: sideText, textTransform: "uppercase", letterSpacing: 1, marginTop: 18, marginBottom: 6 }}>
      {children}
    </Text>
  );
  const MainTitle = ({ children }: { children: string }) => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 16, marginBottom: 8 }} wrap={false}>
      <View style={{ width: 14, height: 3, backgroundColor: accent }} />
      <Text style={{ fontSize: 11, fontWeight: 700, color: ink, textTransform: "uppercase", letterSpacing: 1 }}>{children}</Text>
    </View>
  );

  return (
    <Page size={pageSize} style={{ fontFamily, flexDirection: "row", fontSize: 9.5, color: ink }}>
      <View
        fixed
        style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: "32%", backgroundColor: accent }}
      />
      <View style={{ width: "32%", paddingHorizontal: 20, paddingVertical: 32 }}>
        {basics.photo ? (
          <View style={{ alignItems: "center", marginBottom: 8 }}>
            <Photo src={basics.photo} size={96} round />
          </View>
        ) : null}
        <SideTitle>{labels.contact}</SideTitle>
        {contactItems(resume).map((c) => (
          <Text key={c} style={{ fontSize: 9, color: sideText, marginBottom: 4 }}>
            {c}
          </Text>
        ))}
        {side.map((s) =>
          s.kind === "chips" ? (
            <View key={s.id}>
              <SideTitle>{s.title}</SideTitle>
              <ChipList
                chips={s.chips}
                textStyle={{ fontSize: 9, color: sideText }}
                detailStyle={{ fontSize: 8.5, color: sideMuted }}
                color={sideText}
                muted={tint(accent, 0.35)}
              />
            </View>
          ) : null,
        )}
      </View>

      <View style={{ flex: 1, paddingHorizontal: 26, paddingVertical: 32 }}>
        <Text style={{ fontSize: 24, fontWeight: 700, color: ink }}>{basics.fullName}</Text>
        {basics.headline ? <Text style={{ fontSize: 12, color: accent, marginTop: 3 }}>{basics.headline}</Text> : null}
        {summary.trim() ? (
          <View>
            <MainTitle>{labels.summary}</MainTitle>
            <Description text={summary} styles={entry} accent={accent} />
          </View>
        ) : null}
        {main.map((s) =>
          s.kind === "entries" ? (
            <View key={s.id}>
              <MainTitle>{s.title}</MainTitle>
              {s.entries.map((e) => (
                <EntryBlock key={e.id} entry={e} styles={entry} accent={accent} />
              ))}
            </View>
          ) : null,
        )}
      </View>
    </Page>
  );
}
