/**
 * Resume keyword checker: finds the keywords a job post asks for and checks which
 * ones a resume already uses. Pure and synchronous, so it runs in the browser with
 * no AI call, no account and no rate limit. Used by /tools/resume-keyword-checker.
 */

export type KeywordKind = "skill" | "term";

export type KeywordResult = {
  /** The keyword as shown to the visitor. */
  keyword: string;
  /** "skill" = a known skill, tool or acronym; "term" = a word the job post repeats. */
  kind: KeywordKind;
  /** How many times the job post mentions it. */
  jobCount: number;
  found: boolean;
};

export type MatchReport = {
  /** Share of the job's keywords found in the resume, 0 to 100. */
  score: number;
  keywords: KeywordResult[];
  matched: KeywordResult[];
  missing: KeywordResult[];
};

/** Most keywords we report; past this the list stops being useful. */
export const MAX_KEYWORDS = 30;

/**
 * Skills and tools that job posts for early-career roles ask for, across fields.
 * Lowercase; multi-word phrases match as phrases.
 */
const SKILLS: string[] = [
  // Office and general
  "microsoft office",
  "excel",
  "word",
  "powerpoint",
  "outlook",
  "google workspace",
  "google sheets",
  "google docs",
  "data entry",
  "scheduling",
  "customer service",
  "customer support",
  "communication",
  "written communication",
  "verbal communication",
  "public speaking",
  "presentation",
  "time management",
  "problem solving",
  "critical thinking",
  "attention to detail",
  "teamwork",
  "collaboration",
  "leadership",
  "organization",
  "multitasking",
  "project management",
  "project coordination",
  "stakeholder management",
  "relationship building",
  "negotiation",
  "conflict resolution",
  "training",
  "mentoring",
  "research",
  "bilingual",
  "spanish",
  "reporting",
  "documentation",
  "budgeting",
  "forecasting",
  "process improvement",
  "inventory management",
  "vendor management",
  "event planning",
  "administrative support",
  "cash handling",
  "point of sale",
  "front desk",
  "office management",
  // Sales and marketing
  "sales",
  "b2b",
  "b2c",
  "lead generation",
  "cold calling",
  "prospecting",
  "account management",
  "business development",
  "crm",
  "salesforce",
  "hubspot",
  "marketing",
  "digital marketing",
  "content marketing",
  "email marketing",
  "social media",
  "social media marketing",
  "seo",
  "sem",
  "ppc",
  "google analytics",
  "google ads",
  "meta ads",
  "facebook ads",
  "copywriting",
  "content creation",
  "brand management",
  "market research",
  "campaign management",
  "mailchimp",
  "canva",
  "adobe creative suite",
  "photoshop",
  "illustrator",
  "indesign",
  "figma",
  "video editing",
  "premiere pro",
  "public relations",
  "community management",
  "influencer marketing",
  "a/b testing",
  // Data and analysis
  "data analysis",
  "data visualization",
  "sql",
  "python",
  "r",
  "tableau",
  "power bi",
  "looker",
  "statistics",
  "financial analysis",
  "financial modeling",
  "accounting",
  "bookkeeping",
  "quickbooks",
  "accounts payable",
  "accounts receivable",
  "reconciliation",
  "gaap",
  "auditing",
  "payroll",
  "kpis",
  "dashboards",
  "pivot tables",
  "vlookup",
  "machine learning",
  "data cleaning",
  "etl",
  "business intelligence",
  // Software and IT
  "javascript",
  "typescript",
  "react",
  "node.js",
  "html",
  "css",
  "java",
  "c++",
  "c#",
  ".net",
  "go",
  "ruby",
  "php",
  "swift",
  "kotlin",
  "git",
  "github",
  "rest api",
  "apis",
  "aws",
  "azure",
  "google cloud",
  "docker",
  "kubernetes",
  "linux",
  "agile",
  "scrum",
  "jira",
  "confluence",
  "ci/cd",
  "testing",
  "qa",
  "unit testing",
  "debugging",
  "troubleshooting",
  "technical support",
  "help desk",
  "networking",
  "cybersecurity",
  "active directory",
  "ticketing",
  "saas",
  "no-code",
  "zapier",
  "notion",
  "slack",
  "asana",
  "trello",
  // Product, ops, HR
  "product management",
  "user research",
  "ux",
  "ui",
  "wireframing",
  "prototyping",
  "operations",
  "logistics",
  "supply chain",
  "procurement",
  "quality assurance",
  "compliance",
  "risk management",
  "recruiting",
  "sourcing",
  "onboarding",
  "human resources",
  "hris",
  "employee relations",
  // Healthcare and education
  "patient care",
  "emr",
  "ehr",
  "hipaa",
  "cpr",
  "medical terminology",
  "phlebotomy",
  "lesson planning",
  "classroom management",
  "curriculum development",
  "tutoring",
];

