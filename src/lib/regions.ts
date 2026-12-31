import type { Region } from "./types";

const US_HINTS = [
  "united states",
  "usa",
  "u.s.a",
  "u.s.",
  "remote us",
  "remote - us",
  "remote, us",
  "us remote",
  "remote, united states",
];

export const US_STATES: Array<[string, string]> = [
  ["alabama", "AL"], ["alaska", "AK"], ["arizona", "AZ"], ["arkansas", "AR"], ["california", "CA"],
  ["colorado", "CO"], ["connecticut", "CT"], ["delaware", "DE"], ["florida", "FL"], ["georgia", "GA"],
  ["hawaii", "HI"], ["idaho", "ID"], ["illinois", "IL"], ["indiana", "IN"], ["iowa", "IA"],
  ["kansas", "KS"], ["kentucky", "KY"], ["louisiana", "LA"], ["maine", "ME"], ["maryland", "MD"],
  ["massachusetts", "MA"], ["michigan", "MI"], ["minnesota", "MN"], ["mississippi", "MS"], ["missouri", "MO"],
  ["montana", "MT"], ["nebraska", "NE"], ["nevada", "NV"], ["new hampshire", "NH"], ["new jersey", "NJ"],
  ["new mexico", "NM"], ["new york", "NY"], ["north carolina", "NC"], ["north dakota", "ND"], ["ohio", "OH"],
  ["oklahoma", "OK"], ["oregon", "OR"], ["pennsylvania", "PA"], ["rhode island", "RI"], ["south carolina", "SC"],
  ["south dakota", "SD"], ["tennessee", "TN"], ["texas", "TX"], ["utah", "UT"], ["vermont", "VT"],
  ["virginia", "VA"], ["washington", "WA"], ["west virginia", "WV"], ["wisconsin", "WI"], ["wyoming", "WY"],
  ["district of columbia", "DC"],
];

const US_ABBR = US_STATES.map(([, abbr]) => abbr);

export const EUROPE_COUNTRIES: Array<{ name: string; aliases: string[] }> = [
  { name: "United Kingdom", aliases: ["united kingdom", "england", "scotland", "wales", "northern ireland", "great britain", "uk", "gbr"] },
  { name: "Ireland", aliases: ["ireland", "republic of ireland", "irl", "ie"] },
  { name: "Germany", aliases: ["germany", "deutschland", "deu", "de"] },
  { name: "Netherlands", aliases: ["netherlands", "holland", "nld", "nl"] },
  { name: "France", aliases: ["france", "fra", "fr"] },
  { name: "Spain", aliases: ["spain", "espana", "españa", "esp", "es"] },
  { name: "Italy", aliases: ["italy", "italia", "ita", "it"] },
  { name: "Belgium", aliases: ["belgium", "belgie", "belgique", "bel", "be"] },
  { name: "Switzerland", aliases: ["switzerland", "schweiz", "suisse", "che", "ch"] },
  { name: "Austria", aliases: ["austria", "osterreich", "österreich", "aut", "at"] },
  { name: "Sweden", aliases: ["sweden", "sverige", "swe", "se"] },
  { name: "Denmark", aliases: ["denmark", "danmark", "dnk", "dk"] },
  { name: "Norway", aliases: ["norway", "norge", "nor", "no"] },
  { name: "Finland", aliases: ["finland", "suomi", "fin", "fi"] },
  { name: "Poland", aliases: ["poland", "polska", "pol", "pl"] },
  { name: "Portugal", aliases: ["portugal", "prt", "pt"] },
  { name: "Czechia", aliases: ["czech", "czechia", "czech republic", "cze", "cz"] },
  { name: "Hungary", aliases: ["hungary", "hun", "hu"] },
  { name: "Romania", aliases: ["romania", "rou", "ro"] },
  { name: "Greece", aliases: ["greece", "grc", "gr"] },
  { name: "Luxembourg", aliases: ["luxembourg", "lux", "lu"] },
  { name: "Estonia", aliases: ["estonia", "est", "ee"] },
  { name: "Latvia", aliases: ["latvia", "lva", "lv"] },
  { name: "Lithuania", aliases: ["lithuania", "ltu", "lt"] },
  { name: "Slovenia", aliases: ["slovenia", "svn", "si"] },
  { name: "Slovakia", aliases: ["slovakia", "svk", "sk"] },
  { name: "Croatia", aliases: ["croatia", "hrvatska", "hrv", "hr"] },
  { name: "Bulgaria", aliases: ["bulgaria", "bgr", "bg"] },
  { name: "Iceland", aliases: ["iceland", "isl", "is"] },
  { name: "Serbia", aliases: ["serbia", "srbija", "srb", "rs"] },
  { name: "Bosnia and Herzegovina", aliases: ["bosnia", "herzegovina", "bih", "ba"] },
  { name: "Montenegro", aliases: ["montenegro", "mne", "me"] },
  { name: "North Macedonia", aliases: ["north macedonia", "macedonia", "mkd", "mk"] },
  { name: "Albania", aliases: ["albania", "alb", "al"] },
  { name: "Moldova", aliases: ["moldova", "mda", "md"] },
  { name: "Ukraine", aliases: ["ukraine", "ukr", "ua"] },
  { name: "Malta", aliases: ["malta", "mlt", "mt"] },
  { name: "Cyprus", aliases: ["cyprus", "cyp", "cy"] },
  { name: "Liechtenstein", aliases: ["liechtenstein", "lie", "li"] },
];

