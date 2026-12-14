/**
 * ScamSense - rule-based job offer risk analyzer
 *
 * How it works:
 * 1. Every rule below has a name, a number of risk points and a list of
 *    regular expressions (patterns) that describe suspicious wording.
 * 2. We look for each rule's patterns in the job description.
 *    - Matching ignores upper/lower case (the "i" flag).
 *    - A match is ignored if it is negated, e.g. "We NEVER charge registration fees".
 *    - Each rule is counted only once, even if its phrase appears many times.
 * 3. The points of all matched rules are added up (maximum 100).
 * 4. The score is turned into a risk level: Low, Moderate or High.
 *
 * This is a heuristic (a set of rules of thumb). It cannot prove that an
 * offer is a scam, or that it is safe.
 */

import { extractLinks, getLinkIssues, WARNING_LINK_ISSUES } from "./domainUtils.js";

export const MAX_SCORE = 100;

export const DISCLAIMER =
  "This result is based on heuristic, rule-based checks of the text only. " +
  "It cannot confirm or rule out fraud. Always verify the company and the " +
  "offer through official channels before sharing personal details or money.";

// General advice that is always included in the recommendations.
const GENERAL_RECOMMENDATIONS = [
  "Verify the company through its official website and contact details, not the ones in the message.",
  "Legitimate employers do not ask you to pay money to get a job.",
];

/**
 * The detection rules.
 * Every pattern uses the flags:
 *   g = find all matches (so we can skip negated ones and check the next)
 *   i = case-insensitive
 */
