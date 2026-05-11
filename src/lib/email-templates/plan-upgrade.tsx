import * as React from "react";
import { Button, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";
import { EmailShell, button, text } from "./_layout";

interface Props { name?: string }

const PlanUpgradeEmail = ({ name }: Props) => (
  <EmailShell preview="Welcome to Launchpad Premium" heading={name ? `You're in, ${name} ✨` : "You're in ✨"}>
    <Text style={text}>You've upgraded to <strong>Launchpad Premium</strong>. Here's what unlocks:</Text>
    <Text style={text}>
      • Unlimited tailored resumes<br />
      • Career memory bank<br />
      • Daily / weekly job alerts<br />
      • Priority AI
    </Text>
    <Section style={{ margin: "24px 0" }}>
      <Button href="https://launchpadcareers.app/dashboard/jobs" style={button}>Open dashboard</Button>
    </Section>
    <Text style={text}>Cancel any time from Profile → Subscription.</Text>
  </EmailShell>
);

export const template = {
  component: PlanUpgradeEmail,
  subject: "Welcome to Launchpad Premium",
  displayName: "Plan upgrade",
  previewData: { name: "Jane" },
} satisfies TemplateEntry;