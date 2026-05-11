import * as React from "react";
import { Button, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";
import { EmailShell, button, text } from "./_layout";

interface Props { name?: string }

const PlanDowngradeEmail = ({ name }: Props) => (
  <EmailShell preview="Your Launchpad plan was downgraded" heading={name ? `${name}, you've been moved to Free` : "You've been moved to Free"}>
    <Text style={text}>
      Your Launchpad subscription has been downgraded to the Free plan. Your saved data — resumes, milestones, and applications — stays put.
    </Text>
    <Text style={text}>
      You'll keep Premium features until the end of your current billing period. After that, daily job alerts, unlimited tailored resumes, and the career memory bank become read-only.
    </Text>
    <Section style={{ margin: "24px 0" }}>
      <Button href="https://launchpadcareers.app/dashboard/settings" style={button}>Manage plan</Button>
    </Section>
    <Text style={text}>Changed your mind? You can re-upgrade any time.</Text>
  </EmailShell>
);

export const template = {
  component: PlanDowngradeEmail,
  subject: "Your Launchpad plan was downgraded",
  displayName: "Plan downgrade",
  previewData: { name: "Jane" },
} satisfies TemplateEntry;