const EU_CITIES = [
  "amsterdam", "munich", "berlin", "london", "paris", "dublin", "eindhoven", "zurich", "zürich",
  "stockholm", "copenhagen", "helsinki", "madrid", "barcelona", "milan", "brussels", "grenoble",
  "delft", "garching", "bristol", "manchester", "edinburgh", "glasgow", "birmingham", "leeds",
  "reykjavik", "reykjanesbaer", "gothenburg", "goteborg", "lund", "kolding", "kamnik", "leuven",
  "veldhoven", "nijmegen", "zagreb", "kerestinec", "belgrade", "beograd", "munich", "bordeaux",
  "toulouse", "lyon", "hamburg", "stuttgart", "dresden", "reading", "oxford", "cambridge",
  "daresbury", "abingdon", "culham", "lille", "sheffield", "munich",
];

const CANADA_HINTS = [
  "canada", "ontario", "quebec", "québec", "british columbia", "alberta", "manitoba",
  "saskatchewan", "nova scotia", "new brunswick", "newfoundland", "prince edward island",
  "toronto", "ottawa", "markham", "montreal", "montréal", "vancouver", "calgary",
  "waterloo", "mississauga", "burnaby", "kanata", "dorval", "mirabel", "longueuil",
  "newmarket", "guelph", "winnipeg", "edmonton", "halifax",
];
const CANADA_ABBR = ["ON", "QC", "BC", "AB", "MB", "SK", "NS", "NB", "NL", "PE", "YT", "NT", "NU"];

const ELSEWHERE = [
  "india", "china", "israel", "canada", "taiwan", "singapore", "mexico", "japan",
  "korea", "australia", "new zealand", "brazil", "vietnam", "malaysia", "philippines",
  "turkey", "saudi", "bangalore", "bengaluru", "hyderabad", "shanghai", "shenzhen",
  "toronto", "vancouver", "taipei", "haifa", "auckland", "suzhou", "hangzhou", "changsha",
];
const ELSEWHERE_CODES = ["cn", "in", "tw", "twn", "isr", "il", "tr", "nz", "kr", "jp", "au", "mx", "br", "vn", "sg", "sa", "my", "ph"];