export const RULES = [
  {
    id: "upfront-fees",
    name: "Upfront fees or deposits",
    points: 35,
    patterns: [
      // "registration fee", "processing charges", "training fees" ...
      /\b(?:registration|processing|joining|onboarding|training|application|verification|enrol?ment)\s+(?:fees?|charges?|amount|cost)\b/gi,
      // "security deposit", "refundable deposit"
      /\b(?:security|refundable)\s+(?:deposit|fees?|money|amount)\b/gi,
      // "pay Rs 500 to confirm", "pay ₹999 for activating"
      /\bpay\s+(?:rs\.?\s?|inr\s?|₹\s?|\$\s?)?\d[\d,]*\s*(?:\/-\s*)?(?:rupees\s+|dollars\s+)?(?:to|for)\s+(?:confirm|secure|book|reserve|activat|process)\w*/gi,
    ],
    explanation:
      "Asking candidates to pay registration, processing or deposit fees is one of the most common signs of a fake job offer.",
    recommendation:
      "Do not pay any fee or deposit. Real employers pay you, not the other way around.",
  },
  {
    id: "sensitive-credentials",
    name: "Request for OTP, password or PIN",
    points: 35,
    patterns: [
      // Match multi-word credentials, including requests after a safety disclaimer.
      /\b(?:send|share|provide|forward|submit|give|tell|reply\s+with)\s+(?:(?:us|me)\s+)?(?:(?:your|the)\s+)?(?:(?:net[\s-]*banking|internet\s+banking|online\s+banking|email\s+account|bank\s+account)\s+(?:login\s+)?(?:password|passcode|pin)|(?:sms|one[\s-]time|two[\s-]factor|2fa)\s+(?:verification\s+)?code)\b/gi,
      // "share your OTP", "send us your bank PIN", "provide the net banking password"
      // (?!\s*code) stops "pin code" (a postal code) from matching.
      /\b(?:share|send|provide|give|tell|enter|submit|forward)\s+(?:us\s+|me\s+)?(?:your\s+|the\s+)?(?:\w+\s+)?(?:otp|one[-\s]time\s+password|password|passcode|cvv|(?:bank(?:ing)?\s+|atm\s+|upi\s+|card\s+)?pin(?!\s*code))\b/gi,
      // "OTP is required", "UPI PIN is mandatory"
      /\b(?:otp|password|cvv|(?:bank(?:ing)?|atm|upi)\s+pin)\s+(?:is\s+)?(?:required|needed|mandatory)\b/gi,
    ],
    explanation:
      "No genuine recruiter needs your OTP, passwords or banking PINs. These are used to take over accounts and steal money.",
    recommendation:
      "Never share OTPs, passwords or PINs with anyone. Contact your bank right away if you already did.",
  },
  {
    id: "no-interview",
    name: "No interview required",
    points: 20,
    patterns: [
      // "No interview required", "no formal interview needed"
      /\bno\s+(?:\w+\s+)?interviews?\s+(?:is\s+)?(?:required|needed|necessary)\b/gi,
      // "interview is not required"
      /\binterviews?\s+(?:is\s+|are\s+)?not\s+(?:required|needed|necessary)\b/gi,
      // "without any interview"
      /\bwithout\s+(?:any\s+|an\s+)?interviews?\b/gi,
      // "direct selection", "instant hiring"
      /\b(?:direct|instant)\s+(?:selection|hiring|appointment)\b/gi,
    ],
    explanation:
      "Real companies assess candidates before hiring. Skipping the interview is a way to rush you into paying or sharing data.",
    recommendation:
      "Be cautious of offers made without any interview or assessment. Ask for a proper interview with the company.",
  },
  {
    id: "guaranteed-selection",
    name: "Guaranteed job selection",
    points: 15,
    patterns: [
      // "guaranteed job", "assured placement"
      /\b(?:guaranteed|assured)\s+(?:jobs?|selection|placements?|hiring|offers?|positions?)\b/gi,
      // "100% selection", "100% job guarantee"
      /\b100\s?%\s+(?:job\s+)?(?:selection|placement|guaranteed?)\b/gi,
      // "selection is guaranteed", "job guaranteed"
      /\b(?:selection|jobs?|placement)\s+(?:is\s+)?guaranteed\b/gi,
      // "we guarantee a job"
      /\bguarantee\s+(?:a\s+|your\s+)?(?:jobs?|selection|placement)\b/gi,
    ],
    explanation:
      "No honest employer can guarantee selection before evaluating you. Guarantees are used to build false trust.",
    recommendation:
      "Treat guaranteed selection as a warning sign and check the company's hiring process independently.",
  },
  {
    id: "urgency-pressure",
    name: "Urgent payment or pressure to act",
    points: 15,
    patterns: [
      // "pay the fee immediately", "transfer the amount today"
      /\b(?:pay|transfer|deposit)\s+(?:\S+\s+){0,6}?(?:immediately|urgently|right\s+away|today|asap)\b/gi,
      // "urgent payment", "immediate action"
      /\b(?:urgent(?:ly)?|immediate(?:ly)?)\s+(?:payment|action|response|transfer)\b/gi,
      // "act now", "pay now", "reply immediately"
      /\b(?:act|pay|respond|reply)\s+(?:now|immediately|fast|quickly)\b/gi,
      // "confirm within 24 hours"
      /\b(?:pay|confirm|complete|deposit|transfer|respond|reply)\b[^.!?\n]{0,40}?\bwithin\s+(?:the\s+next\s+)?\d+\s+(?:hours?|hrs?|minutes?|mins?)\b/gi,
      // "limited slots", "only 3 seats left", "offer expires today", "last chance"
      /\blimited\s+(?:slots?|seats?|vacancies|time\s+offer)\b/gi,
      /\bonly\s+\d+\s+(?:slots?|seats?|vacancies)\s+(?:left|remaining)\b/gi,
      /\boffer\s+(?:expires|valid\s+only)\s+(?:today|tonight|in\s+\d+)/gi,
      /\blast\s+chance\b/gi,
    ],
    explanation:
      "Scammers create time pressure so you act before you have time to think or verify the offer.",
    recommendation:
      "Take your time. A genuine offer will still be there after you verify it.",
  },
  {
    id: "unrealistic-income",
    name: "Unrealistic guaranteed income",
    points: 15,
    patterns: [
      // "guaranteed income", "assured daily earnings"
      /\b(?:guaranteed|assured)\s+(?:daily\s+|weekly\s+|monthly\s+)?(?:income|earnings?|profits?|returns?|salary)\b/gi,
      // "unlimited income", "easy money", "passive earnings"
      /\b(?:unlimited|easy|passive)\s+(?:income|earnings?|money)\b/gi,
      // "earn ₹5,000 per day", "earn $500 a week"
      /\bearn\s+(?:up\s+to\s+)?(?:rs\.?\s?|inr\s?|₹\s?|\$\s?)\d[\d,]*k?\s*(?:\/-\s*)?(?:per|a|every)\s+(?:day|week)\b/gi,
      // "make money fast"
      /\bmake\s+(?:easy\s+)?money\s+(?:fast|quickly|easily)\b/gi,
    ],
    explanation:
      "Promises of guaranteed or unusually high pay for little work are used to lure candidates into scams.",
    recommendation:
      "Compare the pay with similar roles on trusted job portals. If it sounds too good to be true, it probably is.",
  },
  {
    id: "whatsapp-only",
    name: "WhatsApp-only recruitment",
    points: 10,
    patterns: [
      // "contact us only on WhatsApp", "message me via WhatsApp"
      /\b(?:contact|message|text|reach|ping)\s+(?:us\s+|me\s+)?(?:only\s+)?(?:on|via|through)\s+whats\s?app\b/gi,
      // "only on WhatsApp"
      /\bonly\s+(?:on|via|through)\s+whats\s?app\b/gi,
      // "WhatsApp us", "WhatsApp only"
      /\bwhats\s?app\s+(?:only|us|me)\b/gi,
      // "interview will be on WhatsApp"
      /\b(?:interview|chat|communication)\s+(?:will\s+be\s+)?(?:on|via|over|through)\s+whats\s?app\b/gi,
    ],
    explanation:
      "Recruiting only through WhatsApp avoids official company email and makes the recruiter hard to trace.",
    recommendation:
      "Ask for communication through an official company email address and verify it on the company website.",
  },
  {
    id: "vendor-purchase",
    name: "Required purchase from a specific vendor",
    points: 20,
    patterns: [
      // "buy a laptop from our approved vendor", "purchase the starter kit from our store"
      /\b(?:buy|purchase|order)\s+(?:a\s+|an\s+|the\s+|your\s+)?(?:\w+\s+)?(?:laptops?|equipment|kits?|devices?|software|tools?|materials?|phones?|computers?|headsets?)\s+(?:only\s+)?from\s+(?:our\s+|the\s+|a\s+|an\s+|this\s+)?(?:\w+\s+)?(?:vendors?|suppliers?|stores?|shops?|partners?|websites?|dealers?|sellers?)\b/gi,
      // "you must purchase ... from"
      /\b(?:must|need\s+to|required\s+to|have\s+to)\s+(?:buy|purchase)\b[^.!?\n]{0,60}?\bfrom\b/gi,
    ],
    explanation:
      "Being told to buy equipment from a particular seller is a common trick: the 'vendor' is often the scammer.",
    recommendation:
      "Do not buy equipment for a job from a seller chosen by the recruiter. Genuine employers provide work equipment.",
  },
];

