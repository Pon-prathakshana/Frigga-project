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

/**
 * Returns true when the words just before the match negate it.
 * We only look inside the same sentence or clause (stopping at . ! ? ; , or a new line),
 * so "Do not delay, pay the registration fee" is still counted.
 */
export function isNegated(text, matchIndex) {
  const textBefore = text.slice(0, matchIndex);

  // Find where the current sentence/clause starts.
  const clauseStart = Math.max(
    textBefore.lastIndexOf("."),
    textBefore.lastIndexOf("!"),
    textBefore.lastIndexOf("?"),
    textBefore.lastIndexOf(";"),
    textBefore.lastIndexOf(","),
    textBefore.lastIndexOf("\n")
  );

  const clause = textBefore.slice(clauseStart + 1);
  const lastWords = clause.trim().split(/\s+/).slice(-NEGATION_WINDOW_WORDS).join(" ");

  return NEGATION_WORDS.test(lastWords);
}

/**
 * Finds the first match of a rule that is NOT negated.
 * Returns the matched phrase (as written in the original text) or null.
 */
function findRuleMatch(text, rule) {
  for (const pattern of rule.patterns) {
    for (const match of text.matchAll(pattern)) {
      if (!isNegated(text, match.index)) {
        return match[0].trim();
      }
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
  const warnings = [];

  for (const rule of RULES) {
    const matchedPhrase = findRuleMatch(safeText, rule);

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