function hasWord(haystack: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^a-z])${escaped}(?:$|[^a-z])`, "i").test(haystack);
}

export function isRemoteLocation(location: string): boolean {
  return /\b(remote|hybrid|work from home|wfh)\b/i.test(location);
}

export function parseLocation(location: string): { country: string; state: string; remote: boolean } {
  const loc = location.toLowerCase();
  const remote = isRemoteLocation(location);
  const canadaProvince = CANADA_ABBR.find((abbr) => new RegExp(`,\\s*${abbr}\\s*,\\s*CA\\b`).test(location)) || "";
  if (canadaProvince || /\bcanada\b/i.test(location) || CANADA_HINTS.some((h) => h !== "canada" && loc.includes(h))) {
    return { country: "Canada", state: canadaProvince, remote };
  }
  for (const [name, abbr] of US_STATES) {
    if (loc.includes(name) || new RegExp(`(?:,|\\s)\\s*${abbr}\\b`).test(location)) {
      return { country: "United States", state: abbr, remote };
    }
  }
  if (US_HINTS.some((h) => loc.includes(h)) || /\busa\b|\bunited states\b/i.test(location)) {
    return { country: "United States", state: "", remote };
  }
  for (const country of EUROPE_COUNTRIES) {
    if (country.aliases.some((alias) => (alias.length <= 3 ? hasWord(loc, alias) : loc.includes(alias)))) {
      return { country: country.name, state: "", remote };
    }
  }
  if (EU_CITIES.some((city) => loc.includes(city)) || /\bemea\b|\beurope\b/i.test(location)) {
    return { country: "Europe", state: "", remote };
  }
  if (remote) return { country: "Remote", state: "", remote: true };
  return { country: "", state: "", remote };
}

export function classifyRegions(location: string, fallback: Region | "both" | "all"): Region[] {
  const loc = location.toLowerCase();
  const parsed = parseLocation(location);
  const canada =
    parsed.country === "Canada" ||
    /\bcanada\b/i.test(location) ||
    CANADA_ABBR.some((abbr) => new RegExp(`,\\s*${abbr}\\s*,\\s*CA\\b`).test(location));
  const usAbbr = US_ABBR.filter((abbr) => !(canada && abbr === "CA"));
  const us =
    !canada &&
    (parsed.country === "United States" ||
      US_HINTS.some((h) => loc.includes(h)) ||
      US_STATES.some(([name]) => loc.includes(name)) ||
      usAbbr.some((abbr) => new RegExp(`(?:,|\\s)\\s*${abbr}\\b`).test(location)) ||
      /\busa\b|\bunited states\b/i.test(location));
  const europeCountry = EUROPE_COUNTRIES.some((country) =>
    country.aliases.some((alias) => (alias.length <= 3 ? hasWord(loc, alias) : loc.includes(alias))),
  );
  const europe =
    (parsed.country && parsed.country !== "United States" && parsed.country !== "Canada" && parsed.country !== "Remote") ||
    europeCountry ||
    (!us && !canada && EU_CITIES.some((city) => loc.includes(city))) ||
    /\buk\b|\bemea\b|\beurope\b/i.test(location);

  const remote = parsed.remote || /\bremote\b/i.test(location);
  if (remote && !us && !europe && !canada) {
    if (/\b(canada|canadian)\b/i.test(location)) return ["canada"];
    if (/\b(us|usa|united states|north america)\b/i.test(location)) return ["us"];
    if (/\b(europe|emea|uk|eu)\b/i.test(location)) return ["europe"];
    if (fallback === "all") return ["us", "europe", "canada"];
    if (fallback === "both") return ["us", "europe"];
    return [fallback];
  }

  const hits: Region[] = [];
  if (us) hits.push("us");
  if (europe) hits.push("europe");
  if (canada && !us) hits.push("canada");
  if (hits.length) return hits;
  if (ELSEWHERE.some((h) => loc.includes(h)) || ELSEWHERE_CODES.some((code) => hasWord(loc, code))) return [];
  if (fallback === "all") return ["us", "europe", "canada"];
  if (fallback === "both") return ["us", "europe"];
  return [fallback];
}

export function isBoston(location: string): boolean {
  const loc = location.toLowerCase();
  return [
    "boston",
    "cambridge, ma",
    "somerville",
    "waltham",
    "burlington, ma",
    "bedford, ma",
    "lexington, ma",
    "woburn",
    "andover, ma",
    "norwood",
    "marlborough",
    "massachusetts",
  ].some((h) => loc.includes(h)) || /,\s*ma\b/i.test(location);
}
