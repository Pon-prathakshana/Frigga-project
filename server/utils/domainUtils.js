// Offline domain and URL helpers.
//
// Nothing here fetches, visits or resolves a URL. Everything is plain text
// analysis using Node's built-in URL parser.

// Public suffixes made of two labels, so "careers.acme.co.in" -> "acme.co.in".
// This is a SMALL built-in list (not the full Public Suffix List); rare
// suffixes may give the wrong registrable domain.
const MULTI_PART_SUFFIXES = new Set([
  "co.in", "org.in", "net.in", "ac.in", "edu.in", "gov.in", "nic.in", "res.in",
  "firm.in", "gen.in", "ind.in",
  "co.uk", "org.uk", "ac.uk", "gov.uk", "ltd.uk", "plc.uk",
  "com.au", "net.au", "org.au", "edu.au", "gov.au",
  "co.nz", "co.jp", "co.za", "com.sg", "com.my", "com.br", "com.cn", "com.hk",
  "co.id", "com.ph", "com.pk", "com.bd", "com.np", "com.lk", "ae.org",
]);

// Link shorteners: the real destination is hidden.
export const SHORTENER_DOMAINS = new Set([
  "bit.ly", "tinyurl.com", "t.ly", "cutt.ly", "rb.gy", "is.gd", "ow.ly", "goo.gl",
  "shorturl.at", "tiny.cc", "rebrand.ly", "buff.ly", "bl.ink", "v.gd", "s.id",
  "short.io", "t.co", "lnkd.in", "shorte.st", "adf.ly",
]);

// Messaging and form services: not a company website.
const NON_WEBSITE_DOMAINS = new Set([
  "wa.me", "whatsapp.com", "t.me", "telegram.me", "telegram.org", "forms.gle",
  "google.com", "linktr.ee",
]);

// Free / personal email providers. Using one is NOT treated as fraud.
export const PERSONAL_EMAIL_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.in", "ymail.com",
  "rocketmail.com", "rediffmail.com", "outlook.com", "hotmail.com", "live.com",
  "msn.com", "icloud.com", "me.com", "aol.com", "protonmail.com", "proton.me",
  "gmx.com", "mail.com", "yandex.com", "zohomail.in",
]);

// Top-level domains that are cheap and often abused. Only an observation.
const UNUSUAL_TLDS = new Set([
  "xyz", "top", "click", "buzz", "rest", "icu", "work", "loan", "monster",
  "cyou", "quest", "sbs", "cfd", "live", "online", "site",
]);

// Words in company names that are too generic to compare with domains.
const GENERIC_COMPANY_WORDS = new Set([
  "the", "and", "private", "limited", "ltd", "pvt", "inc", "llc", "llp", "corp",
  "corporation", "company", "technologies", "technology", "tech", "solutions",
  "services", "systems", "global", "group", "india", "international", "labs",
  "consulting", "consultancy", "software", "enterprises", "careers", "jobs",
]);

const IPV4_PATTERN = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const DOMAIN_LABEL_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export function isIpAddress(hostname) {
  return IPV4_PATTERN.test(hostname) || hostname.includes(":") || hostname.startsWith("[");
}

/**
 * "careers.acme.co.in" -> "acme.co.in", "www.acme.com" -> "acme.com".
 */
export function getRegistrableDomain(hostname) {
  if (typeof hostname !== "string" || hostname === "") return "";
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (isIpAddress(host)) return host;

  const labels = host.split(".");
  if (labels.length <= 2) return host;

  const lastTwo = labels.slice(-2).join(".");
  const take = MULTI_PART_SUFFIXES.has(lastTwo) ? 3 : 2;
  return labels.slice(-take).join(".");
}

function isValidDomainName(domain) {
  const labels = domain.split(".");
  if (labels.length < 2) return false;
  if (!labels.every((label) => DOMAIN_LABEL_PATTERN.test(label))) return false;
  return /^[a-z]{2,}$/.test(labels[labels.length - 1]) || labels[labels.length - 1].startsWith("xn--");
}

export function isShortenerDomain(domain) {
  return SHORTENER_DOMAINS.has(getRegistrableDomain(domain)) || SHORTENER_DOMAINS.has(domain);
}

export function isPersonalEmailDomain(domain) {
  const lower = String(domain || "").toLowerCase();
  return PERSONAL_EMAIL_DOMAINS.has(lower) || PERSONAL_EMAIL_DOMAINS.has(getRegistrableDomain(lower));
}

/**
 * Checks an email address format. Returns { valid, domain, registrableDomain }.
 */