// Words that turn a phrase into a negative statement,
// e.g. "We NEVER charge registration fees", "Do NOT share your OTP".
const NEGATION_WORDS =
  /\b(?:never|not|no|don't|dont|do\s+not|won't|will\s+not|doesn't|does\s+not|cannot|can't|without|zero)\b/i;

// How many words before a match we look at for a negation word.
const NEGATION_WINDOW_WORDS = 6;

// Where a clause ends: punctuation, a new line, or a contrast word.
// "We never charge fees BUT pay a registration fee" -> two clauses, so the
// "never" in the first clause does not hide the request in the second.
const CLAUSE_BOUNDARY =
  /[.!?;,\n]|\b(?:but|however|although|though|yet|whereas|instead|except)\b/gi;

// Sentence boundaries only (used for the onboarding context check).
const SENTENCE_BOUNDARY = /[.!?\n]/g;

/** Index just after the last boundary before `index` (0 if none). */
function lastBoundaryBefore(text, index, boundaryPattern) {
  let start = 0;
  for (const match of text.slice(0, index).matchAll(boundaryPattern)) {
    start = match.index + match[0].length;
  }
  return start;
}

/** Index of the first boundary at or after `index` (text length if none). */
function firstBoundaryAfter(text, index, boundaryPattern) {
  const pattern = new RegExp(boundaryPattern.source, "gi");
  pattern.lastIndex = index;
  const match = pattern.exec(text);
  return match ? match.index : text.length;
}

