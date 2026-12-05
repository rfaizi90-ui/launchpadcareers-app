# Analytics and ad tracking setup

Everything in code is in place. Tracking stays switched off until the three
values below are filled in. Each step takes about 5 minutes.

| What | Where it goes | Secret? |
| --- | --- | --- |
| PostHog project API key (`phc_...`) | `src/lib/analytics/config.ts` → `posthogKey` | No, it is public |
| Meta Pixel (dataset) ID | `src/lib/analytics/config.ts` → `metaPixelId` | No, it is public |
| Meta Conversions API access token | Lovable → Cloud → Secrets → `META_CAPI_TOKEN` | **Yes, never put it in code** |

## 1. PostHog (funnel analytics)

1. Sign up at https://posthog.com (free up to 1 million events a month). Pick **US Cloud**.
2. Create a project called "Launchpad". Skip the install wizard.
3. Go to **Project settings → General** and copy the **Project API key** (starts with `phc_`).
4. Paste it into `posthogKey` in `src/lib/analytics/config.ts` (or send it to Claude to do it).
5. In PostHog, go to **Product analytics → New insight → Funnel** and add these steps, in order:
   `signup` → `resume_created` → `resume_pdf_downloaded` → `trial_started` → `subscription_paid`.
   Save it as "Launchpad funnel". Break it down by `first_utm_content` to compare ad creatives.
6. North-star: make a **Trends** insight for `resume_pdf_downloaded`, weekly, unique users.

## 2. Meta Pixel

1. Go to https://business.facebook.com/events_manager2 (create a Business portfolio if asked).
2. **Connect data sources → Web → Meta Pixel**, name it "Launchpad", enter `launchpadcareers.app`.
3. Choose **Set up manually** and skip the code steps; the code is already in the app.
4. Copy the **dataset ID** (a long number) from the data source's Settings tab.
5. Paste it into `metaPixelId` in `src/lib/analytics/config.ts`.
6. In **Settings → Domains** in Business settings, verify `launchpadcareers.app` (Meta gives a DNS TXT record).

## 3. Meta Conversions API token

1. In Events Manager, open the Launchpad dataset → **Settings → Conversions API → Generate access token**.
2. Copy the token. It is shown once.
3. In Lovable, open the project → **Cloud → Secrets**, add `META_CAPI_TOKEN` with the token as its value.
4. Optional, while testing: in Events Manager open **Test events**, copy the test code (like `TEST12345`)
   and add it as a second secret, `META_TEST_EVENT_CODE`. Delete that secret when you are done testing,
   or real events will be marked as test events.

## 4. Check it works

1. Open `https://launchpadcareers.app/start?utm_source=meta&utm_campaign=test1&utm_content=hook_a` in a private window.
2. Sign up with a new email, build a resume and download the PDF.
3. PostHog → **Activity**: you should see `signup`, `resume_created` and `resume_pdf_downloaded`,
   with `first_utm_source = meta`.
4. Meta Events Manager → **Test events** (or Overview after ~20 minutes): `CompleteRegistration` and
   `ResumeDownload`, each received from **Browser and Server**, marked as deduplicated.
5. In Ads Manager, create a **custom conversion** from the `ResumeDownload` event so it can be a column
   in reports.

## What is tracked

| Event (PostHog) | Fired when | Sent from | Also sent to Meta as |
| --- | --- | --- | --- |
| `signup` | A new account signs in for the first time (email or Google) | Browser | `CompleteRegistration` (Pixel and Conversions API) |
| `resume_created` | A base or tailored resume is first saved | Browser | Not sent |
| `resume_pdf_downloaded` | Any "Download PDF" in the dashboard succeeds | Browser | `ResumeDownload` (Pixel and Conversions API) |
| `trial_started` | Stripe creates a subscription in `trialing` | Server (Stripe webhook) | Not sent |
| `subscription_paid` | A trial converts to `active`, or a subscription starts `active` | Server (Stripe webhook) | Not sent |

The Pixel and the server send the same `event_id`, so Meta counts each conversion once.
Every event carries `first_utm_*` and `last_utm_*` properties from the visitor's first and most recent ad click.

## UTM naming guide for ad links

Always send ads to `https://launchpadcareers.app/start` with these tags:

| Tag | Use | Examples |
| --- | --- | --- |
| `utm_source` | The platform | `meta`, `reddit`, `tiktok`, `google`, `newsletter` |
| `utm_medium` | The type of traffic | `paid_social`, `paid_search`, `organic_social`, `partner` |
| `utm_campaign` | The test or campaign, lower case, no spaces | `test1_jan26`, `retarget_feb26` |
| `utm_content` | The creative, so each ad's results can be told apart | `hook_a_screen_demo`, `hook_b_talking_head`, `hook_c_meme`, `hook_d_price` |

Example for creative A in the first Meta test:

```
https://launchpadcareers.app/start?utm_source=meta&utm_medium=paid_social&utm_campaign=test1_jan26&utm_content=hook_a_screen_demo
```

In Meta Ads Manager you can set this once per ad under **Tracking → URL parameters**, using Meta's
dynamic values so it fills in by itself:

```
utm_source=meta&utm_medium=paid_social&utm_campaign={{campaign.name}}&utm_content={{ad.name}}
```

Then name each ad after its creative (for example `hook_a_screen_demo`). Rules: lower case, underscores,
no spaces, and never reuse a `utm_content` value for a different creative.

## Landing page screenshots

`/start` shows drawn previews of each step. To use real screenshots, save three images
(1200x900 works well) to `public/brand/start/step-1.png`, `step-2.png` and `step-3.png`,
then set `image` for each step at the top of `src/routes/start.tsx`.