export function parseEmail(value) {
  if (typeof value !== "string") return { valid: false };
  const email = value.trim().toLowerCase();
  if (email.length === 0 || email.length > 254) return { valid: false };

  const match = /^([^\s@]{1,64})@([^\s@]+)$/.exec(email);
  if (!match) return { valid: false };
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(match[1]) || /^\.|\.\.|\.$/.test(match[1])) {
    return { valid: false };
  }

  const domain = match[2];
  if (!isValidDomainName(domain)) return { valid: false };

  return { valid: true, domain, registrableDomain: getRegistrableDomain(domain) };
}

/**
 * Parses a website or link WITHOUT visiting it.
 * Adds "https://" when no scheme is given. Only http and https are accepted.
 */
export function parseWebsite(value) {
  if (typeof value !== "string") return { valid: false };
  const raw = value.trim();
  if (raw === "" || raw.length > 200 || /\s/.test(raw)) return { valid: false };

  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;

  let url;
  try {
    url = new URL(withScheme);
  } catch {
    return { valid: false };
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return { valid: false };

  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  const ip = isIpAddress(hostname);
  if (!ip && !isValidDomainName(hostname)) return { valid: false };

  const registrableDomain = getRegistrableDomain(hostname);
  const labels = hostname.split(".");

  return {
    valid: true,
    hostname,
    registrableDomain,
    tld: ip ? "" : labels[labels.length - 1],
    isIp: ip,
    isPunycode: labels.some((label) => label.startsWith("xn--")),
    hasCredentials: Boolean(url.username || url.password),
    isShortener: isShortenerDomain(hostname),
    isNonWebsite: NON_WEBSITE_DOMAINS.has(registrableDomain) || NON_WEBSITE_DOMAINS.has(hostname),
  };
}

/**
 * Meaningful words from a company name, for comparing with domains.
 * "Acme Technologies Pvt Ltd" -> ["acme"]
 */
export function getCompanyTokens(companyName) {
  if (typeof companyName !== "string") return [];
  return companyName
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 4 && !GENERIC_COMPANY_WORDS.has(word));
}

// Links written in a message: "https://...", "www...." or a bare "name.com/..."
const LINK_PATTERN =
  /(?:https?:\/\/[^\s<>"'()]+|www\.[^\s<>"'()]+|(?<![@\w.-])(?:[a-z0-9-]+\.)+(?:com|in|org|net|io|co|ai|ly|gl|at|me|xyz|top|click|info|biz|live|online|site|work|loan)(?:\.[a-z]{2})?(?:\/[^\s<>"'()]*)?(?![\w@-]))/gi;

/**
 * Finds links in a message and parses each one. Trailing punctuation is removed.
 * Returns [{ text, ...parseWebsite() }] for valid links only.
 */
export function extractLinks(text) {
  if (typeof text !== "string") return [];
  const links = [];
  const seen = new Set();

  for (const match of text.matchAll(LINK_PATTERN)) {
    const linkText = match[0].replace(/[.,;:!?)\]]+$/, "");
    if (seen.has(linkText)) continue;
    seen.add(linkText);

    const parsed = parseWebsite(linkText);
    if (parsed.valid) links.push({ text: linkText, ...parsed });
  }
  return links;
}

/**
 * Problems with one parsed link.
 * Returns codes: "shortener", "ip-address", "punycode", "credentials",
 * "misleading-subdomain" (warnings) and "unusual-tld" (observation only).
 */
export function getLinkIssues(link, companyName = "") {
  const issues = [];
  if (!link || !link.valid) return issues;

  if (link.isShortener) issues.push("shortener");
  if (link.isIp) issues.push("ip-address");
  if (link.isPunycode) issues.push("punycode");
  if (link.hasCredentials) issues.push("credentials");

  // "acme.jobs-portal.xyz" for company "Acme": the name is in a subdomain,
  // but the domain that is actually visited belongs to someone else.
  const tokens = getCompanyTokens(companyName);
  if (tokens.length > 0 && !link.isIp) {
    const mainLabel = link.registrableDomain.split(".")[0];
    const subdomainPart = link.hostname.slice(0, -link.registrableDomain.length);
    const nameInSubdomain = tokens.some((token) => subdomainPart.includes(token));
    const nameInDomain = tokens.some((token) => mainLabel.includes(token));
    if (nameInSubdomain && !nameInDomain) issues.push("misleading-subdomain");
  }

  if (UNUSUAL_TLDS.has(link.tld)) issues.push("unusual-tld");
  return issues;
}

export const WARNING_LINK_ISSUES = new Set([
  "shortener",
  "ip-address",
  "punycode",
  "credentials",
  "misleading-subdomain",
]);