/** Different ways of writing the same skill. Key and values are lowercase. */
const ALIASES: Record<string, string[]> = {
  "microsoft office": ["ms office", "office 365", "microsoft 365"],
  excel: ["ms excel", "microsoft excel", "spreadsheets"],
  powerpoint: ["ms powerpoint", "microsoft powerpoint"],
  "google workspace": ["g suite", "gsuite"],
  javascript: ["js"],
  typescript: ["ts"],
  "node.js": ["node", "nodejs"],
  react: ["react.js", "reactjs"],
  crm: ["customer relationship management"],
  seo: ["search engine optimization"],
  sem: ["search engine marketing"],
  ppc: ["pay per click", "pay-per-click"],
  "power bi": ["powerbi"],
  "ci/cd": ["continuous integration"],
  ux: ["user experience"],
  ui: ["user interface"],
  "a/b testing": ["ab testing", "split testing"],
  "adobe creative suite": ["adobe creative cloud"],
  "customer service": ["customer care"],
  kpis: ["kpi", "key performance indicators"],
  "point of sale": ["pos"],
  "rest api": ["restful api", "rest apis"],
  apis: ["api"],
  emr: ["electronic medical records"],
  ehr: ["electronic health records"],
  "human resources": ["hr"],
  "facebook ads": ["meta ads"],
};

/**
 * Skills that are too ambiguous to find on their own as plain words: "word" and
 * "go" are everyday English. They count only when written in the job post's own
 * capitalization (Word, Go) or with a giveaway next to them.
 */
const CASE_SENSITIVE_SKILLS = new Set(["word", "go", "r", "ui", "ux", "qa"]);

/** Words that tell nothing about the job; never reported as keywords. */
const STOPWORDS = new Set(
  `a about above across after again against all also am an and any are as at be because been before being
  below between both but by can could did do does doing down during each either etc every few for from further
  get gets had has have having he her here hers him his how however i if in into is it its itself just like
  may me might more most must my no nor not now of off on once only or other our ours out over own per please
  same she should so some such than that the their theirs them then there these they this those through to too
  under until up upon us very via was we well were what when where whether which while who whom whose why will
  with within without would yet you your yours yourself able ability across additional along also always
  among applicant applicants apply applying approximately around based benefit benefits best candidate
  candidates career careers company company's competitive currently day days dental description desired duties
  eeo employee employees employer employment encouraged environment equal etc excellent experience
  experienced familiarity fast-paced full full-time job jobs join including include includes individual
  insurance key knowledge level life looking make makes many medical minimum new offer offered offers one
  opportunity opportunities paced paid part part-time people plus position preferred program qualifications
  qualified related required requirement requirements responsibilities responsible role salary seeking
  skill skills strong successful support team teams time title two using various vision want work working
  world year years ideal ideally great good help helping including within strong proven demonstrated
  understanding preferably preference regard regardless race color religion sex sexual orientation gender
  identity national origin disability veteran status age law applicable hiring hire pto 401k 401(k) us usa
  united states remote hybrid onsite office location hours week weekly month monthly annual annually range
  compensation pay base bonus equity eligible reasonable accommodation accommodations need needs ensure
  provide providing across others get things us within who's we're you'll you're it's they're don't`
    .split(/\s+/)
    .filter(Boolean),
);

/** Acronyms that appear in job posts but aren't skills. */
const NOT_SKILL_ACRONYMS = new Set([
  "us",
  "usa",
  "eeo",
  "eoe",
  "pto",
  "ada",
  "llc",
  "inc",
  "ceo",
  "cfo",
  "coo",
  "cto",
  "vp",
  "hr",
  "faq",
  "am",
  "pm",
  "est",
  "pst",
  "cst",
  "mst",
  "et",
  "pt",
  "ct",
  "nyc",
  "la",
  "sf",
  "dc",
  "ok",
  "id",
  "ii",
  "iii",
  "iv",
]);

