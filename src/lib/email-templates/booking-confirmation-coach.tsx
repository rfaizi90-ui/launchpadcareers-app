import * as React from "react";
import { Button, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";
import { EmailShell, button, card, text, MUTED } from "./_layout";

interface Props {
  coachName?: string;
  buyerName?: string;
  serviceTitle?: string;
  durationMinutes?: number;
  amount?: string;
}

const BookingConfirmationCoachEmail = ({ coachName, buyerName, serviceTitle, durationMinutes, amount }: Props) => (
  <EmailShell preview="You have a new booking" heading={coachName ? `New booking, ${coachName} 🎉` : "You have a new booking 🎉"}>
    <Text style={text}>{buyerName ?? "A new client"} just booked you. They'll pick a time on your Calendly next.</Text>
    <Section style={card}>
      <Text style={{ ...text, margin: "0 0 4px", fontWeight: 600 }}>{serviceTitle ?? "Coaching session"}</Text>
      <Text style={{ fontSize: 13, color: MUTED, margin: 0 }}>
        {buyerName ?? "Client"}{durationMinutes ? ` · ${durationMinutes} min` : ""}{amount ? ` · ${amount}` : ""}
      </Text>
    </Section>
    <Section style={{ margin: "8px 0 24px" }}>
      <Button href="https://launchpadcareers.app/dashboard/marketplace/coach" style={button}>View your bookings</Button>
    </Section>
  </EmailShell>
);

export const template = {
  component: BookingConfirmationCoachEmail,
  subject: (d: Record<string, any>) => `New booking from ${d.buyerName ?? "a new client"}`,
  displayName: "Booking confirmation (coach)",
  previewData: { coachName: "Alex", buyerName: "Jane Doe", serviceTitle: "Mock interview — Senior PM", durationMinutes: 45, amount: "$120" },
} satisfies TemplateEntry;