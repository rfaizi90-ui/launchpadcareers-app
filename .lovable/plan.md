Now that the site is published with the `google-site-verification` meta tag live in the head, finish the two remaining Search Console steps.

## Steps

1. **Confirm the meta tag is live** — fetch `https://launchpadcareers.app/` and check that the `<meta name="google-site-verification" content="XLOPhvytNt5gFR8-4uFKDa5m2VGjO0aVeAZNaVdpjSw" />` tag is present in the server-rendered HTML. If not, stop and tell you the publish hasn't propagated yet.

2. **Verify ownership with Google** — call the Site Verification API through the Lovable connector gateway:
   - `POST /siteVerification/v1/webResource?verificationMethod=META` with `{"site":{"identifier":"https://launchpadcareers.app/","type":"SITE"}}`
   - A 200 means Google fetched the page and saw the tag.

3. **Add the property to Search Console** so it shows up in your property list:
   - `PUT /webmasters/v3/sites/https%3A%2F%2Flaunchpadcareers.app%2F`

4. **Submit the sitemap** so Google starts crawling all listed routes:
   - `PUT /webmasters/v3/sites/https%3A%2F%2Flaunchpadcareers.app%2F/sitemaps/https%3A%2F%2Flaunchpadcareers.app%2Fsitemap.xml`

5. **Mark the SEO finding `gsc:gsc` fixed** via `update_findings`.

## If verification fails

Most common cause is that Google fetched the live HTML and didn't find the meta tag — usually because the publish hasn't fully propagated, or a CDN cache is still serving the previous version. The plan in that case is to wait ~1 minute and retry step 2; if it still fails, re-check the live HTML and report back.

## Out of scope

No code changes. No new routes, no sitemap edits — the existing `src/routes/sitemap[.]xml.ts` already lists `/`, `/pricing`, `/resume-builder`, `/login`, `/signup`.
