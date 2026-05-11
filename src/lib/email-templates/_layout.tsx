import * as React from "react";
import { Body, Container, Head, Heading, Hr, Html, Preview, Section, Text } from "@react-email/components";

export const SITE_NAME = "Launchpad";
export const PRIMARY = "#FF4F2E";
export const INK = "#1B3A4B";
export const MUTED = "#6B7280";

export function EmailShell({
  preview,
  heading,
  children,
}: {
  preview: string;
  heading: string;
  children: React.ReactNode;
}) {
  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={brandRow}>
            <Text style={brand}>🚀 {SITE_NAME}</Text>
          </Section>
          <Heading style={h1}>{heading}</Heading>
          {children}
          <Hr style={hr} />
          <Text style={footer}>
            {SITE_NAME} — Your career launchpad.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

const main: React.CSSProperties = { backgroundColor: "#ffffff", fontFamily: "Inter, Arial, sans-serif", padding: "32px 0" };
const container: React.CSSProperties = { maxWidth: 560, margin: "0 auto", padding: "32px", border: "1px solid #EEE6D2", borderRadius: 16, backgroundColor: "#FFFCF5" };
const brandRow: React.CSSProperties = { marginBottom: 24 };
const brand: React.CSSProperties = { fontSize: 18, fontWeight: 700, color: INK, margin: 0, letterSpacing: "-0.01em" };
const h1: React.CSSProperties = { fontSize: 24, fontWeight: 600, color: INK, margin: "0 0 16px", lineHeight: 1.25 };
const hr: React.CSSProperties = { borderColor: "#EEE6D2", margin: "32px 0 16px" };
const footer: React.CSSProperties = { fontSize: 12, color: MUTED, margin: 0 };

export const text: React.CSSProperties = { fontSize: 15, color: INK, lineHeight: 1.6, margin: "0 0 16px" };
export const button: React.CSSProperties = {
  display: "inline-block",
  backgroundColor: PRIMARY,
  color: "#FFF5DC",
  padding: "12px 22px",
  borderRadius: 10,
  fontWeight: 600,
  fontSize: 14,
  textDecoration: "none",
};
export const card: React.CSSProperties = {
  border: "1px solid #EEE6D2",
  borderRadius: 12,
  padding: 16,
  backgroundColor: "#ffffff",
  margin: "0 0 20px",
};