/** The clause (between boundaries) that contains text[start..end]. */
function getClause(text, start, end, boundaryPattern = CLAUSE_BOUNDARY) {
  const clauseStart = lastBoundaryBefore(text, start, boundaryPattern);
  const clauseEnd = firstBoundaryAfter(text, end, boundaryPattern);
  return text.slice(clauseStart, clauseEnd);
}

/**
 * Returns true when the words just before the match negate it.
 * We only look inside the same clause: we stop at . ! ? ; , a new line, or a
 * contrast word such as "but" or "however". So "Do not delay, pay the
 * registration fee" and "We never charge fees but pay a registration fee"
 * are still counted.
 */
export function isNegated(text, matchIndex) {
  const clauseStart = lastBoundaryBefore(text, matchIndex, CLAUSE_BOUNDARY);
  const clause = text.slice(clauseStart, matchIndex);
  const lastWords = clause.trim().split(/\s+/).slice(-NEGATION_WINDOW_WORDS).join(" ");

  return NEGATION_WORDS.test(lastWords);
}

// Safety advice or educational text describes what OTHER people do:
// "Scammers often ask for registration fees", "Beware of fake recruiters asking for your OTP",
// "Requests for UPI payments are a common scam".
const ADVISORY_CONTEXT =
  /\b(?:scammers?|fraudsters?|cyber\s*criminals?|criminals|fake\s+(?:recruiters?|companies|employers?|agents?|job\s+offers?|offers?|hr)|fraudulent\s+(?:recruiters?|companies|employers?|offers?)|beware\s+of|be\s+(?:careful|cautious|wary)\s+(?:of|about|with)|watch\s+out\s+for|(?:is|are)\s+(?:an?\s+)?(?:common\s+|typical\s+|classic\s+)?(?:signs?\s+of\s+(?:an?\s+)?)?(?:scams?|frauds?)(?![\w-])|(?:common|typical|classic)\s+(?:scams?|frauds?|tricks?))/i;

/**
 * True when the clause around a match is safety advice or educational text,
 * not an actual request.
 */
export function isAdvisoryContext(text, matchIndex, matchEnd) {
  return ADVISORY_CONTEXT.test(getClause(text, matchIndex, matchEnd));
}

/**
 * Finds the first match of a rule that is NOT negated and NOT safety advice.
 * Returns the matched phrase (as written in the original text) or null.
 */
// Ignore invisible separators and full-width ASCII during matching.
// Keep original offsets so the UI highlights exactly what the user pasted.
function normalizeForMatching(text) {
  const offsets = [];
  let clean = "";
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (/[\u200B-\u200D\u2060\uFEFF]/.test(text[i])) continue;
    offsets.push(i);
    clean += code >= 0xFF01 && code <= 0xFF5E ? String.fromCharCode(code - 0xFEE0) : text[i];
  }
  offsets.push(text.length);
  return { clean, offsets };
}

function findRuleMatch(original, rule, { clean: text, offsets }) {
  for (const pattern of rule.patterns) {
    for (const match of text.matchAll(pattern)) {
      const start = match.index;
      const end = start + match[0].length;

      if (isNegated(text, start)) continue;
      if (isAdvisoryContext(text, start, end)) continue;
      if (rule.skipIfSentence && rule.skipIfSentence.test(getClause(text, start, end, SENTENCE_BOUNDARY))) {
        continue;
      }
      if (rule.skipIfClause && rule.skipIfClause.test(getClause(text, start, end))) {
        continue;
      }
      return original.slice(offsets[start], offsets[end]).trim();
    }
  }
  return null;
}

/**
 * Turns a score (0-100) into a risk level.
 */
export function getRiskLevel(score) {
  if (score >= 60) return "High Risk";
  if (score >= 30) return "Moderate Risk";
  return "Low Risk";
}

/**
 * Main function: analyzes a job description and returns the risk report.
 *
 * @param {string} text - the recruitment message / job description
 * @returns {{ score: number, riskLevel: string, warnings: object[], recommendations: string[], disclaimer: string }}
 */
