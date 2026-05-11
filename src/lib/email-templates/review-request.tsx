import * as React from "react";
import { Button, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";
import { EmailShell, button, text } from "./_layout";

interface Props {
  buyerName?: string;
  coachName?: string;
  serviceTitle?: string;
}

const ReviewRequestEmail = ({ buyerName, coachName, serviceTitle }: Props) => (
  <EmailShell preview="How was your coaching session?" heading={buyerName ? `${buyerName}, how did it go?` : "How was your session?"}>
    <Text style={text}>
      We hope your session{serviceTitle ? ` (${serviceTitle})` : ""} with {coachName ?? "your coach"} was helpful.
      Sharing a quick review helps other job seekers find great coaches — and helps your coach grow.
    </Text>
    <Section style={{ margin: "24px 0" }}>
      <Button href="https://launchpadcareers.app/dashboard/marketplace/sessions" style={button}>Leave a review</Button>
    </Section>
    <Text style={text}>Takes less than a minute.</Text>
  </EmailShell>
);

export const template = {
  component: ReviewRequestEmail,
  subject: (d: Record<string, any>) => `How was your session with ${d.coachName ?? "your coach"}?`,
  displayName: "Review request",
  previewData: { buyerName: "Jane", coachName: "Alex Rivera", serviceTitle: "Mock interview" },
} satisfies TemplateEntry;