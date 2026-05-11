import type { ComponentType } from 'react'
import { template as welcome } from './welcome'
import { template as bookingConfirmationBuyer } from './booking-confirmation-buyer'
import { template as bookingConfirmationCoach } from './booking-confirmation-coach'
import { template as reviewRequest } from './review-request'
import { template as weeklyDigest } from './weekly-digest'
import { template as planUpgrade } from './plan-upgrade'
import { template as planDowngrade } from './plan-downgrade'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

/**
 * Template registry — maps template names to their React Email components.
 * Import and register new templates here after creating them in this directory.
 *
 * Example:
 *   import { template as welcomeTemplate } from './welcome'
 *   // then add to TEMPLATES: 'welcome': welcomeTemplate
 */
export const TEMPLATES: Record<string, TemplateEntry> = {
  'welcome': welcome,
  'booking-confirmation-buyer': bookingConfirmationBuyer,
  'booking-confirmation-coach': bookingConfirmationCoach,
  'review-request': reviewRequest,
  'weekly-digest': weeklyDigest,
  'plan-upgrade': planUpgrade,
  'plan-downgrade': planDowngrade,
}