export function analyzeJobOffer(text) {
  const safeText = typeof text === "string" ? text : "";
  const normalized = normalizeForMatching(safeText);
  const warnings = [];

  for (const rule of RULES) {
    const matchedPhrase = findRuleMatch(safeText, rule, normalized);

    // Each rule is added at most once.
    if (matchedPhrase) {
      warnings.push({
        rule: rule.name,
        matchedPhrase,
        points: rule.points,
        explanation: rule.explanation,
        recommendation: rule.recommendation,
      });
    }
  }

  const totalPoints = warnings.reduce((sum, warning) => sum + warning.points, 0);
  const score = Math.min(MAX_SCORE, totalPoints);

  // Specific advice first, then the general tips. A Set removes duplicates.
  const recommendations = [
    ...new Set([...warnings.map((warning) => warning.recommendation), ...GENERAL_RECOMMENDATIONS]),
  ];

  return {
    score,
    riskLevel: getRiskLevel(score),
    warnings,
    recommendations,
    disclaimer: DISCLAIMER,
  };
}

/* ======================================================================
 * Scoring version 2: the eight rules above PLUS the rules below,
 * with overlap groups so one request is not counted twice.
 * ====================================================================== */

export const SCORING_VERSION = 2;

// Indian and general amount formats: "₹ 5,000", "Rs. 5000/-", "INR 5k", "2 lakh", "5,00,000 rupees"
const AMOUNT =
  "(?:(?:rs\\.?|inr|₹|\\$)\\s?\\d[\\d,]*(?:\\.\\d+)?(?:\\s?(?:k|lakhs?|lacs?))?(?:\\s*\\/-)?|\\d[\\d,]*(?:\\.\\d+)?\\s?(?:rupees|lakhs?|lacs?)|\\d[\\d,]*\\s*\\/-)";

const IDENTITY_DOCUMENTS =
  "(?:aadhaa?r(?:\\s+card)?(?:\\s+(?:number|copy|details))?|pan\\s+(?:card|number|details)|pan(?=\\s+and|\\s*,|\\s*&)|passport(?:\\s+(?:copy|number|details))?|bank\\s+(?:account|a\\/c)(?:\\s+(?:number|no\\.?|details))?|account\\s+(?:number|details)|ifsc(?:\\s+code)?|cancell?ed\\s+cheque|(?:debit|atm|credit)\\s+card(?:\\s+(?:number|details))?|identity\\s+(?:documents?|proofs?)|id\\s+proofs?)";

const REMOTE_ACCESS_APPS =
  "(?:any\\s?desk|team\\s?viewer|quick\\s?support|rust\\s?desk|ultra\\s?viewer|supremo|air\\s?droid|ammyy(?:\\s+admin)?|chrome\\s+remote\\s+desktop|remote\\s+(?:desktop|access|control)\\s+(?:app|application|software|tool)|screen[-\\s]?shar(?:e|ing)\\s+(?:app|application|software))";

const MINIMAL_WORK =
  "(?:(?:just|only)\\s+\\d+\\s*(?:-\\s*\\d+\\s*)?(?:hours?|hrs?|minutes?|mins?)|from\\s+(?:your\\s+)?(?:home|mobile|phone)|(?:liking|sharing|rating|reviewing|watching)\\s+(?:\\w+\\s+)?(?:videos?|posts?|products?|hotels?|reviews?|pages?|ads?)|simple\\s+(?:\\w+\\s+)?tasks?|copy[-\\s]?paste|no\\s+(?:experience|skills?|qualifications?)\\s+(?:needed|required))";

const ONBOARDING_CONTEXT =
  /\b(?:(?:on|after|upon)\s+(?:your\s+)?(?:joining|onboarding)|at\s+the\s+time\s+of\s+(?:joining|onboarding)|during\s+(?:the\s+)?onboarding|joining\s+(?:day|date|formalities)|first\s+(?:day|week)\s+(?:of|at)|after\s+(?:you\s+)?(?:accept|sign)(?:ing)?\s+(?:the\s+|your\s+)?offer|after\s+(?:the\s+)?offer\s+acceptance|for\s+payroll|onboarding\s+(?:process|portal|formalities|documents))\b/i;

const rx = (source) => new RegExp(source, "gi");

