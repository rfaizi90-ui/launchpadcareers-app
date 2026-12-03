import { authStore } from "@/lib/auth-store";

export interface SendTransactionalEmailParams {
  templateName: string;
  recipientEmail: string;
  idempotencyKey?: string;
  templateData?: Record<string, any>;
}

/**
 * Fire-and-forget transactional email send. Never throws — errors are logged
 * to console but should not block the user's primary action (booking, signup, etc).
 */
export async function sendTransactionalEmail(params: SendTransactionalEmailParams): Promise<void> {
  try {
    // Use the shared auth store rather than getSession(), which takes the auth lock.
    const session = await authStore.ready();
    if (!session?.access_token) return;
    const res = await fetch("/lovable/email/transactional/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        templateName: params.templateName,
        recipientEmail: params.recipientEmail,
        idempotencyKey: params.idempotencyKey,
        templateData: params.templateData,
      }),
    });
    if (!res.ok) {
      console.warn("[email] send failed", params.templateName, res.status, await res.text().catch(() => ""));
    }
  } catch (e) {
    console.warn("[email] send error", params.templateName, e);
  }
}