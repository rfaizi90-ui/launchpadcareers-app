import * as React from 'react'
import { render } from '@react-email/components'
import { createClient } from '@supabase/supabase-js'
import { createFileRoute } from '@tanstack/react-router'
import { TEMPLATES } from '@/lib/email-templates/registry'

// Configuration baked in at scaffold time
const SITE_NAME = "Launchpad"
// SENDER_DOMAIN is the verified sender subdomain FQDN (e.g., "notify.example.com").
// It MUST match the subdomain delegated to Lovable's nameservers. NEVER use the root domain.
const SENDER_DOMAIN = "notify.launchpadcareers.app"
// FROM_DOMAIN is the domain shown in the From: header (e.g., "example.com").
// Can be the root domain when display_from_root is enabled — this is cosmetic only.
const FROM_DOMAIN = "launchpadcareers.app"

function redactEmail(email: string | null | undefined): string {
  if (!email) return '***'
  const [localPart, domain] = email.split('@')
  if (!localPart || !domain) return '***'
  return `${localPart[0]}***@${domain}`
}

// Generate a cryptographically random 32-byte hex token
function generateToken(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

// SHA-256 hex digest — used to store only the hash of unsubscribe tokens at rest,
// so a database leak cannot be used to unsubscribe users.
async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

// Validate that a value is an https:// URL, optionally on an allowlisted host suffix.
// Returns the normalized URL string, or null if invalid.
function safeHttpsUrl(value: unknown, hostSuffixes?: string[]): string | null {
  if (typeof value !== 'string' || value.length > 2048) return null
  let parsed: URL
  try { parsed = new URL(value) } catch { return null }
  if (parsed.protocol !== 'https:') return null
  if (hostSuffixes && hostSuffixes.length > 0) {
    const host = parsed.hostname.toLowerCase()
    const ok = hostSuffixes.some((s) => host === s || host.endsWith('.' + s))
    if (!ok) return null
  }
  return parsed.toString()
}

// Sanitize known URL-shaped fields per template. Anything that fails validation
// is stripped so a malicious caller cannot smuggle attacker-controlled links
// into emails sent from the platform's trusted sender domain.
function sanitizeTemplateData(templateName: string, data: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = { ...data }
  if ('calendlyUrl' in out) {
    const v = safeHttpsUrl(out.calendlyUrl, ['calendly.com'])
    if (v) out.calendlyUrl = v; else delete out.calendlyUrl
  }
  if (Array.isArray(out.jobs)) {
    out.jobs = (out.jobs as any[]).slice(0, 25).map((j) => {
      if (!j || typeof j !== 'object') return j
      const clean = { ...j }
      if ('url' in clean) {
        const v = safeHttpsUrl(clean.url)
        if (v) clean.url = v; else delete clean.url
      }
      return clean
    })
  }
  return out
}

export const Route = createFileRoute("/lovable/email/transactional/send")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
        const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

        if (!supabaseUrl || !supabaseServiceKey) {
          console.error('Missing required environment variables')
          return Response.json(
            { error: 'Server configuration error' },
            { status: 500 }
          )
        }

        // Verify the caller has a valid Supabase auth token.
        // In TanStack, there is no Supabase gateway — we validate the JWT ourselves.
        const authHeader = request.headers.get('Authorization')
        if (!authHeader?.startsWith('Bearer ')) {
          return Response.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const token = authHeader.slice('Bearer '.length).trim()
        const supabase = createClient(supabaseUrl, supabaseServiceKey)
        const { data: { user }, error: authError } = await supabase.auth.getUser(token)

        if (authError || !user) {
          return Response.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Parse request body
        let templateName: string
        let recipientEmail: string
        let idempotencyKey: string
        let messageId: string
        let templateData: Record<string, any> = {}
        try {
          const body = await request.json()
          templateName = body.templateName || body.template_name
          recipientEmail = body.recipientEmail || body.recipient_email
          messageId = crypto.randomUUID()
          idempotencyKey = body.idempotencyKey || body.idempotency_key || messageId
          if (body.templateData && typeof body.templateData === 'object') {
            templateData = body.templateData
          }
        } catch {
          return Response.json(
            { error: 'Invalid JSON in request body' },
            { status: 400 }
          )
        }

        if (!templateName) {
          return Response.json(
            { error: 'templateName is required' },
            { status: 400 }
          )
        }

        // 1. Look up template from registry (early — needed to resolve recipient)
        const template = TEMPLATES[templateName]

        if (!template) {
          console.error('Template not found in registry', { templateName })
          return Response.json(
            {
              error: `Template '${templateName}' not found. Available: ${Object.keys(TEMPLATES).join(', ')}`,
            },
            { status: 404 }
          )
        }

        // Resolve effective recipient: template-level `to` takes precedence over
        // the caller-provided recipientEmail. This allows notification templates
        // to always send to a fixed address (e.g., site owner from env var).
        let effectiveRecipient = template.to || recipientEmail
        let recipientVerifiedByServer = false

        // Coach booking notifications go to someone other than the caller, so
        // the browser can't know (or be trusted with) the address. Resolve the
        // coach's email here, only for a booking the caller actually made, and
        // build the email content from the database rather than caller input.
        if (templateName === 'booking-confirmation-coach') {
          const bookingId = templateData?.bookingId
          if (typeof bookingId !== 'string' || !/^[0-9a-f-]{36}$/i.test(bookingId)) {
            return Response.json({ error: 'bookingId is required' }, { status: 400 })
          }
          const { data: booking } = await supabase
            .from('bookings')
            .select('id, buyer_id, provider_id, service_id, amount_cents')
            .eq('id', bookingId)
            .maybeSingle()
          if (!booking || booking.buyer_id !== user.id) {
            return Response.json({ error: 'Booking not found' }, { status: 403 })
          }
          const [{ data: provider }, { data: service }] = await Promise.all([
            supabase.from('providers').select('user_id').eq('id', booking.provider_id).maybeSingle(),
            supabase.from('services').select('title, duration_minutes').eq('id', booking.service_id).maybeSingle(),
          ])
          if (!provider?.user_id) {
            return Response.json({ error: 'Coach not found' }, { status: 404 })
          }
          const [{ data: coachAuth }, { data: coachProfile }] = await Promise.all([
            supabase.auth.admin.getUserById(provider.user_id),
            supabase.from('profiles').select('full_name').eq('id', provider.user_id).maybeSingle(),
          ])
          const coachEmail = coachAuth?.user?.email
          if (!coachEmail) {
            return Response.json({ error: 'Coach has no email on file' }, { status: 404 })
          }
          effectiveRecipient = coachEmail
          recipientVerifiedByServer = true
          idempotencyKey = `booking-coach-${booking.id}`
          templateData = {
            coachName: coachProfile?.full_name ?? undefined,
            buyerName: (user.user_metadata?.full_name as string | undefined) || 'A new client',
            serviceTitle: service?.title ?? undefined,
            durationMinutes: service?.duration_minutes ?? undefined,
            amount: `$${Math.round((booking.amount_cents ?? 0) / 100)}`,
          }
        }

        if (!effectiveRecipient) {
          return Response.json(
            {
              error: 'recipientEmail is required (unless the template defines a fixed recipient)',
            },
            { status: 400 }
          )
        }

        // Authorization: templates without a fixed `to` may only be sent to the
        // caller's own email. This prevents an authenticated user from using
        // platform templates to email arbitrary recipients from the trusted
        // sender domain.
        if (!template.to && !recipientVerifiedByServer) {
          const callerEmail = (user.email ?? '').toLowerCase()
          if (!callerEmail || callerEmail !== effectiveRecipient.toLowerCase()) {
            console.warn('[email] recipient mismatch rejected', {
              templateName,
              caller_redacted: redactEmail(user.email),
              recipient_redacted: redactEmail(effectiveRecipient),
            })
            return Response.json(
              { error: 'Recipient must match the authenticated user' },
              { status: 403 }
            )
          }
        }

        // Sanitize URL fields in caller-supplied templateData to prevent
        // link-injection / phishing via anchor hrefs.
        templateData = sanitizeTemplateData(templateName, templateData)

        // 2. Check suppression list (fail-closed: if we can't verify, don't send)
        const { data: suppressed, error: suppressionError } = await supabase
          .from('suppressed_emails')
          .select('id')
          .eq('email', effectiveRecipient.toLowerCase())
          .maybeSingle()

        if (suppressionError) {
          console.error('Suppression check failed — refusing to send', {
            error: suppressionError,
            recipient_redacted: redactEmail(effectiveRecipient),
          })
          return Response.json(
            { error: 'Failed to verify suppression status' },
            { status: 500 }
          )
        }

        if (suppressed) {
          // Log the suppressed attempt
          await supabase.from('email_send_log').insert({
            message_id: messageId,
            template_name: templateName,
            recipient_email: effectiveRecipient,
            status: 'suppressed',
          })

          console.log('Email suppressed', {
            templateName,
            recipient_redacted: redactEmail(effectiveRecipient),
          })
          return Response.json({ success: false, reason: 'email_suppressed' })
        }

        // 3. Get or create unsubscribe token (one token per email address)
        const normalizedEmail = effectiveRecipient.toLowerCase()
        // Mint a fresh raw token for this send, store ONLY its SHA-256 hash.
        // Rotating per send keeps prior URLs valid via hash lookup only until
        // a newer token replaces the row (one row per email address).
        const unsubscribeToken = generateToken()
        const unsubscribeTokenHash = await sha256Hex(unsubscribeToken)

        const { error: tokenError } = await supabase
          .from('email_unsubscribe_tokens')
          .upsert(
            { token_hash: unsubscribeTokenHash, email: normalizedEmail, used_at: null },
            { onConflict: 'email' }
          )

        if (tokenError) {
          console.error('Failed to create unsubscribe token', {
            error: tokenError,
          })
          await supabase.from('email_send_log').insert({
            message_id: messageId,
            template_name: templateName,
            recipient_email: effectiveRecipient,
            status: 'failed',
            error_message: 'Failed to create unsubscribe token',
          })
          return Response.json(
            { error: 'Failed to prepare email' },
            { status: 500 }
          )
        }

        // 4. Render React Email template to HTML and plain text
        const element = React.createElement(template.component, templateData)
        const html = await render(element)
        const plainText = await render(element, { plainText: true })

        // Resolve subject — supports static string or dynamic function
        const resolvedSubject =
          typeof template.subject === 'function'
            ? template.subject(templateData)
            : template.subject

        // 5. Enqueue the pre-rendered email for async processing by the dispatcher.
        // The dispatcher (process-email-queue) handles sending, retries, and rate-limit backoff.

        // Log pending BEFORE enqueue so we have a record even if enqueue crashes
        await supabase.from('email_send_log').insert({
          message_id: messageId,
          template_name: templateName,
          recipient_email: effectiveRecipient,
          status: 'pending',
        })

        const { error: enqueueError } = await supabase.rpc('enqueue_email', {
          queue_name: 'transactional_emails',
          payload: {
            message_id: messageId,
            to: effectiveRecipient,
            from: `${SITE_NAME} <noreply@${FROM_DOMAIN}>`,
            sender_domain: SENDER_DOMAIN,
            subject: resolvedSubject,
            html,
            text: plainText,
            purpose: 'transactional',
            label: templateName,
            idempotency_key: idempotencyKey,
            unsubscribe_token: unsubscribeToken,
            queued_at: new Date().toISOString(),
          },
        })

        if (enqueueError) {
          console.error('Failed to enqueue email', {
            error: enqueueError,
            templateName,
            recipient_redacted: redactEmail(effectiveRecipient),
          })

          await supabase.from('email_send_log').insert({
            message_id: messageId,
            template_name: templateName,
            recipient_email: effectiveRecipient,
            status: 'failed',
            error_message: 'Failed to enqueue email',
          })

          return Response.json(
            { error: 'Failed to enqueue email' },
            { status: 500 }
          )
        }

        console.log('Transactional email enqueued', {
          templateName,
          recipient_redacted: redactEmail(effectiveRecipient),
        })

        return Response.json({ success: true, queued: true })
      },
    },
  },
})
