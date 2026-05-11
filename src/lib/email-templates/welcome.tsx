import * as React from "react";
import { Button, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";
import { EmailShell, button, text } from "./_layout";

interface Props { name?: string }

const WelcomeEmail = ({ name }: Props) => (
  <EmailShell preview="Welcome to Launchpad" heading={name ? `Welcome, ${name}!` : "Welcome to Launchpad!"}>
    <Text style={text}>
      Thanks for joining. Launchpad helps you find roles that fit, tailor your resume in a click, and send applications that sound like you.
    </Text>
    <Text style={text}>
      Start by completing your profile so we can pull job matches scored to your background.
    </Text>
    <Section style={{ margin: "24px 0" }}>
      <Button href="https://launchpadcareers.app/dashboard/onboarding" style={button}>Finish setting up</Button>
    </Section>
  </EmailShell>
);

export const template = {
  component: WelcomeEmail,
  subject: "Welcome to Launchpad 🚀",
  displayName: "Welcome",
  previewData: { name: "Jane" },
} satisfies TemplateEntry;