/** Lowercases and turns punctuation into spaces, keeping the characters skills use (c++, c#, node.js, ci/cd). */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9+#./'\- ]+/g, " ")
    .replace(/(^|\s)[./'-]+|[./'-]+(?=\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(text: string): string[] {
  const n = normalize(text);
  return n ? n.split(" ") : [];
}

/** A light stemmer, so "managed", "manages" and "managing" find "manage". */
export function stem(word: string): string {
  if (word.length <= 4 || /[^a-z]/.test(word)) return word;
  let w = word;
  if (w.endsWith("ies")) w = w.slice(0, -3) + "y";
  else if (w.endsWith("ing") && w.length > 6) w = w.slice(0, -3);
  else if (w.endsWith("ed") && w.length > 5) w = w.slice(0, -2);
  else if (/(ss|x|ch|sh)es$/.test(w)) w = w.slice(0, -2);
  else if (w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
  // "manage", "managed" and "managing" all become "manag".
  if (w.endsWith("e") && w.length > 4) w = w.slice(0, -1);
  return w;
}

function stemAll(tokens: string[]): string[] {
  return tokens.map(stem);
}

/** How many times `phrase` (already stemmed tokens) appears in `haystack` (stemmed tokens). */
function countPhrase(haystack: string[], phrase: string[]): number {
  if (!phrase.length || phrase.length > haystack.length) return 0;
  let count = 0;
  outer: for (let i = 0; i <= haystack.length - phrase.length; i++) {
    for (let j = 0; j < phrase.length; j++) {
      if (haystack[i + j] !== phrase[j]) continue outer;
    }
    count++;
  }
  return count;
}

function variantsOf(skill: string): string[][] {
  return [skill, ...(ALIASES[skill] ?? [])].map((v) => stemAll(tokenize(v)));
}

function countSkill(haystack: string[], skill: string): number {
  return variantsOf(skill).reduce((sum, v) => sum + countPhrase(haystack, v), 0);
}

/** True when the job post writes an ambiguous skill the way the skill is written (Word, Go, R, QA). */
function caseSensitiveMention(rawJob: string, skill: string): boolean {
  if (skill === "word")
    return /\b(Microsoft|MS)\s+Word\b|\bWord\b(?=\s*(,|and|or|\/)\s*(Excel|PowerPoint|Outlook))|(Excel|PowerPoint|Outlook)\s*(,|and|or|\/)\s*Word\b/.test(
      rawJob,
    );
  if (skill === "go") return /\b(Golang|Go\s*(\(|,|\/)\s*|Go\s+programming)/.test(rawJob);
  if (skill === "r")
    return (
      /(^|[\s,(/])R(?=[\s,)/]|$)(?![a-z])/.test(rawJob) &&
      /\b(Python|SQL|statistic|data)/i.test(rawJob)
    );
  return new RegExp(`\\b${skill.toUpperCase()}\\b`).test(rawJob);
}

/** Tool names written with inner capitals (HubSpot, QuickBooks) or short all-caps acronyms (CRM, SQL). */
function findBrandedTerms(rawJob: string): string[] {
  const out = new Set<string>();
  for (const m of rawJob.matchAll(/\b([A-Z][a-z]+[A-Z][A-Za-z]*|[A-Z]{2,6}s?)\b/g)) {
    const term = m[1].replace(/s$/, (s, i) => (i > 1 && /[A-Z]{2,}s$/.test(m[1]) ? "" : s));
    const lower = term.toLowerCase();
    if (NOT_SKILL_ACRONYMS.has(lower) || STOPWORDS.has(lower)) continue;
    out.add(lower);
  }
  return [...out];
}

function isAlwaysCapitalized(rawJob: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const hits = [...rawJob.matchAll(new RegExp(`(^|[^A-Za-z])(${escaped})(?![A-Za-z])`, "gi"))].map(
    (m) => m[2],
  );
  return hits.length > 0 && hits.every((h) => /^[A-Z]/.test(h));
}

/**
 * The keywords a job post asks for: known skills first (most mentioned first),
 * then other words and two-word phrases it repeats.
 */
export function extractJobKeywords(jobText: string): Omit<KeywordResult, "found">[] {
  const tokens = tokenize(jobText);
  const stems = stemAll(tokens);
  const picked = new Map<string, Omit<KeywordResult, "found">>();
  /** Stems already covered by a picked keyword, so "data" isn't listed under "data analysis". */
  const covered = new Set<string>();

  const add = (keyword: string, kind: KeywordKind, jobCount: number) => {
    if (picked.has(keyword) || jobCount < 1) return;
    picked.set(keyword, { keyword, kind, jobCount });
    for (const v of variantsOf(keyword)) v.forEach((t) => covered.add(t));
  };

  // 1. Known skills, longest first so "social media marketing" wins over "marketing".
  const skillHits = SKILLS.map((skill) => {
    let count = countSkill(stems, skill);
    if (CASE_SENSITIVE_SKILLS.has(skill)) {
      const strongEnough = count >= 3 && !["word", "go", "r"].includes(skill);
      if (!strongEnough && !caseSensitiveMention(jobText, skill)) count = 0;
    }
    return { skill, count };
  })
    .filter((h) => h.count > 0)
    .sort((a, b) => b.skill.split(" ").length - a.skill.split(" ").length || b.count - a.count);
  for (const { skill, count } of skillHits) {
    const words = stemAll(tokenize(skill));
    // Skip a short skill already inside a longer one we picked, unless the post also uses it alone.
    const insideLonger = [...picked.keys()].some(
      (k) => k !== skill && ` ${stemAll(tokenize(k)).join(" ")} `.includes(` ${words.join(" ")} `),
    );
    if (insideLonger) {
      const longerCount = [...picked.values()]
        .filter((p) =>
          ` ${stemAll(tokenize(p.keyword)).join(" ")} `.includes(` ${words.join(" ")} `),
        )
        .reduce((s, p) => s + p.jobCount, 0);
      if (count - longerCount < 1) continue;
      add(skill, "skill", count - longerCount);
    } else {
      add(skill, "skill", count);
    }
  }

  // 2. Branded tools and acronyms the dictionary doesn't know (e.g. "Klaviyo", "NetSuite", "OSHA").
  for (const term of findBrandedTerms(jobText)) {
    if (picked.has(term) || SKILLS.includes(term)) continue;
    const isAlias = Object.values(ALIASES).some((list) => list.includes(term));
    if (isAlias) continue;
    const count = countPhrase(stems, stemAll(tokenize(term)));
    if (count > 0) add(term, "skill", count);
  }

  // 3. Other words and two-word phrases the post repeats.
  const meaningful = (t: string) =>
    t.length > 2 && !STOPWORDS.has(t) && !/^\d+$/.test(t) && !/^[\d$%.,+-]+$/.test(t);
  const counts = new Map<string, { label: string; count: number }>();
  const bump = (key: string, label: string) => {
    const cur = counts.get(key);
    if (cur) cur.count++;
    else counts.set(key, { label, count: 1 });
  };
  for (let i = 0; i < tokens.length; i++) {
    if (!meaningful(tokens[i])) continue;
    bump(stems[i], tokens[i]);
    if (i + 1 < tokens.length && meaningful(tokens[i + 1])) {
      bump(`${stems[i]} ${stems[i + 1]}`, `${tokens[i]} ${tokens[i + 1]}`);
    }
  }
  const terms = [...counts.entries()]
    .filter(([key, v]) => {
      if (v.count < 2) return false;
      const parts = key.split(" ");
      if (parts.every((p) => covered.has(p))) return false;
      return true;
    })
    // Two-word phrases first when they repeat, then single words, most mentioned first.
    .sort((a, b) => b[1].count - a[1].count || b[0].split(" ").length - a[0].split(" ").length);

  for (const [key, v] of terms) {
    if (picked.size >= MAX_KEYWORDS) break;
    const parts = key.split(" ");
    if (parts.every((p) => covered.has(p))) continue;
    // A single word that only ever appears inside a picked phrase adds nothing.
    if (parts.length === 1) {
      const inPhrases = [...picked.values()]
        .filter((p) => p.kind === "term" && p.keyword.includes(" "))
        .filter((p) => stemAll(tokenize(p.keyword)).includes(key))
        .reduce((s, p) => s + p.jobCount, 0);
      if (v.count - inPhrases < 2) continue;
    }
    // A single word only ever written with a capital is likely a name (the company, a city).
    if (parts.length === 1 && isAlwaysCapitalized(jobText, v.label)) continue;
    add(v.label, "term", v.count);
  }

  return [...picked.values()].slice(0, MAX_KEYWORDS);
}

/** Checks which of the job post's keywords appear in the resume. */
export function matchResumeToJob(resumeText: string, jobText: string): MatchReport {
  const resumeStems = stemAll(tokenize(resumeText));
  const keywords: KeywordResult[] = extractJobKeywords(jobText).map((k) => ({
    ...k,
    found:
      k.kind === "skill" && (SKILLS.includes(k.keyword) || ALIASES[k.keyword])
        ? countSkill(resumeStems, k.keyword) > 0
        : countPhrase(resumeStems, stemAll(tokenize(k.keyword))) > 0,
  }));
  const matched = keywords.filter((k) => k.found);
  const missing = keywords.filter((k) => !k.found);
  // Skills weigh double: they're what screening software and recruiters look for first.
  const weight = (k: KeywordResult) => (k.kind === "skill" ? 2 : 1);
  const total = keywords.reduce((s, k) => s + weight(k), 0);
  const got = matched.reduce((s, k) => s + weight(k), 0);
  return {
    score: total ? Math.round((got / total) * 100) : 0,
    keywords,
    matched,
    missing,
  };
}
