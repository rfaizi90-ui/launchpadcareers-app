// Curated city list with country codes for autocomplete + country inference.
export type CityOption = { label: string; country: string };

export const CITIES: CityOption[] = [
  // US
  { label: "New York, NY, United States", country: "us" },
  { label: "San Francisco, CA, United States", country: "us" },
  { label: "Los Angeles, CA, United States", country: "us" },
  { label: "Chicago, IL, United States", country: "us" },
  { label: "Austin, TX, United States", country: "us" },
  { label: "Seattle, WA, United States", country: "us" },
  { label: "Boston, MA, United States", country: "us" },
  { label: "Denver, CO, United States", country: "us" },
  { label: "Atlanta, GA, United States", country: "us" },
  { label: "Miami, FL, United States", country: "us" },
  { label: "Washington, DC, United States", country: "us" },
  { label: "Portland, OR, United States", country: "us" },
  { label: "United States (remote)", country: "us" },
  // UK
  { label: "London, United Kingdom", country: "gb" },
  { label: "Manchester, United Kingdom", country: "gb" },
  { label: "Edinburgh, United Kingdom", country: "gb" },
  { label: "United Kingdom (remote)", country: "gb" },
  // Canada
  { label: "Toronto, ON, Canada", country: "ca" },
  { label: "Vancouver, BC, Canada", country: "ca" },
  { label: "Montreal, QC, Canada", country: "ca" },
  { label: "Canada (remote)", country: "ca" },
  // Australia
  { label: "Sydney, Australia", country: "au" },
  { label: "Melbourne, Australia", country: "au" },
  { label: "Australia (remote)", country: "au" },
  // Europe
  { label: "Berlin, Germany", country: "de" },
  { label: "Munich, Germany", country: "de" },
  { label: "Hamburg, Germany", country: "de" },
  { label: "Germany (remote)", country: "de" },
  { label: "Paris, France", country: "fr" },
  { label: "Lyon, France", country: "fr" },
  { label: "France (remote)", country: "fr" },
  { label: "Amsterdam, Netherlands", country: "nl" },
  { label: "Rotterdam, Netherlands", country: "nl" },
  { label: "Netherlands (remote)", country: "nl" },
  // India
  { label: "Bangalore, India", country: "in" },
  { label: "Mumbai, India", country: "in" },
  { label: "Delhi, India", country: "in" },
  { label: "Hyderabad, India", country: "in" },
  { label: "India (remote)", country: "in" },
];

const COUNTRY_KEYWORDS: Record<string, string> = {
  "united states": "us", usa: "us", us: "us", america: "us",
  "united kingdom": "gb", uk: "gb", england: "gb", britain: "gb",
  canada: "ca",
  australia: "au",
  germany: "de", deutschland: "de",
  france: "fr",
  netherlands: "nl", holland: "nl",
  india: "in",
};

export function inferCountry(location: string, fallback = "us"): string {
  const lower = (location || "").toLowerCase();
  if (!lower.trim()) return fallback;
  // Direct match against curated cities first
  const match = CITIES.find((c) => c.label.toLowerCase() === lower);
  if (match) return match.country;
  // Keyword scan (last token is most likely country)
  for (const [kw, code] of Object.entries(COUNTRY_KEYWORDS)) {
    if (lower.includes(kw)) return code;
  }
  // Substring match on city
  const partial = CITIES.find((c) => c.label.toLowerCase().startsWith(lower) || lower.includes(c.label.split(",")[0].toLowerCase()));
  return partial?.country || fallback;
}

export function suggestLocations(query: string, limit = 8): CityOption[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return CITIES.filter((c) => c.label.toLowerCase().includes(q)).slice(0, limit);
}
