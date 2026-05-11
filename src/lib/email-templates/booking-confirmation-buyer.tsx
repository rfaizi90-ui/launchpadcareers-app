import * as React from "react";
import { Button, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";
import { EmailShell, button, card, text, MUTED } from "./_layout";

interface Props {
  buyerName?: string;
  serviceTitle?: string;
  coachName?: string;
  durationMinutes?: number;
  calendlyUrl?: string;
}

const BookingConfirmationBuyerEmail = ({ buyerName, serviceTitle, coachName, durationMinutes, calendlyUrl }: Props) => (
  <EmailShell preview="Your coaching session is confirmed" heading={buyerName ? `You're booked, ${buyerName}!` : "You're booked!"}>
    <Text style={text}>Your coaching session is confirmed. Pick a time on the coach's calendar to lock it in.</Text>
    <Section style={card}>
      <Text style={{ ...text, margin: "0 0 4px", fontWeight: 600 }}>{serviceTitle ?? "Coaching session"}</Text>
      <Text style={{ fontSize: 13, color: MUTED, margin: 0 }}>
        with {coachName ?? "your coach"}{durationMinutes ? ` · ${durationMinutes} min` : ""}
      </Text>
    </Section>
    {calendlyUrl ? (
      <Section style={{ margin: "8px 0 24px" }}>
        <Button href={calendlyUrl} style={button}>Pick a time on Calendly</Button>
      </Section>
    ) : (
      <Text style={text}>Your coach will share their scheduling link shortly.</Text>
    )}
    <Text style={text}>You can find this booking anytime under <strong>My Sessions</strong>.</Text>
  </EmailShell>
);

export const template = {
  component: BookingConfirmationBuyerEmail,
  subject: (d: Record<string, any>) => `Your session with ${d.coachName ?? "your coach"} is confirmed`,
  displayName: "Booking confirmation (buyer)",
  previewData: { buyerName: "Jane", serviceTitle: "Mock interview — Senior PM", coachName: "Alex Rivera", durationMinutes: 45, calendlyUrl: "https://calendly.com/alex/45min" },
} satisfies TemplateEntry;