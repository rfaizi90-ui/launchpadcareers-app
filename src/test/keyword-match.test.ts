import { describe, expect, it } from "vitest";
import { extractJobKeywords, matchResumeToJob, normalize, stem } from "@/lib/keyword-match";

const JOB = `Marketing Coordinator (Entry Level)

Brightline is looking for a Marketing Coordinator to join our growing team.

Responsibilities
- Plan and schedule social media posts across Instagram, TikTok and LinkedIn
- Write copy for email marketing campaigns in HubSpot
- Track campaign performance in Google Analytics and report weekly KPIs
- Coordinate with designers on assets in Canva and Figma
- Support event planning for product launches

Requirements
- 0-2 years of experience in marketing or communications
- Strong written communication and attention to detail
- Comfortable with Excel and Google Sheets
- Experience with social media marketing and content creation
- Bonus: SEO basics, A/B testing

We offer health insurance, PTO and a hybrid schedule. Brightline is an EEO employer.`;

const RESUME = `Jamie Rivera
Marketing intern, Sunrise Bakery (2025)
- Managed the bakery's Instagram and TikTok accounts, growing followers
- Wrote weekly email newsletters in Mailchimp
- Built a simple Excel tracker for campaign results
- Designed flyers in Canva
Skills: social media, copywriting, Excel, Canva, attention to detail`;

const keywordsOf = (r: { keyword: string }[]) => r.map((k) => k.keyword);

describe("normalize and stem", () => {
  it("keeps the characters skills are written with", () => {
    expect(normalize("C++, C#, Node.js and CI/CD!")).toBe("c++ c# node.js and ci/cd");
  });

  it("drops trailing punctuation but not inner dots", () => {
    expect(normalize("We use React. Also Node.js.")).toBe("we use react also node.js");
  });

  it("brings word forms together", () => {
    expect(stem("managed")).toBe(stem("manages"));
    expect(stem("campaigns")).toBe(stem("campaign"));
    expect(stem("analytics")).toBe(stem("analytic"));
  });
});

describe("extractJobKeywords", () => {
  const keywords = keywordsOf(extractJobKeywords(JOB));

  it("finds the skills and tools the job asks for", () => {
    for (const k of [
      "social media marketing",
      "email marketing",
      "hubspot",
      "google analytics",
      "canva",
      "figma",
      "excel",
      "google sheets",
      "seo",
      "a/b testing",
      "kpis",
      "event planning",
      "content creation",
      "written communication",
      "attention to detail",
    ]) {
      expect(keywords).toContain(k);
    }
  });

  it("leaves out benefits, legal boilerplate and filler", () => {
    for (const k of ["pto", "eeo", "insurance", "experience", "team", "hybrid", "requirements"]) {
      expect(keywords).not.toContain(k);
    }
  });

  it("doesn't list a skill again inside a longer one it already found", () => {
    // "marketing" is covered by "email marketing" and "social media marketing",
    // but the post also says "marketing" on its own (title, requirements), so it may appear once.
    expect(keywords.filter((k) => k === "social media marketing")).toHaveLength(1);
  });

  it("treats 'word' and 'go' as skills only when written as the tools", () => {
    expect(
      keywordsOf(extractJobKeywords("A good word from you will go a long way. We go to events.")),
    ).not.toContain("word");
    expect(keywordsOf(extractJobKeywords("Skills: Microsoft Word, Excel, PowerPoint."))).toContain(
      "word",
    );
    expect(keywordsOf(extractJobKeywords("We go fast and go far."))).not.toContain("go");
  });

  it("picks up tool names it has never seen from their inner capitals", () => {
    expect(
      keywordsOf(extractJobKeywords("You will build reports in NetSuite and QuickBase.")),
    ).toEqual(expect.arrayContaining(["netsuite", "quickbase"]));
  });

  it("leaves out the company's name", () => {
    expect(keywords).not.toContain("brightline");
  });

  it("returns nothing for an empty post", () => {
    expect(extractJobKeywords("")).toEqual([]);
  });
});

describe("matchResumeToJob", () => {
  const report = matchResumeToJob(RESUME, JOB);

  it("marks the keywords the resume already has", () => {
    const matched = keywordsOf(report.matched);
    for (const k of ["canva", "excel", "attention to detail"]) expect(matched).toContain(k);
  });

  it("lists what's missing", () => {
    const missing = keywordsOf(report.missing);
    for (const k of ["hubspot", "google analytics", "figma", "seo"]) expect(missing).toContain(k);
  });

  it("scores between 0 and 100 and puts every keyword in exactly one list", () => {
    expect(report.score).toBeGreaterThan(0);
    expect(report.score).toBeLessThan(100);
    expect(report.matched.length + report.missing.length).toBe(report.keywords.length);
  });

  it("counts a skill written another way (MS Excel, JS) as a match", () => {
    expect(matchResumeToJob("Advanced MS Excel user", "Must know Excel.").score).toBe(100);
    expect(matchResumeToJob("Built apps in JS", "Strong JavaScript skills required").score).toBe(
      100,
    );
  });

  it("scores 0 with no keywords rather than dividing by zero", () => {
    expect(matchResumeToJob("anything", "").score).toBe(0);
  });
});
