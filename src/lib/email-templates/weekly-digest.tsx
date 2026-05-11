import * as React from "react";
import { Button, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";
import { EmailShell, button, card, text, MUTED, INK } from "./_layout";

interface Job {
  title: string;
  company: string;
  location?: string;
  url?: string;
  score?: number;
  reason?: string;
}
interface Props {
  name?: string;
  jobs?: Job[];
}

const WeeklyDigestEmail = ({ name, jobs = [] }: Props) => (
  <EmailShell preview={`Your top ${jobs.length || 5} job matches this week`} heading={name ? `${name}, your top matches` : "Your top job matches"}>
    <Text style={text}>Here are the {jobs.length || "top"} roles that scored highest against your profile this week.</Text>
    {jobs.map((j, i) => (
      <Section key={i} style={card}>
        <Text style={{ ...text, margin: "0 0 4px", fontWeight: 600, color: INK }}>
          {j.title}{typeof j.score === "number" ? ` · ${j.score}/100` : ""}
        </Text>
        <Text style={{ fontSize: 13, color: MUTED, margin: "0 0 6px" }}>
          {j.company}{j.location ? ` · ${j.location}` : ""}
        </Text>
        {j.reason && <Text style={{ fontSize: 13, color: INK, margin: "0 0 8px" }}>{j.reason}</Text>}
        {j.url && (
          <a href={j.url} style={{ fontSize: 13, color: "#FF4F2E", fontWeight: 500, textDecoration: "none" }}>
            View role →
          </a>
        )}
      </Section>
    ))}
    <Section style={{ margin: "8px 0 24px" }}>
      <Button href="https://launchpadcareers.app/dashboard/jobs" style={button}>See all matches</Button>
    </Section>
  </EmailShell>
);

export const template = {
  component: WeeklyDigestEmail,
  subject: "Your top job matches this week",
  displayName: "Weekly job digest",
  previewData: {
    name: "Jane",
    jobs: [
      { title: "Senior Product Manager", company: "Acme", location: "Remote", url: "https://example.com", score: 92, reason: "Strong match on B2B SaaS PM background." },
      { title: "PM, Growth", company: "Globex", location: "NYC", url: "https://example.com", score: 88, reason: "Aligns with your growth experience." },
    ],
  },
} satisfies TemplateEntry;