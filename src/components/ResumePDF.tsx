import {
  Document, Page, Text, View, StyleSheet, Image, Font, pdf,
} from "@react-pdf/renderer";
import type { ResumeData, TemplateId } from "@/lib/resume-types";

// Helpers ---------------------------------------------------------------

const c = {
  ink: "#1f2937",
  muted: "#4b5563",
  light: "#e9edf2",
  navy: "#2c3e50",
  navyDeep: "#1E3A4B",
  border: "#d1d5db",
  white: "#ffffff",
};

function joinMeta(parts: (string | undefined)[], sep = " | ") {
  return parts.filter(Boolean).join(sep);
}

// 1. Classic Sidebar ----------------------------------------------------

const classic = StyleSheet.create({
  page: { fontFamily: "Helvetica", fontSize: 10, color: c.ink, position: "relative" },
  sidebarBg: { position: "absolute", top: 0, bottom: 0, left: 0, width: "32%", backgroundColor: c.navyDeep },
  sidebarHeader: { position: "absolute", top: 0, left: 0, width: "32%", height: 130, backgroundColor: c.navy },
  photo: { position: "absolute", top: 24, left: "16%", marginLeft: -45, width: 90, height: 90, borderRadius: 45, borderWidth: 3, borderColor: c.white },
  body: { flexDirection: "row" },
  sidebar: { width: "32%", paddingHorizontal: 18, paddingTop: 145, paddingBottom: 24, color: c.white },
  sideH: { fontSize: 10, fontFamily: "Helvetica-Bold", letterSpacing: 1.2, marginBottom: 4, paddingBottom: 2, borderBottomWidth: 1, borderBottomColor: c.white, color: c.white },
  sideText: { color: c.white, marginBottom: 3, fontSize: 9 },
  main: { width: "68%", paddingLeft: 18, paddingRight: 28, paddingBottom: 24 },
  nameBanner: { backgroundColor: c.navy, color: c.white, paddingVertical: 18, paddingHorizontal: 18, marginLeft: -18, marginRight: -28, marginBottom: 14 },
  name: { fontSize: 22, fontFamily: "Helvetica-Bold", color: c.white },
  title: { fontSize: 9, color: c.white, letterSpacing: 2, marginTop: 4 },
  section: { marginTop: 10 },
  sectionH: { fontSize: 11, fontFamily: "Helvetica-Bold", color: c.navy, letterSpacing: 1.2, paddingBottom: 2, borderBottomWidth: 1, borderBottomColor: c.navy, marginBottom: 6 },
  bullet: { flexDirection: "row", marginBottom: 2 },
  bulletDot: { width: 8 },
  expHead: { flexDirection: "row", justifyContent: "space-between" },
  bold: { fontFamily: "Helvetica-Bold" },
  italic: { fontFamily: "Helvetica-Oblique", marginBottom: 3 },
});