export const ADDITIONAL_RULES = [
  {
    id: "payment-method",
    name: "Payment through UPI, QR code, gift card or cryptocurrency",
    points: 30,
    group: "payment",
    patterns: [
      // "pay ₹999 via UPI", "transfer the amount through PhonePe", "deposit using Bitcoin"
      rx(
        "\\b(?:pay|send|transfer|deposit|remit)\\b(?:rs\\.|[^.!?;\\n]){0,60}?\\b(?:via|through|using|by|on|with|in|to\\s+(?:this|our|the|my)\\s+)\\s*(?:(?:the|our|this|my|given)\\s+)?(?:upi(?:\\s+id)?|qr\\s*code|google\\s*pay|g\\s?pay|phone\\s?pe|paytm|bhim|(?:amazon\\s+|google\\s+play\\s+|flipkart\\s+|steam\\s+)?gift\\s*cards?|e-?vouchers?|bitcoins?|btc|usdt|crypto(?:currency)?|ethereum)\\b"
      ),
      // "scan the QR code and pay ₹500"
      rx("\\bscan\\s+(?:the\\s+|this\\s+|our\\s+|below\\s+)?qr(?:\\s*code)?\\b(?:rs\\.|[^.!?;\\n]){0,40}?\\b(?:pay|payment|fees?|amount|transfer)\\b"),
      // "UPI ID for payment", "QR code to pay the fee"
      rx("\\b(?:upi\\s+id|qr\\s*code)\\s+(?:for|to\\s+(?:pay|make))\\s+(?:the\\s+)?(?:payment|fees?|amount|registration|deposit)"),
      // "buy an Amazon gift card", "send us Google Play gift cards"
      rx("\\b(?:buy|purchase|send)\\s+(?:us\\s+|me\\s+)?(?:an?\\s+)?(?:amazon\\s+|google\\s+play\\s+|flipkart\\s+|steam\\s+|itunes\\s+)?(?:gift\\s*cards?|e-?vouchers?)\\b"),
    ],
    // "We pay your stipend via UPI" is the employer paying YOU: not flagged.
    skipIfClause: /\b(?:stipends?|salary|salaries|reimburse\w*|(?:we|company)\s+(?:will\s+)?(?:pay|send|transfer)\s+(?:you|your))\b/i,
    explanation:
      "Recruiters asking for money through UPI, QR codes, gift cards or cryptocurrency is a common scam pattern: these payments are instant and hard to reverse.",
    recommendation:
      "Do not send money by UPI, QR code, gift card or cryptocurrency to get a job. Genuine employers do not charge candidates.",
  },
  {
    id: "identity-documents",
    name: "Premature request for identity or bank documents",
    points: 25,
    group: "identity",
    patterns: [
      // "send your Aadhaar and PAN", "share bank account details", "upload a copy of your passport"
      rx(
        `\\b(?:send|share|provide|submit|upload|forward|give|whatsapp|e-?mail|mail)\\s+(?:us\\s+|me\\s+)?(?:a\\s+|the\\s+)?(?:(?:scanned\\s+|clear\\s+)?(?:cop(?:y|ies)|photos?|scans?|images?)\\s+of\\s+)?(?:your\\s+|the\\s+)?(?:\\w+\\s+)?${IDENTITY_DOCUMENTS}`
      ),
      // "Aadhaar and PAN are required to confirm your selection"
      rx(`\\b${IDENTITY_DOCUMENTS}\\b(?:rs\\.|[^.!?;\\n]){0,40}?\\b(?:required|needed|mandatory)\\s+(?:to|for|before)\\b`),
    ],
    // Not "premature" when the same sentence places it at onboarding / joining.
    skipIfSentence: ONBOARDING_CONTEXT,
    explanation:
      "Asking for Aadhaar, PAN, bank or identity documents before a proper selection process can lead to identity theft or bank fraud. Genuine employers usually collect them during onboarding.",
    recommendation:
      "Share identity or bank documents only after you have verified the employer and accepted a written offer, through the company's HR process.",
  },
  {
    id: "disguised-fees",
    name: "Disguised or refundable charges",
    points: 35,
    group: "payment",
    patterns: [
      // "refundable training charges", "fully refundable deposit"
      rx("\\b(?:fully\\s+)?refundable\\s+(?:\\w+\\s+){0,2}?(?:charges?|fees?|amount|deposit|payment)\\b"),
      // "laptop deposit", "kit charges", "caution deposit"
      rx("\\b(?:laptop|equipment|device|kit|uniform|asset|caution)\\s+(?:deposit|charges?|fees?)\\b"),
      // "ID card charges", "background verification fee", "offer letter charges"
      rx("\\b(?:id\\s+card|joining\\s+kit|starter\\s+kit|training\\s+kit|background\\s+(?:verification|check)|police\\s+verification|document\\s+verification|certificate|courier|insurance|offer\\s+letter|appointment\\s+letter)\\s+(?:charges?|fees?|cost)\\b"),
      // "pay Rs 2,500 for training", "deposit ₹1,000 as verification"
      rx(
        `\\b(?:pay|deposit|transfer)\\s+(?:a\\s+|the\\s+)?(?:small\\s+|nominal\\s+|one[-\\s]time\\s+)?(?:amount\\s+of\\s+)?${AMOUNT}\\s+(?:as\\s+|for\\s+(?:the\\s+|your\\s+)?|towards\\s+(?:the\\s+)?)(?:\\w+\\s+)?(?:training|onboarding|verification|registration|deposit|kit|id\\s+card|offer\\s+letter|processing|joining)\\b`
      ),
      // "₹2,000 (fully refundable)"
      rx(`${AMOUNT}\\s*\\(?\\s*(?:is\\s+)?(?:fully\\s+|100%\\s+)?refundable\\b`),
    ],
    explanation:
      "Calling a payment 'refundable', a 'deposit' or a 'verification charge' does not make it safe. Fake recruiters use these labels so a fee seems normal.",
    recommendation:
      "Do not pay deposits or charges for training, verification, equipment or documents. Genuine employers cover these costs.",
  },
  {
    id: "remote-access",
    name: "Request to install remote-access software",
    points: 30,
    group: "device",
    patterns: [
      // "install AnyDesk", "download TeamViewer QuickSupport"
      rx(`\\b(?:install|download|open|run|use|set\\s*up)\\s+(?:the\\s+|an?\\s+)?(?:\\w+\\s+){0,2}?${REMOTE_ACCESS_APPS}`),
      // "share your AnyDesk code"
      rx(`\\b(?:share|send|give)\\s+(?:us\\s+|me\\s+)?(?:your\\s+|the\\s+)?${REMOTE_ACCESS_APPS}\\s+(?:code|id|address|number)\\b`),
    ],
    explanation:
      "Remote-access apps such as AnyDesk or TeamViewer let someone else control your phone or computer, including your banking apps. Recruiters do not need this.",
    recommendation:
      "Never install remote-access apps at a recruiter's request. If you already did, uninstall it and check your bank accounts.",
  },
  {
    id: "minimal-work-earnings",
    name: "Unrealistic earnings for minimal work",
    points: 20,
    group: "income",
    patterns: [
      // "earn ₹3,000 daily working only 1 hour", "earn Rs 50,000 per week from home"
      rx(`\\b(?:earn|make|get\\s+paid|income\\s+of)\\s+(?:up\\s+to\\s+)?${AMOUNT}(?:rs\\.|[^.!?;\\n]){0,60}?${MINIMAL_WORK}`),
      // "just 1 hour a day and earn ₹2,000", "liking videos ... earn Rs 500"
      rx(`${MINIMAL_WORK}(?:rs\\.|[^.!?;\\n]){0,60}?\\b(?:earn|make|get\\s+paid|income)\\b(?:rs\\.|[^.!?;\\n]){0,20}?${AMOUNT}`),
    ],
    explanation:
      "High pay for very little work, such as liking videos or a few minutes a day, is a common lure for task scams that later ask for money.",
    recommendation:
      "Be very cautious of 'easy money' tasks. Compare the pay and workload with similar roles on trusted job portals.",
  },
];