function ClassicSidebarPdf({ data }: { data: ResumeData }) {
  return (
    <Page size="LETTER" style={classic.page}>
      {/* Fixed sidebar background — repeats on every page */}
      <View fixed style={classic.sidebarBg} />
      <View fixed style={classic.sidebarHeader} />
      {data.photo ? <Image src={data.photo} style={classic.photo} fixed /> : null}

      <View style={classic.body}>
        <View style={classic.sidebar}>
          <Text style={classic.sideH}>CONTACT</Text>
          {data.phone ? <Text style={classic.sideText}>{data.phone}</Text> : null}
          {data.email ? <Text style={classic.sideText}>{data.email}</Text> : null}
          {data.location ? <Text style={classic.sideText}>{data.location}</Text> : null}
          {data.website ? <Text style={classic.sideText}>{data.website}</Text> : null}

          {data.skills.length > 0 && (
            <>
              <Text style={[classic.sideH, { marginTop: 14 }]}>SKILLS</Text>
              {data.skills.map((s, i) => (
                <View key={i} style={classic.bullet}>
                  <Text style={[classic.sideText, classic.bulletDot]}>•</Text>
                  <Text style={[classic.sideText, { flex: 1 }]}>{s}</Text>
                </View>
              ))}
            </>
          )}

          {data.languages && data.languages.length > 0 && (
            <>
              <Text style={[classic.sideH, { marginTop: 14 }]}>LANGUAGES</Text>
              {data.languages.map((s, i) => (
                <View key={i} style={classic.bullet}>
                  <Text style={[classic.sideText, classic.bulletDot]}>•</Text>
                  <Text style={[classic.sideText, { flex: 1 }]}>{s}</Text>
                </View>
              ))}
            </>
          )}
        </View>

        <View style={classic.main}>
          <View style={classic.nameBanner}>
            <Text style={classic.name}>{(data.name || "YOUR NAME").toUpperCase()}</Text>
            {data.title ? <Text style={classic.title}>{data.title.toUpperCase()}</Text> : null}
          </View>

          {data.profile ? (
            <View style={classic.section} wrap={false}>
              <Text style={classic.sectionH}>PROFILE</Text>
              <Text>{data.profile}</Text>
            </View>
          ) : null}

          {data.experience.length > 0 && (
            <View style={classic.section}>
              <Text style={classic.sectionH}>WORK EXPERIENCE</Text>
              {data.experience.map((e, i) => (
                <View key={i} style={{ marginBottom: 8 }} wrap={false}>
                  <View style={classic.expHead}>
                    <Text style={classic.bold}>{e.company}</Text>
                    <Text>{e.start} - {e.end}</Text>
                  </View>
                  <Text style={classic.italic}>{e.role}</Text>
                  {e.bullets.map((b, j) => (
                    <View key={j} style={classic.bullet}>
                      <Text style={classic.bulletDot}>•</Text>
                      <Text style={{ flex: 1 }}>{b}</Text>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          )}

          {data.education.length > 0 && (
            <View style={classic.section}>
              <Text style={classic.sectionH}>EDUCATION</Text>
              {data.education.map((e, i) => (
                <View key={i} style={{ marginBottom: 6 }} wrap={false}>
                  <View style={classic.expHead}>
                    <Text style={classic.bold}>{e.degree}</Text>
                    <Text>{e.start} - {e.end}</Text>
                  </View>
                  <Text>{e.school}</Text>
                  {e.details ? <Text style={{ fontSize: 9, color: c.muted }}>{e.details}</Text> : null}
                </View>
              ))}
            </View>
          )}
        </View>
      </View>
    </Page>
  );
}

// 2. Minimal Centered ---------------------------------------------------

const minimal = StyleSheet.create({
  page: { fontFamily: "Times-Roman", fontSize: 10.5, color: "#222", paddingHorizontal: 56, paddingVertical: 56 },
  name: { fontSize: 26, fontFamily: "Times-Bold", textAlign: "center", letterSpacing: 1 },
  title: { fontSize: 13, textAlign: "center", marginTop: 4 },
  meta: { textAlign: "center", fontSize: 9.5, marginTop: 8, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: c.border },
  sectionH: { fontSize: 13, fontFamily: "Times-Bold", marginTop: 14, marginBottom: 4, letterSpacing: 1 },
  sectionRule: { borderBottomWidth: 1, borderBottomColor: c.border, marginTop: 8 },
  expMeta: { fontSize: 9.5, color: "#666" },
  bold: { fontFamily: "Times-Bold" },
  bullet: { flexDirection: "row", marginBottom: 2 },
  bulletDot: { width: 8 },
});

function MinimalCenteredPdf({ data }: { data: ResumeData }) {
  return (
    <Page size="LETTER" style={minimal.page}>
      <Text style={minimal.name}>{(data.name || "YOUR NAME").toUpperCase()}</Text>
      {data.title ? <Text style={minimal.title}>{data.title}</Text> : null}
      <Text style={minimal.meta}>{joinMeta([data.phone, data.email, data.location], "    ")}</Text>

      {data.profile ? (
        <View>
          <Text style={minimal.sectionH}>ABOUT ME</Text>
          <Text>{data.profile}</Text>
          <View style={minimal.sectionRule} />
        </View>
      ) : null}

      {data.experience.length > 0 && (
        <View>
          <Text style={minimal.sectionH}>WORK EXPERIENCE</Text>
          {data.experience.map((e, i) => (
            <View key={i} style={{ marginBottom: 8 }} wrap={false}>
              <Text style={minimal.expMeta}>{e.company} | {e.start} - {e.end}</Text>
              <Text style={minimal.bold}>{e.role}</Text>
              {e.bullets.map((b, j) => (
                <View key={j} style={minimal.bullet}>
                  <Text style={minimal.bulletDot}>•</Text>
                  <Text style={{ flex: 1 }}>{b}</Text>
                </View>
              ))}
            </View>
          ))}
          <View style={minimal.sectionRule} />
        </View>
      )}

      {data.education.length > 0 && (
        <View>
          <Text style={minimal.sectionH}>EDUCATION</Text>
          {data.education.map((e, i) => (
            <View key={i} style={{ marginBottom: 4 }} wrap={false}>
              <Text style={minimal.expMeta}>{e.school} | {e.start}-{e.end}</Text>
              <Text style={minimal.bold}>{e.degree}</Text>
              {e.details ? <Text>{e.details}</Text> : null}
            </View>
          ))}
          <View style={minimal.sectionRule} />
        </View>
      )}

      {data.skills.length > 0 && (
        <View>
          <Text style={minimal.sectionH}>SKILLS</Text>
          <Text>{data.skills.join(" • ")}</Text>
        </View>
      )}
    </Page>
  );
}

// 3. Modern Timeline ----------------------------------------------------

const timeline = StyleSheet.create({
  page: { fontFamily: "Helvetica", fontSize: 10, color: c.ink, paddingHorizontal: 50, paddingVertical: 48 },
  header: { flexDirection: "row", marginBottom: 18, alignItems: "center" },
  photo: { width: 80, height: 80, borderRadius: 40, marginRight: 16 },
  name: { fontSize: 22, fontFamily: "Helvetica-Bold" },
  subtitle: { fontSize: 9, color: c.muted, letterSpacing: 1.5, marginTop: 2 },
  metaGrid: { flexDirection: "row", flexWrap: "wrap", marginTop: 6 },
  metaItem: { fontSize: 9, marginRight: 14, color: c.muted },
  sectionH: { textAlign: "center", fontSize: 12, fontFamily: "Helvetica-Bold", letterSpacing: 1.5, marginTop: 12, marginBottom: 8 },
  row: { flexDirection: "row", marginBottom: 8 },
  rowLeft: { width: 110, textAlign: "right", paddingRight: 12, fontSize: 9 },
  rowMain: { flex: 1, paddingLeft: 12, borderLeftWidth: 1, borderLeftColor: c.border },
  bold: { fontFamily: "Helvetica-Bold" },
  bullet: { flexDirection: "row", marginBottom: 2 },
  bulletDot: { width: 8 },
});

function ModernTimelinePdf({ data }: { data: ResumeData }) {
  return (
    <Page size="LETTER" style={timeline.page}>
      <View style={timeline.header}>
        {data.photo ? <Image src={data.photo} style={timeline.photo} /> : null}
        <View style={{ flex: 1 }}>
          <Text style={timeline.name}>{data.name || "Your Name"}</Text>
          {data.title ? <Text style={timeline.subtitle}>{data.title.toUpperCase()}</Text> : null}
          <View style={timeline.metaGrid}>
            {data.phone ? <Text style={timeline.metaItem}>{data.phone}</Text> : null}
            {data.email ? <Text style={timeline.metaItem}>{data.email}</Text> : null}
            {data.location ? <Text style={timeline.metaItem}>{data.location}</Text> : null}
            {data.website ? <Text style={timeline.metaItem}>{data.website}</Text> : null}
          </View>
        </View>
      </View>

      {data.experience.length > 0 && (
        <View>
          <Text style={timeline.sectionH}>WORK EXPERIENCE</Text>
          {data.experience.map((e, i) => (
            <View key={i} style={timeline.row} wrap={false}>
              <View style={timeline.rowLeft}>
                <Text style={timeline.bold}>{e.company}</Text>
                <Text style={{ color: c.muted }}>{e.start} - {e.end}</Text>
              </View>
              <View style={timeline.rowMain}>
                <Text style={timeline.bold}>{e.role}</Text>
                {e.bullets.map((b, j) => (
                  <View key={j} style={timeline.bullet}>
                    <Text style={timeline.bulletDot}>•</Text>
                    <Text style={{ flex: 1 }}>{b}</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>
      )}

      {data.education.length > 0 && (
        <View>
          <Text style={timeline.sectionH}>EDUCATION</Text>
          {data.education.map((e, i) => (
            <View key={i} style={timeline.row} wrap={false}>
              <View style={timeline.rowLeft}>
                <Text style={timeline.bold}>{e.school}</Text>
                <Text style={{ color: c.muted }}>{e.start}-{e.end}</Text>
              </View>
              <View style={timeline.rowMain}>
                <Text style={timeline.bold}>{e.degree}</Text>
                {e.details ? <Text>{e.details}</Text> : null}
              </View>
            </View>
          ))}
        </View>
      )}

      {data.skills.length > 0 && (
        <View>
          <Text style={timeline.sectionH}>SKILLS</Text>
          <Text style={{ textAlign: "center" }}>{data.skills.join("  •  ")}</Text>
        </View>
      )}
    </Page>
  );
}

// 4. Two Column Left ----------------------------------------------------

const twoCol = StyleSheet.create({
  page: { fontFamily: "Helvetica", fontSize: 10, color: c.ink, position: "relative" },
  sidebarBg: { position: "absolute", top: 110, bottom: 0, left: 0, width: "32%", backgroundColor: "#f3f4f6" },
  header: { paddingHorizontal: 40, paddingTop: 32, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: c.border },
  name: { fontSize: 28, fontFamily: "Helvetica-Bold" },
  title: { fontSize: 14, color: c.muted, marginTop: 2 },
  meta: { fontSize: 9.5, color: c.muted, marginTop: 6 },
  body: { flexDirection: "row" },
  sidebar: { width: "32%", paddingHorizontal: 22, paddingTop: 18, paddingBottom: 24 },
  main: { width: "68%", paddingHorizontal: 26, paddingTop: 18, paddingBottom: 24 },
  blockH: { fontSize: 10.5, fontFamily: "Helvetica-Bold", letterSpacing: 1.5, marginBottom: 4 },
  expHead: { flexDirection: "row", justifyContent: "space-between" },
  bold: { fontFamily: "Helvetica-Bold" },
  bullet: { flexDirection: "row", marginBottom: 2 },
  bulletDot: { width: 8 },
});

function TwoColumnLeftPdf({ data }: { data: ResumeData }) {
  return (
    <Page size="LETTER" style={twoCol.page}>
      <View fixed style={twoCol.sidebarBg} />
      <View style={twoCol.header}>
        <Text style={twoCol.name}>{data.name || "Your Name"}</Text>
        {data.title ? <Text style={twoCol.title}>{data.title}</Text> : null}
        <Text style={twoCol.meta}>{joinMeta([data.location, data.email, data.website])}</Text>
      </View>
      <View style={twoCol.body}>
        <View style={twoCol.sidebar}>
          {data.education.length > 0 && (
            <View style={{ marginBottom: 14 }}>
              <Text style={twoCol.blockH}>EDUCATION</Text>
              {data.education.map((e, i) => (
                <View key={i} style={{ marginBottom: 6 }}>
                  <Text style={twoCol.bold}>{e.school}</Text>
                  <Text style={{ fontSize: 9, color: c.muted }}>{e.start} - {e.end}</Text>
                  <Text>{e.degree}</Text>
                </View>
              ))}
            </View>
          )}
          {data.skills.length > 0 && (
            <View style={{ marginBottom: 14 }}>
              <Text style={twoCol.blockH}>SKILLS</Text>
              {data.skills.map((s, i) => (
                <View key={i} style={twoCol.bullet}>
                  <Text style={twoCol.bulletDot}>•</Text>
                  <Text style={{ flex: 1 }}>{s}</Text>
                </View>
              ))}
            </View>
          )}
          {data.languages && data.languages.length > 0 && (
            <View>
              <Text style={twoCol.blockH}>LANGUAGES</Text>
              {data.languages.map((s, i) => (
                <View key={i} style={twoCol.bullet}>
                  <Text style={twoCol.bulletDot}>•</Text>
                  <Text style={{ flex: 1 }}>{s}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
        <View style={twoCol.main}>
          {data.profile ? (
            <View style={{ marginBottom: 12 }}>
              <Text style={twoCol.blockH}>SUMMARY</Text>
              <Text>{data.profile}</Text>
            </View>
          ) : null}
          {data.experience.length > 0 && (
            <View>
              <Text style={twoCol.blockH}>EXPERIENCE</Text>
              {data.experience.map((e, i) => (
                <View key={i} style={{ marginBottom: 8 }} wrap={false}>
                  <View style={twoCol.expHead}>
                    <Text style={twoCol.bold}>{e.role.toUpperCase()}</Text>
                    <Text style={{ fontSize: 9 }}>{e.start} - {e.end}</Text>
                  </View>
                  <Text style={twoCol.bold}>{e.company}</Text>
                  {e.bullets.map((b, j) => (
                    <View key={j} style={twoCol.bullet}>
                      <Text style={twoCol.bulletDot}>•</Text>
                      <Text style={{ flex: 1 }}>{b}</Text>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          )}
        </View>
      </View>
    </Page>
  );
}

// 5. Banner Sections ----------------------------------------------------

const banner = StyleSheet.create({
  page: { fontFamily: "Helvetica", fontSize: 10, color: c.ink, paddingHorizontal: 50, paddingVertical: 44 },
  name: { fontSize: 26, fontFamily: "Helvetica-Bold", textAlign: "center", letterSpacing: 1 },
  title: { fontSize: 11, fontFamily: "Helvetica-Bold", textAlign: "center", marginTop: 2 },
  meta: { fontSize: 9.5, color: c.muted, textAlign: "center", marginTop: 6, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: c.border },
  bannerH: { backgroundColor: "#e5e7eb", paddingVertical: 4, paddingHorizontal: 10, fontSize: 11, fontFamily: "Helvetica-Bold", letterSpacing: 1.2, marginTop: 14, marginBottom: 6 },
  expHead: { flexDirection: "row", justifyContent: "space-between" },
  bold: { fontFamily: "Helvetica-Bold" },
  bullet: { flexDirection: "row", marginBottom: 2 },
  bulletDot: { width: 8 },
});

function BannerSectionsPdf({ data }: { data: ResumeData }) {
  return (
    <Page size="LETTER" style={banner.page}>
      <Text style={banner.name}>{(data.name || "YOUR NAME").toUpperCase()}</Text>
      {data.title ? <Text style={banner.title}>{data.title}</Text> : null}
      <Text style={banner.meta}>{joinMeta([data.email, data.phone, data.location])}</Text>

      {data.profile ? (
        <View>
          <Text style={banner.bannerH}>SUMMARY</Text>
          <Text>{data.profile}</Text>
        </View>
      ) : null}

      {data.experience.length > 0 && (
        <View>
          <Text style={banner.bannerH}>WORK EXPERIENCE</Text>
          {data.experience.map((e, i) => (
            <View key={i} style={{ marginBottom: 8 }} wrap={false}>
              <View style={banner.expHead}>
                <Text style={banner.bold}>{e.role}, {e.company}</Text>
                <Text>{e.start} – {e.end}</Text>
              </View>
              {e.bullets.map((b, j) => (
                <View key={j} style={banner.bullet}>
                  <Text style={banner.bulletDot}>•</Text>
                  <Text style={{ flex: 1 }}>{b}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      )}

      {data.education.length > 0 && (
        <View>
          <Text style={banner.bannerH}>EDUCATION</Text>
          {data.education.map((e, i) => (
            <View key={i} style={{ marginBottom: 4 }} wrap={false}>
              <View style={banner.expHead}>
                <Text style={banner.bold}>{e.degree}</Text>
                <Text>{e.start} - {e.end}</Text>
              </View>
              <Text>{e.school}</Text>
              {e.details ? <Text>{e.details}</Text> : null}
            </View>
          ))}
        </View>
      )}

      {data.skills.length > 0 && (
        <View>
          <Text style={banner.bannerH}>KEY SKILLS</Text>
          <Text>{data.skills.join("  •  ")}</Text>
        </View>
      )}
    </Page>
  );
}

// 6. Elegant Header -----------------------------------------------------

const elegant = StyleSheet.create({
  page: { fontFamily: "Helvetica", fontSize: 10, color: c.ink },
  header: { backgroundColor: c.navy, color: c.white, paddingHorizontal: 40, paddingVertical: 26, flexDirection: "row", alignItems: "center" },
  photo: { width: 80, height: 80, borderRadius: 40, marginRight: 18, borderWidth: 2, borderColor: c.white },
  name: { fontSize: 24, fontFamily: "Helvetica-Bold", color: c.white, letterSpacing: 2 },
  title: { fontSize: 10, color: c.white, letterSpacing: 3, marginTop: 4 },
  profileBand: { backgroundColor: c.navy, color: c.white, paddingHorizontal: 40, paddingBottom: 18 },
  bandH: { fontSize: 10.5, fontFamily: "Helvetica-Bold", color: c.white, letterSpacing: 1.5, marginBottom: 4 },
  body: { flexDirection: "row", paddingTop: 16 },
  sidebar: { width: "32%", paddingHorizontal: 24, borderRightWidth: 1, borderRightColor: c.border, paddingBottom: 20 },
  main: { width: "68%", paddingHorizontal: 26, paddingBottom: 20 },
  blockH: { fontSize: 10.5, fontFamily: "Helvetica-Bold", letterSpacing: 1.5, marginBottom: 4, marginTop: 10 },
  bold: { fontFamily: "Helvetica-Bold" },
  italic: { fontFamily: "Helvetica-Oblique", fontSize: 9.5, color: c.muted },
  bullet: { flexDirection: "row", marginBottom: 2 },
  bulletDot: { width: 8 },
});

function ElegantHeaderPdf({ data }: { data: ResumeData }) {
  return (
    <Page size="LETTER" style={elegant.page}>
      <View style={elegant.header}>
        {data.photo ? <Image src={data.photo} style={elegant.photo} /> : null}
        <View style={{ flex: 1, alignItems: "center" }}>
          <Text style={elegant.name}>{(data.name || "YOUR NAME").toUpperCase()}</Text>
          {data.title ? <Text style={elegant.title}>{data.title}</Text> : null}
        </View>
      </View>
      {(data.phone || data.email || data.location || data.profile) && (
        <View style={elegant.profileBand}>
          {(data.phone || data.email || data.location) && (
            <View style={{ flexDirection: "row", marginBottom: 8 }}>
              <View style={{ width: "40%" }}>
                <Text style={elegant.bandH}>CONTACT</Text>
                {data.phone ? <Text style={{ color: c.white, fontSize: 9.5 }}>{data.phone}</Text> : null}
                {data.email ? <Text style={{ color: c.white, fontSize: 9.5 }}>{data.email}</Text> : null}
                {data.location ? <Text style={{ color: c.white, fontSize: 9.5 }}>{data.location}</Text> : null}
              </View>
              {data.profile ? (
                <View style={{ flex: 1 }}>
                  <Text style={elegant.bandH}>PROFILE</Text>
                  <Text style={{ color: c.white, fontSize: 9.5 }}>{data.profile}</Text>
                </View>
              ) : null}
            </View>
          )}
        </View>
      )}
      <View style={elegant.body}>
        <View style={elegant.sidebar}>
          {data.education.length > 0 && (
            <View>
              <Text style={elegant.blockH}>EDUCATION</Text>
              {data.education.map((e, i) => (
                <View key={i} style={{ marginBottom: 6 }}>
                  <Text style={elegant.bold}>{e.school}</Text>
                  <Text style={elegant.italic}>{e.degree}</Text>
                  <Text style={{ fontSize: 9, color: c.muted }}>{e.start} - {e.end}</Text>
                </View>
              ))}
            </View>
          )}
          {data.skills.length > 0 && (
            <View>
              <Text style={elegant.blockH}>SKILLS</Text>
              {data.skills.map((s, i) => (
                <View key={i} style={elegant.bullet}>
                  <Text style={elegant.bulletDot}>•</Text>
                  <Text style={{ flex: 1 }}>{s}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
        <View style={elegant.main}>
          <Text style={elegant.blockH}>WORK EXPERIENCE</Text>
          {data.experience.map((e, i) => (
            <View key={i} style={{ marginBottom: 8 }} wrap={false}>
              <Text style={elegant.bold}>{e.company} | {e.role}</Text>
              <Text style={elegant.italic}>{e.start} – {e.end}</Text>
              {e.bullets.map((b, j) => (
                <View key={j} style={elegant.bullet}>
                  <Text style={elegant.bulletDot}>•</Text>
                  <Text style={{ flex: 1 }}>{b}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      </View>
    </Page>
  );
}

// Dispatcher + download -------------------------------------------------

export function ResumePDF({ template, data }: { template: TemplateId; data: ResumeData }) {
  return (
    <Document>
      {(() => {
        switch (template) {
          case "minimal-centered": return <MinimalCenteredPdf data={data} />;
          case "modern-timeline": return <ModernTimelinePdf data={data} />;
          case "two-column-left": return <TwoColumnLeftPdf data={data} />;
          case "banner-sections": return <BannerSectionsPdf data={data} />;
          case "elegant-header": return <ElegantHeaderPdf data={data} />;
          default: return <ClassicSidebarPdf data={data} />;
        }
      })()}
    </Document>
  );
}

export async function downloadResumePdf(data: ResumeData, template: TemplateId, filename: string) {
  const blob = await pdf(<ResumePDF template={template} data={data} />).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Avoid unused warnings in case Font registration is added later
void Font;