// Rules found by link and domain analysis instead of text patterns.
export const SPECIAL_RULES = {
  "suspicious-links": {
    id: "suspicious-links",
    name: "Suspicious or misleading link",
    points: 15,
    group: "links",
    explanation:
      "The link hides or disguises where it really goes (a link shortener, a raw IP address, an encoded look-alike name, a username before the address, or a company name used in someone else's domain).",
    recommendation:
      "Do not open the link. Type the company's address yourself, or find it through a search engine.",
  },
  "domain-mismatch": {
    id: "domain-mismatch",
    name: "Contact domain inconsistent with company website",
    points: 20,
    group: "impersonation",
    explanation:
      "The recruiter's email domain does not match the company website you entered. This can mean someone is impersonating the company, though some companies also recruit through agencies or parent-company domains.",
    recommendation:
      "Contact the company through the website you trust and ask them to confirm the recruiter and the offer.",
  },
};

// Overlap groups: rules in the same group describe the same request, so only
// the strongest one is counted. Other rules are their own group.
const GROUP_OF = {
  "upfront-fees": "payment",
  "unrealistic-income": "income",
};

export function getRuleGroup(rule) {
  return rule.group || GROUP_OF[rule.id] || rule.id;
}

const LINK_ISSUE_TEXT = {
  shortener: "link shortener",
  "ip-address": "raw IP address",
  punycode: "encoded look-alike domain",
  credentials: "text before an @ in the address",
  "misleading-subdomain": "company name in someone else's domain",
};

/**
 * Finds the first suspicious link written in the message.
 */
function findSuspiciousLinkPhrase(text, companyName) {
  for (const link of extractLinks(text)) {
    const issues = getLinkIssues(link, companyName).filter((issue) => WARNING_LINK_ISSUES.has(issue));
    if (issues.length > 0) {
      return { matchedPhrase: link.text, detail: issues.map((issue) => LINK_ISSUE_TEXT[issue]).join(", ") };
    }
  }
  return null;
}

/**
 * Scoring version 2: suspicious content score (0-100).
 *
 * @param {string} text - the recruitment message
 * @param {object} [options]
 * @param {string} [options.companyName] - used to spot misleading links
 * @param {{ruleId: string, matchedPhrase?: string, detail?: string}[]} [options.extraFindings]
 *        findings from sender/URL analysis ("suspicious-links", "domain-mismatch")
 * @returns {{ score, warnings, recommendations, disclaimer }}
 */
export function analyzeSuspiciousContent(text, options = {}) {
  const safeText = typeof text === "string" ? text : "";
  const normalized = normalizeForMatching(safeText);
  const { companyName = "", extraFindings = [] } = options;

  // 1. Every rule that matched, in rule order
  const found = [];
  for (const rule of [...RULES, ...ADDITIONAL_RULES]) {
    const matchedPhrase = findRuleMatch(safeText, rule, normalized);
    if (matchedPhrase) found.push({ rule, matchedPhrase, detail: "" });
  }

  const link = findSuspiciousLinkPhrase(safeText, companyName);
  if (link) found.push({ rule: SPECIAL_RULES["suspicious-links"], ...link });

  for (const finding of extraFindings) {
    const baseRule = SPECIAL_RULES[finding.ruleId];
    // Replace the generic mismatch weight rather than double counting.
    const rule = finding.ruleId === "domain-mismatch" && finding.hiringImitation
      ? { ...baseRule, points: 35, name: "Recruitment-themed lookalike sender domain" }
      : baseRule;
    if (!rule || found.some((item) => item.rule.id === rule.id)) continue;
    found.push({ rule, matchedPhrase: finding.matchedPhrase || "", detail: finding.detail || "" });
  }

  // 2. In each overlap group only the highest-weighted rule counts
  const countedByGroup = new Map();
  for (const item of found) {
    const group = getRuleGroup(item.rule);
    const current = countedByGroup.get(group);
    if (!current || item.rule.points > current.rule.points) countedByGroup.set(group, item);
  }

  const warnings = found.map((item) => {
    const counted = countedByGroup.get(getRuleGroup(item.rule)) === item;
    return {
      rule: item.rule.name,
      matchedPhrase: item.matchedPhrase,
      points: counted ? item.rule.points : 0,
      counted,
      countedUnder: counted ? "" : countedByGroup.get(getRuleGroup(item.rule)).rule.name,
      detail: item.detail,
      explanation: item.rule.explanation,
      recommendation: item.rule.recommendation,
    };
  });

  const total = warnings.reduce((sum, warning) => sum + warning.points, 0);
  const score = Math.min(MAX_SCORE, total);

  const recommendations = [
    ...new Set([...warnings.map((warning) => warning.recommendation), ...GENERAL_RECOMMENDATIONS]),
  ];

  return { score, warnings, recommendations, disclaimer: DISCLAIMER };
}
