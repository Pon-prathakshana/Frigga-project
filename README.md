# ScamSense — Fake Job Offer Risk Analyzer

**Verify before you trust.**

ScamSense is an explainable job offer risk analyzer built with the MERN stack (MongoDB,
Express, React, Node.js). Paste a recruitment message, and optionally the recruiter's
email and the company website, and ScamSense checks it against fifteen weighted warning
signs and a Recruitment Transparency Check. It shows an overall risk score from 0 to 100
with its breakdown (suspicious content + missing information), highlights the suspicious
phrases, and explains each warning with a recommended action. Results are saved to a
local history and summarised on a dashboard.

> **Disclaimer:** ScamSense is a heuristic, rule-based risk assessment tool. It analyses the
> wording of a message and the structure of the addresses you enter, entirely offline. It
> **cannot confirm or rule out fraud**, and it never verifies an employer, email address
> or website. A score of 0 means no known risk indicators were detected, not that an offer
> is safe. Always verify a company and its offer through official channels before sharing
> personal details or money.

---

## Table of contents

1. [Overview and problem statement](#overview-and-problem-statement)
2. [Key features](#key-features)
3. [Technology stack](#technology-stack)
4. [Architecture](#architecture)
5. [Project structure](#project-structure)
6. [Detection algorithm](#detection-algorithm)
7. [REST API](#rest-api)
8. [Database schema and data privacy](#database-schema-and-data-privacy)
9. [Security](#security)
10. [Installation and setup](#installation-and-setup)
11. [Screenshots](#screenshots)
12. [Testing](#testing)
13. [Evaluation on a synthetic dataset](#evaluation-on-a-synthetic-dataset)
14. [AI-assisted development with Code0](#ai-assisted-development-with-code0)
15. [Known limitations](#known-limitations)
16. [Future enhancements](#future-enhancements)
17. [Author](#author)

---

## Overview and problem statement

Fake job offers are a common way to target students and early-career job seekers. These
messages usually follow recognisable patterns:

- asking for a "registration fee" or "security deposit"
- requesting an OTP or banking PIN
- promising guaranteed selection without an interview
- pressuring the candidate to pay immediately

ScamSense makes those patterns visible. Its results are **explainable**: every point in
the score comes from a named rule, a quoted phrase from the message, an explanation, and
a recommended action. A user can see *why* an offer looks risky instead of trusting an
unexplained score.

## Key features

**Analyze Offer**
- Form with optional company name, job title, **recruiter email** and **company
  website**, and a required job description. The email and website are checked for format
  in the browser and on the server.
- A 10,000-character limit with a live character counter.
- **Load Sample Offer** button with a fictional suspicious offer, for demonstration.
- Circular risk gauge (overall score out of 100) and a colour-coded risk level with an
  icon and text label.
- **Analysis breakdown:** the overall score, the suspicious content score and the
  transparency penalty side by side, with the formula and a note that the penalty means
  uncertainty, not fraud.
- **Email and URL observations:** the domains compared, and fixed-text observations such
  as "personal email address", "domains differ" or "link shortener". Nothing is fetched or
  visited.
- Warnings that overlap (for example a fee paid by UPI) are listed, but only the highest is
  counted; the others are marked **Already counted (0 points)**.
- The submitted text, with suspicious phrases highlighted using plain React elements (no
  `dangerouslySetInnerHTML`).
- A warning card for each detected rule: matched phrase, points, explanation and
  recommended action.
- Safety recommendations and the backend disclaimer.
- When nothing is found, the result says **"No known risk indicators detected"** and
  explains that this does not mean the offer or employer is verified or safe.
- **Recruitment Transparency Check:** reports whether the company, a named recruiter,
  contact details and a company website are given, with the points each missing item adds
  (see [below](#recruitment-transparency-check)).
- A **Sample Content** badge when a message says it is fictional or a sample.
- Client-side validation, and duplicate-submission protection while a request is in
  progress.

**Dashboard**
- Total, High, Moderate and Low risk counts from MongoDB.
- Risk distribution donut chart (Recharts) and the average risk score.
- The five most recent analyses with a **View** action.
- Recruitment safety tips.
- Empty state when no analyses exist.

**History**
- All saved analyses, newest first.
- Search by company name or job title, and filter by risk level.
- Details dialog for any saved analysis, including the breakdown and observations for
  version 2 records. Older (version 1) records are shown as saved, with a note.
- Delete with a confirmation dialog and a success notification; the list updates right
  away.

**General**
- Responsive layout:
  - Desktop: fixed navy sidebar.
  - Tablet and mobile: a collapsible navigation drawer.
- Keyboard accessible:
  - skip-to-content link
  - visible focus outlines
  - native `<dialog>` modals (focus kept inside, closed with Escape)
- Loading, empty and error states, including a clear message when the backend is not
  reachable.
- Privacy by design: the original job description is never stored, and sensitive values
  are redacted before saving (see [Data privacy](#data-privacy-measures)).

## Technology stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Frontend | React | 19.3 | User interface |
| Frontend | Vite | 8.4 | Development server, `/api` proxy and production build |
| Frontend | Tailwind CSS (`@tailwindcss/vite`) | 4.3 | Styling, responsive layout, container queries |
| Frontend | React Router DOM | 7.18 | Client-side routing (`/`, `/analyze`, `/history`) |
| Frontend | Lucide React | 1.91 | Icons |
| Frontend | Recharts | 3.11 | Risk distribution donut chart |
| Backend | Node.js | developed on v24 | JavaScript runtime (ES modules) |
| Backend | Express | 5.3 | REST API |
| Backend | Mongoose | 9.13 | MongoDB object modelling and validation |
| Backend | cors | 2.8 | Cross-origin requests from the React dev server (allow-list) |
| Backend | helmet | 9.0 | Security headers |
| Backend | express-rate-limit | 8.7 | Rate limit on `POST /api/analyze` |
| Backend | dotenv | 18.0 | Loads `server/.env` |
| Backend | nodemon (dev) | 3.1 | Restarts the API on file changes |
| Database | MongoDB | local Community Server | Stores analysis history |
| Testing | `node:test` + `node:assert` | built into Node.js | Backend and frontend unit and integration tests |

No extra test framework is installed; all tests use Node.js's built-in test runner.

## Architecture

```mermaid
flowchart LR
    U[User in browser] --> R[React app - Vite dev server :5173]
    R -->|fetch /api requests| P[Vite proxy]
    P --> E[Express API 127.0.0.1:5000]

    subgraph Backend [Node.js and Express]
        E --> S[Helmet, CORS allow-list, 100 kb limit, rate limit]
        S --> RT[Routes]
        RT --> C[Controllers]
        C --> V[Strict input validation]
        C --> A[assessRisk]
        A --> D[Suspicious content - 15 weighted rules]
        A --> SA[Sender analysis - offline domain checks]
        A --> T[Transparency penalty - 0 to 35]
        C --> X[Redaction of sensitive values]
        C --> M[Mongoose Analysis model]
    end

    M --> DB[(MongoDB - scamsense database)]
```

**Request flow for `POST /api/analyze`:**
1. React sends the form data through the Vite proxy.
2. Helmet, CORS, the body-size limit and the analysis rate limit apply.
3. The controller validates the input strictly (`validateAnalysisInput`).
4. `assessRisk` runs the sender analysis (`analyzeSender`), the suspicious content
   rules (`analyzeSuspiciousContent`) and the Recruitment Transparency Check
   (`checkRecruitmentTransparency`), and adds the two scores.
5. Sensitive values in the matched phrases are redacted (`redactWarnings`).
6. The result summary is saved through the Mongoose `Analysis` model with
   `scoringVersion: 2`. The description, email, website and domains are not saved.
7. The full analysis is returned with its database `id`.

The Express app (`app.js`) is kept separate from server start-up (`server.js`).
`server.js` connects to MongoDB **before** Express starts listening. The integration tests
use the same app on a random port against a separate test database.

## Project structure

```
Frigga-project/
├── README.md
├── docs/
│   ├── TESTING.md                 # How to run and what is covered by the tests
│   └── AI_DEVELOPMENT.md          # How Code0 was used during development
├── screenshots/                   # Images used in this README
├── client/                        # React frontend (Vite)
│   ├── index.html
│   ├── vite.config.js             # React + Tailwind plugins, /api proxy to :5000
│   ├── package.json
│   ├── tests/
│   │   ├── highlightText.test.js
│   │   ├── filterAnalyses.test.js
│   │   └── senderAndBreakdown.test.js
│   └── src/
│       ├── main.jsx               # Router + toast provider
│       ├── App.jsx                # Routes, lazy-loaded pages
│       ├── index.css              # Tailwind theme (navy, page, primary colours)
│       ├── services/api.js        # Fetch-based API client and error handling
│       ├── pages/                 # DashboardPage, AnalyzePage, HistoryPage, NotFoundPage
│       ├── components/            # Card, StatCard, RiskBadge, RiskGauge, WarningCard,
│       │   │                      # AnalysisTable, AnalysisDetails, Modal, ConfirmDialog,
│       │   │                      # Toast, HighlightedText, RiskDistributionChart,
│       │   │                      # TransparencyCheck, SampleContentBadge,
│       │   │                      # ScoreBreakdown, SenderObservations, ...
│       │   └── layout/            # Layout (sidebar + mobile drawer), Sidebar
│       ├── utils/                 # riskLevels, formatDate, highlightText, filterAnalyses,
│       │                          # scoreBreakdown, validateSenderFields
│       └── data/                  # sampleOffer (fictional), safetyTips
└── server/                        # Express backend
    ├── server.js                  # Loads .env, connects to MongoDB, starts Express
    ├── app.js                     # Express app: middleware, routes, 404 and JSON errors
    ├── .env.example               # Example environment variables (no secrets)
    ├── package.json
    ├── config/db.js               # connectDB / disconnectDB (Mongoose)
    ├── models/Analysis.js         # Analysis schema
    ├── routes/                    # healthRoutes, analyzeRoutes, historyRoutes, dashboardRoutes
    ├── controllers/               # healthController, analyzeController,
    │                              # historyController, dashboardController
    ├── utils/
    │   ├── scamDetector.js        # Detection rules, negation, advice detection, overlap groups
    │   ├── transparencyCheck.js   # Recruitment Transparency Check + sample detection
    │   ├── senderAnalysis.js      # Recruiter email / company website comparison (offline)
    │   ├── domainUtils.js         # URL and email parsing, registrable domains, link issues
    │   ├── riskAssessment.js      # assessRisk: combines the parts into the overall score
    │   ├── validateAnalysisInput.js
    │   ├── redactSensitive.js
    │   └── logger.js              # Short, redacted error logs (no stack traces)
    ├── evaluation/
    │   ├── dataset.js             # 40 labelled synthetic messages
    │   ├── metrics.js             # Confusion matrix, precision, recall, F1
    │   └── runEvaluation.js       # npm run evaluate
    └── tests/                     # 12 test files (see Testing)
```

## Detection algorithm

The engine is in [`server/utils/scamDetector.js`](server/utils/scamDetector.js), and
[`server/utils/riskAssessment.js`](server/utils/riskAssessment.js) combines its parts. It
is purely rule-based: there is no machine learning, no external service and no network
access.

### Scoring (version 2)

```
suspicious content score = sum of counted rule points, capped at 100
transparency penalty     = sum of missing-information weights, capped at 35
overall score            = min(100, suspicious content score + transparency penalty)
```

| Overall score | Risk level |
|---|---|
| 0 – 29 | Low Risk |
| 30 – 59 | Moderate Risk |
| 60 – 100 | High Risk |

- The two parts are returned and stored separately (`suspiciousContentScore`,
  `transparencyPenalty`), so the result can be explained.
- **The transparency penalty means uncertainty, not fraud.** On its own it can reach at
  most 35 (Moderate Risk); it can never make a message High Risk by itself.
- **A score of 0 is never described as safe or verified.** It means no known risk
  indicators were detected.
- Sample-content detection is informational only and adds no points.

### The fifteen rules

Each rule has one or more case-insensitive regular expressions. Rules 1–8 are the
original rules and keep their weights. Amounts may be written as `Rs`, `Rs.`, `INR` or `₹`.

| # | Rule | Points | Group | Example phrases that match |
|---|---|---:|---|---|
| 1 | Upfront fees or deposits | 35 | payment | "registration fee", "processing charges", "security deposit", "pay Rs 500 to confirm" |
| 2 | Request for OTP, password or PIN | 35 | own | "share your OTP", "send us your bank PIN", "UPI PIN is mandatory" (a postal "pin code" is excluded) |
| 3 | No interview required | 20 | own | "no interview required", "without any interview", "direct selection" |
| 4 | Guaranteed job selection | 15 | own | "guaranteed job", "100% selection", "selection is guaranteed" |
| 5 | Urgent payment or pressure to act | 15 | own | "pay the fee immediately", "act now", "confirm within 24 hours", "only 3 seats left" |
| 6 | Unrealistic guaranteed income | 15 | income | "guaranteed income", "earn ₹5,000 per day", "easy money" |
| 7 | WhatsApp-only recruitment | 10 | own | "contact us only on WhatsApp", "WhatsApp us" |
| 8 | Required purchase from a specific vendor | 20 | own | "purchase the laptop from our approved vendor" |
| 9 | Payment through UPI, QR code, gift card or cryptocurrency | 30 | payment | "pay ₹999 via UPI", "Transfer Rs. 1,500/- through PhonePe", "scan the QR code and pay", "buy an Amazon gift card", "pay in USDT" |
| 10 | Premature request for identity or bank documents | 25 | identity | "send your Aadhaar and PAN to confirm your selection", "share your bank account details and IFSC", "upload your passport before the interview" |
| 11 | Disguised or refundable charges | 35 | payment | "refundable training charge", "laptop deposit", "ID card charges", "pay Rs 1,500 for background verification" |
| 12 | Suspicious or misleading link | 15 | links | link shorteners, raw IP addresses, punycode (`xn--`) domains, `user@host` style links, a company name inside someone else's domain |
| 13 | Request to install remote-access software | 30 | device | "install AnyDesk", "download TeamViewer QuickSupport", "share your AnyDesk code" |
| 14 | Unrealistic earnings for minimal work | 20 | income | "earn ₹3,000 daily working only 1 hour", "Rs 50,000 per week by liking videos" |
| 15 | Contact domain inconsistent with company website | 20 | impersonation | the recruiter email's registrable domain differs from the company website's, or looks like an imitation of it (only when both are available) |

Rules 12 and 15 come from the offline link and sender analysis rather than phrase lists.

### Avoiding double counting

1. For each rule, the engine finds the **first match that is not negated and not safety
   advice**. Each rule counts once, however often its phrases appear.
2. Rules in the same **group** describe the same underlying request. Within a group, only
   the highest-weighted matched rule is counted. The others are still shown, with
   `counted: false`, `points: 0` and `countedUnder` naming the rule that was counted.
   - Example: "pay the registration fee via UPI" matches rules 1 (35) and 9 (30); the
     suspicious content score is **35**, not 65.
3. The counted points are added and capped at 100.

The original 8-rule function `analyzeJobOffer()` is kept unchanged (version 1) with its
original tests.

### Negation, contrast words and safety advice

Statements such as *"We never charge registration fees"* or *"Never share your OTP"* are
safety advice, not warning signs. Before counting a match, `isNegated()`:

1. looks only at the **same clause**. A clause ends at `.` `!` `?` `;` `,`, a new line,
   or a contrast word: `but`, `however`, `although`, `though`, `yet`, `whereas`,
   `instead`, `except`;
2. takes up to **6 words immediately before** the match;
3. ignores the match if those words contain a negation: `never`, `not`, `no`, `don't`,
   `do not`, `won't`, `will not`, `doesn't`, `does not`, `cannot`, `can't`, `without`,
   `zero`.

Because contrast words end a clause, *"We never charge fees **but** pay a registration
fee"* and *"Do not share your OTP **but** send your password"* are both flagged.

A match is also ignored when its clause is **safety advice or educational text** that
describes what other people do: "scammers", "fraudsters", "fake recruiters", "beware of",
"be careful of", "is a common scam" and similar. For example, *"Scammers often ask for a
registration fee"* adds no points.

Two rules have extra context checks, to avoid flagging ordinary offers:
- **Identity documents** are not flagged when the sentence is about onboarding after an
  offer (for example "on your joining day, submit your PAN card for payroll").
- **UPI / gift card / crypto payments** are not flagged when the clause is about the
  company paying the candidate (stipend, salary, reimbursement).

Salary and stipend amounts on their own add no points.

### Sender and link analysis (offline)

[`server/utils/senderAnalysis.js`](server/utils/senderAnalysis.js) and
[`server/utils/domainUtils.js`](server/utils/domainUtils.js) look at the **text** of the
recruiter email, the company website and any links in the message. **Nothing is fetched,
visited or looked up.**

- Domains are reduced to their registrable domain with a built-in suffix list (for
  example `careers.acme.co.in` → `acme.co.in`).
- A **personal email address** (Gmail, Yahoo, Outlook and similar) is an informational
  observation only. It is **not** scored as fraud.
- When both an email and a website are available, matching registrable domains are
  reported as **consistent** (never "verified"); different or look-alike domains add rule
  15 (20 points).
- Link problems (shortener, IP address, punycode, credentials, misleading subdomain) add
  rule 12. An unusual top-level domain on its own is informational only.
- Observations are fixed text. The email, website and domains are shown in the live
  result but are **not stored**.

### Result returned for every analysis

- `scoringVersion` (2), `score`, `riskLevel`, `suspiciousContentScore`,
  `transparencyPenalty`, `scoreExplanation`
- `warnings[]`, each with `rule`, `matchedPhrase` (as written in the message), `points`,
  `counted`, `countedUnder`, `detail`, `explanation` and `recommendation`
- `recommendations[]`: the warnings' advice plus two general safety tips, without
  duplicates
- `transparency`, `senderAnalysis` (`observations`, `emailDomain`, `websiteDomain`) and
  `isSampleContent`
- `disclaimer`: states that the result is heuristic and cannot confirm or rule out fraud

### Recruitment Transparency Check

A message can contain none of the warning signs and still give the reader almost nothing
to verify: no company name, a "Regards, HR Team" signature and no contact details.
[`server/utils/transparencyCheck.js`](server/utils/transparencyCheck.js) reports what is
missing and turns it into the **transparency penalty**.

| Check | Weight | Passes when |
|---|---:|---|
| Company identity | 15 | The company name or website field is filled in, or the message names a company (a capitalised name with a suffix such as Pvt Ltd, Ltd, Inc, LLC, Technologies, Solutions, or a `Company:` label) |
| Identifiable recruiter | 5 | The message is signed by a named person ("Regards, Priya Sharma") or says "My name is ...". A generic signature such as "HR Team" does not count |
| Contact information | 10 | An email address or phone number is in the message, or a valid recruiter email is entered |
| Company website | 5 | A website is in the message or the form. Link shorteners and WhatsApp/Telegram links do not count |

- **Penalty** = the weights of the missing items, capped at **35**.
- **Context gate:** the penalty applies only when the text has enough recruitment
  context: at least **25 words** and at least **2 different recruitment terms** (offer,
  internship, job, interview, salary, stipend, joining, HR, PPO, ...). Otherwise the status
  is **Not Assessed** and the penalty is 0. Short fragments and unrelated text are not
  penalised.

| Missing items | Status |
|---|---|
| (not enough context) | Not Assessed |
| 0 | Information Available |
| 1 – 2 | Limited Information |
| 3 – 4 | Insufficient Information |

Each missing item adds a verification recommendation, followed by two general steps:
find the official careers page yourself, and ask for the offer terms (including any PPO
conditions) in writing.

- **The penalty reflects uncertainty, not fraud.** Congratulations, "you have been
  selected", hybrid internships and conditional pre-placement offers (PPOs) add **0
  content points**. A PPO message with no employer details scores 35 from the penalty
  alone; the same message with full details scores 0. Tests confirm both.
- **Every result carries a note** that information availability does not establish
  employer authenticity.
- **Only pass/fail results, points and fixed text are returned and stored.** The names,
  emails, URLs and phone numbers it finds are never kept.

**Sample Content.** `detectSampleContent()` recognises explicit disclaimers such as
"FICTIONAL SAMPLE", "not an actual offer" or "for demonstration purposes only". The result
then shows an informational **Sample Content** badge. It adds and removes no points. The
built-in demo sample ends with such a line, and it still scores 100.

## REST API

Base URL in development: `http://127.0.0.1:5000`. The React app reaches it through the
Vite proxy at `/api`. All responses are JSON with a `success` field.

| Method | Endpoint | Purpose | Example request |
|---|---|---|---|
| `GET` | `/api/health` | Check that the API is running | `curl http://127.0.0.1:5000/api/health` |
| `POST` | `/api/analyze` | Validate, analyze and save a job offer | `curl -X POST http://127.0.0.1:5000/api/analyze -H "Content-Type: application/json" -d '{"companyName":"Acme","jobTitle":"Intern","jobDescription":"Pay the registration fee and share your OTP."}'` |
| `GET` | `/api/history` | List all saved analyses, newest first | `curl http://127.0.0.1:5000/api/history` |
| `GET` | `/api/history/:id` | Get one saved analysis | `curl http://127.0.0.1:5000/api/history/<id>` |
| `DELETE` | `/api/history/:id` | Delete one saved analysis | `curl -X DELETE http://127.0.0.1:5000/api/history/<id>` |
| `GET` | `/api/dashboard/stats` | Totals per risk level and average score | `curl http://127.0.0.1:5000/api/dashboard/stats` |

### Request body for `POST /api/analyze`

| Field | Required | Rules |
|---|---|---|
| `jobDescription` | Yes | Text, not empty after trimming, at most 10,000 characters. Line breaks and tabs allowed; other control characters rejected |
| `companyName` | No | Text, at most 200 characters, single line |
| `jobTitle` | No | Text, at most 200 characters, single line |
| `recruiterEmail` | No | A valid email address, at most 254 characters |
| `companyWebsite` | No | A valid `http`/`https` address or bare domain, at most 200 characters. It is never fetched |

The body must be a JSON object. Arrays, nested objects, non-text values and **unknown
fields** are rejected with 400.

### Example responses

`POST /api/analyze` → **200**
```json
{
  "success": true,
  "data": {
    "id": "6650f1c2a1b2c3d4e5f60718",
    "companyName": "Acme",
    "jobTitle": "Intern",
    "scoringVersion": 2,
    "score": 85,
    "riskLevel": "High Risk",
    "suspiciousContentScore": 70,
    "transparencyPenalty": 15,
    "scoreExplanation": "Overall score = suspicious content score + transparency penalty (maximum 100). ...",
    "warnings": [
      {
        "rule": "Upfront fees or deposits",
        "matchedPhrase": "registration fee",
        "points": 35,
        "counted": true,
        "countedUnder": "",
        "detail": "",
        "explanation": "Asking candidates to pay registration, processing or deposit fees is one of the most common signs of a fake job offer.",
        "recommendation": "Do not pay any fee or deposit. Real employers pay you, not the other way around."
      }
    ],
    "recommendations": ["..."],
    "disclaimer": "This result is based on heuristic, rule-based checks of the text only. ...",
    "transparency": {
      "status": "Limited Information",
      "assessed": true,
      "penalty": 15,
      "checks": [
        { "id": "companyName", "label": "Company identity", "passed": true, "weight": 15, "points": 0, "detail": "..." }
      ],
      "recommendations": ["..."],
      "note": "Information availability does not establish employer authenticity. ..."
    },
    "senderAnalysis": {
      "observations": [{ "code": "not-provided", "severity": "info", "message": "..." }],
      "emailDomain": null,
      "websiteDomain": null
    },
    "isSampleContent": false,
    "createdAt": "2026-12-13T08:30:00.000Z"
  }
}
```
(Values and lists are shortened here.)

`GET /api/history` → **200**
`{ "success": true, "count": 2, "data": [ { "id", "companyName", "jobTitle", "scoringVersion", "riskScore", "riskLevel", "suspiciousContentScore", "transparencyPenalty", "warnings", "recommendations", "disclaimer", "transparency", "senderAnalysis", "isSampleContent", "createdAt", "updatedAt" } ] }`

Stored records never contain `emailDomain` or `websiteDomain`. Records saved before
version 2 are returned with `"scoringVersion": 1` and `null` for the version 2 fields, and
records saved before the transparency check existed have `"transparency": null`. They are
**not recalculated**.

`GET /api/dashboard/stats` → **200**
`{ "success": true, "data": { "totalAnalyses": 4, "highRiskCount": 2, "moderateRiskCount": 1, "lowRiskCount": 1, "averageRiskScore": 58.8 } }`

> The analyze response calls the score `score`, while stored records (history) call it
> `riskScore`. The frontend API service converts both to `riskScore`.

### Status codes

| Code | When |
|---|---|
| 200 | Success |
| 400 | Validation failed (`{ success: false, message: "Validation failed", errors: [...] }`), invalid analysis ID, or malformed JSON |
| 404 | Analysis not found, or unknown route |
| 413 | Request body larger than 100 kb |
| 429 | Too many `POST /api/analyze` requests (default: more than 20 per minute per IP) |
| 500 | Unexpected server or database error (JSON message, no stack trace) |

## Database schema and data privacy

### `Analysis` model ([`server/models/Analysis.js`](server/models/Analysis.js))

Collection: `analyses` in the `scamsense` database.

| Field | Type | Validation |
|---|---|---|
| `companyName` | String | trimmed, max 200, default `""` |
| `jobTitle` | String | trimmed, max 200, default `""` |
| `scoringVersion` | Number | optional, **no default**; `2` for new records. A missing value means version 1 |
| `riskScore` | Number | required, whole number, **0 – 100** (the overall score) |
| `riskLevel` | String | required, one of `Low Risk`, `Moderate Risk`, `High Risk` |
| `suspiciousContentScore` | Number | optional, 0 – 100 |
| `transparencyPenalty` | Number | optional, 0 – 35 |
| `warnings` | Array of `{ rule, matchedPhrase, points (0–100), explanation, recommendation, counted?, countedUnder?, detail? }` | sub-documents without their own `_id` |
| `recommendations` | Array of String | |
| `disclaimer` | String | required |
| `transparency` | `{ status, assessed?, penalty?, checks: [{ id, label, passed, weight?, points?, detail }], recommendations, note }` | optional, default `null`; `status` is one of `Information Available`, `Limited Information`, `Insufficient Information`, `Not Assessed` |
| `senderAnalysis` | `{ observations: [{ code, severity, message }] }` | optional, default `null`. Fixed text only: no email, website or domain |
| `isSampleContent` | Boolean | optional, default `false` |
| `createdAt`, `updatedAt` | Date | added automatically (`timestamps: true`) |

**Compatibility.** Every field added since the first version is optional, so existing
records stay valid without a migration and are never deleted or recalculated.
`scoringVersion` deliberately has no default, so an older record read back from MongoDB
is still recognised as version 1 and shown with its original score. The dashboard counts
and average use `riskScore` and `riskLevel`, which both versions have.

An index on `createdAt` (descending) supports newest-first history queries.

### Data privacy measures

- **The original job description is never stored.** Only the analysis result is saved.
- **The recruiter email, company website and their domains are never stored.** They are
  used for the live result only.
- **The transparency check and sender analysis store no contact details.** Only
  pass/fail results, points and fixed explanation text are saved; names, emails, URLs,
  domains and phone numbers found in the message are not.
- **Sensitive values are redacted before saving**
  ([`server/utils/redactSensitive.js`](server/utils/redactSensitive.js)). In each saved
  `matchedPhrase`, the following are replaced with `[REDACTED]`:
  - email addresses
  - URLs
  - values written after OTP, password, passcode, PIN or CVV
  - numbers of 4 or more digits (phone numbers, OTPs, account numbers)

  The live response to the person who submitted the text still shows the phrase as
  written.
- **Secrets stay out of Git:** `server/.env` is listed in `.gitignore`, and
  `.env.example` contains only local placeholder values.
- **Input limits:**
  - JSON request bodies are limited to 100 kb.
  - Descriptions are limited to 10,000 characters.
  - Company name, job title and website are limited to 200 characters each; the email to
    254.
- **Local only:** the app is designed to run on a local machine with a local MongoDB
  instance.

## Security

ScamSense is a local, single-user demonstration app with **no authentication** (by
design). These measures reduce the risk of misuse and of leaking data:

| Measure | Where | Details |
|---|---|---|
| Security headers | `app.js` | `helmet()` sets headers such as `Content-Security-Policy`, `X-Content-Type-Options` and `Strict-Transport-Security`, and removes `X-Powered-By` |
| CORS allow-list | `app.js` | Only the origins in `CLIENT_URL` (default `http://localhost:5173` and `http://127.0.0.1:5173`) get CORS permission; methods are limited to GET, POST and DELETE |
| Loopback binding | `server.js` | The API listens on `HOST`, default `127.0.0.1`, so other machines on the network cannot reach it |
| Rate limiting | `app.js` | `POST /api/analyze` allows `ANALYZE_RATE_LIMIT_MAX` requests (default 20) per `ANALYZE_RATE_LIMIT_WINDOW_MS` (default 60,000 ms) per IP, then returns 429 with a JSON message. Other endpoints are not limited |
| Strict validation | `validateAnalysisInput.js` | Only the five known fields are accepted; the body must be an object; every field must be text; control characters are rejected; email and website formats are checked |
| Size limits | `app.js`, validation | 100 kb JSON limit (413), 10,000-character description, 200/254-character fields |
| ID validation | `historyController.js` | IDs must be exactly 24 hexadecimal characters before any database query (400 otherwise) |
| No stack traces | `app.js`, `logger.js` | Errors return a short JSON message. Logs contain the error name, code and a shortened message with emails, URLs, numbers and database credentials masked |
| Data minimisation | `analyzeController.js` | The description, email, website and domains are not stored; matched phrases are redacted before saving |
| Secrets | `.env` | The MongoDB address and other settings come from environment variables; `.env` is git-ignored |
| No URL fetching | `domainUtils.js` | Websites and links are parsed as text only and never requested |
| Safe rendering | React | No `dangerouslySetInnerHTML`; highlighted text is built from plain React elements |

## Installation and setup

### Prerequisites

- [Node.js](https://nodejs.org/) with npm. The project was developed on Node.js v24; a
  recent LTS version is recommended.
- [MongoDB Community Server](https://www.mongodb.com/try/download/community) running
  locally. On Windows it can run as a service; the default address is
  `mongodb://127.0.0.1:27017`.
- Git.

### 1. Clone the repository

```bash
git clone https://github.com/Pon-prathakshana/Frigga-project.git
cd Frigga-project
```

### 2. Install dependencies

```bash
cd server
npm install

cd ../client
npm install
```

### 3. Configure environment variables

Copy the example file and adjust it if needed:

```bash
cd ../server
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
```

| Variable | Example value | Purpose |
|---|---|---|
| `PORT` | `5000` | Port for the Express API |
| `HOST` | `127.0.0.1` | Address the API listens on (loopback only by default) |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/scamsense` | Database used by the app |
| `MONGO_URI_TEST` | `mongodb://127.0.0.1:27017/scamsense_test` | Separate database for the integration tests (the name must end in `_test`) |
| `CLIENT_URL` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated origins allowed by CORS |
| `ANALYZE_RATE_LIMIT_MAX` | `20` | Analysis requests allowed per window, per IP |
| `ANALYZE_RATE_LIMIT_WINDOW_MS` | `60000` | Rate-limit window in milliseconds |

All variables except `MONGO_URI` have safe defaults, so an existing `.env` keeps working
without the new entries. Never commit `.env`; it is already excluded by `.gitignore`.

> The Vite development proxy forwards `/api` to `http://127.0.0.1:5000`, matching the
> loopback binding.

### 4. Check MongoDB

Make sure the MongoDB service is running. The database and collection are created
automatically when the first analysis is saved. If MongoDB is not reachable, the API
prints a clear message and exits instead of starting without a database.

### 5. Start the development servers

Use two terminals:

```bash
# Terminal 1 - API on http://127.0.0.1:5000
cd server
npm run dev
```

```bash
# Terminal 2 - React app on http://localhost:5173
cd client
npm run dev
```

Open http://localhost:5173. Requests to `/api` are forwarded to the API by the Vite proxy.
To check the API on its own, open http://127.0.0.1:5000/api/health.

### 6. Production build

```bash
cd client
npm run build      # outputs the optimised app to client/dist
npm run preview    # serves the build locally (Vite reuses the /api proxy)
```

```bash
cd server
npm start          # runs the API with node (no file watching)
```

The Express server does not serve the `client/dist` files itself. No hosting or
deployment configuration is included; the project is intended for local demonstration.

## Screenshots

**Dashboard:** statistics, risk distribution, average score and recent analyses

![ScamSense dashboard](screenshots/dashboard.png)

**Analyze Offer:** the analysis form

![Analyze Offer page](screenshots/Analyze%20offer.png)

**Analysis result (High Risk):** risk gauge, risk level and highlighted phrases for the
fictional sample offer

![High risk analysis result](screenshots/Analyse%20result.png)

**History:** search, risk filter and saved analyses

![Analysis history](screenshots/History.png)

## Testing

All tests use Node.js's built-in `node:test` and `node:assert` modules; no extra packages
are needed.

```bash
npm test --prefix server        # 282 tests
npm test --prefix client        # 32 tests
npm run build --prefix client
npm run evaluate --prefix server   # synthetic-dataset evaluation (see below)
```

Results of the last run (14 December 2026): **server 282 / 282 passed, client 32 / 32
passed, client build succeeded.**

| Suite | File | Tests |
|---|---|---:|
| Original 8-rule detection engine | `server/tests/scamDetector.test.js` | 37 |
| Version 2 rules, negation, advice, overlap groups | `server/tests/detectionV2.test.js` | 62 |
| URL, email and domain parsing | `server/tests/domainUtils.test.js` | 28 |
| Sender analysis | `server/tests/senderAnalysis.test.js` | 15 |
| Overall scoring, penalty, context gate, boundaries | `server/tests/riskAssessment.test.js` | 14 |
| Recruitment Transparency Check and sample detection | `server/tests/transparencyCheck.test.js` | 42 |
| Security (headers, CORS, validation, IDs, rate limit) | `server/tests/security.test.js` | 21 |
| Input validation | `server/tests/validateAnalysisInput.test.js` | 11 |
| Strict validation and safe logging | `server/tests/validationAndLogging.test.js` | 17 |
| Redaction | `server/tests/redactSensitive.test.js` | 7 |
| Evaluation dataset and metric maths | `server/tests/evaluation.test.js` | 8 |
| API + MongoDB integration | `server/tests/api.integration.test.js` | 20 |
| Text highlighting | `client/tests/highlightText.test.js` | 9 |
| History search and filter | `client/tests/filterAnalyses.test.js` | 7 |
| Sender field validation and score breakdown | `client/tests/senderAndBreakdown.test.js` | 16 |

The integration tests use a **separate `scamsense_test` database**. They refuse to run if
the database name does not end in `_test`, so they never touch your real data. See
**[docs/TESTING.md](docs/TESTING.md)** for details and the manual test cases.

## Evaluation on a synthetic dataset

`npm run evaluate --prefix server` runs the scoring code on
[`server/evaluation/dataset.js`](server/evaluation/dataset.js): **40 hand-written,
fictional messages** (20 labelled suspicious, 20 ordinary). They include safety advice,
salary and stipend text, educational text, contrasting clauses, genuine PPO offers, a
fictional-sample disclaimer, payment and document requests, and link and domain cases.

Suspicious content and transparency are evaluated **separately**. A message counts as
"predicted suspicious" when its score reaches the threshold.

| Threshold | TP | FP | TN | FN | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Suspicious content ≥ 30 (primary, = Moderate) | 15 | 0 | 20 | 5 | 100.0% | 75.0% | 85.7% |
| Suspicious content ≥ 60 (strict, = High) | 1 | 0 | 20 | 19 | 100.0% | 5.0% | 9.5% |
| Overall score ≥ 30 (reference only) | 18 | 0 | 20 | 2 | 100.0% | 90.0% | 94.7% |

- **Missed at the primary threshold (content score below 30):**
  - S06 premature identity documents: 25
  - S07 "do not share your OTP but send your **net banking** password": 0. The
    credential rule does not cover this wording
  - S09 equipment charge: 20
  - S13 look-alike sender domain: 20
  - S19 task-based earnings with a deposit: 20
- **Strict threshold:** most suspicious messages trigger one or two rules, so only one
  reached 60 on content alone.
- **Overall score:** counts the transparency penalty too. Most suspicious examples give
  little employer information, which raises the overall recall. That is why it is shown
  for reference only.
- **Transparency status agreed with the expected label for 38 of 40 messages.** O12 and
  O13 were expected to be "Limited Information" but are "Insufficient Information",
  because three items are missing (no named recruiter, contact or website).

> **These results come from a small synthetic dataset written by the developer, who also
> wrote the rules. They show how the rules behave on these examples only and do not
> establish real-world accuracy.** No real messages were used.

## AI-assisted development with Code0

This project was developed with **Code0**, an AI coding agent, using a plan-and-approve
workflow:

1. Each piece of work was first written up as a plan.
2. The plan was reviewed and approved before any code changed.
3. Each change was checked with tests or builds.

The five development activities and the independent verification carried out for each
are documented in **[docs/AI_DEVELOPMENT.md](docs/AI_DEVELOPMENT.md)**:

| # | Activity |
|---|---|
| 1 | MERN project scaffolding |
| 2 | Scam detection algorithm |
| 3 | MongoDB integration |
| 4 | React frontend development |
| 5 | UI refinement and debugging |

## Known limitations

- **Rule-based detection cannot guarantee authenticity.** A low score does not mean an
  offer is genuine, and a high score does not prove fraud.
- **Unusual language can produce false positives or false negatives.** For example,
  wording that the rules do not cover, or a negation word placed close to a genuine
  warning.
- **The rules are heuristics.** The synthetic evaluation above shows misses (for
  example "net banking password" and some equipment or task-scam wording), and
  real-world wording will vary more.
- **The transparency check is heuristic.** Names in an unusual format (for example, all
  lowercase), or companies without a common suffix, may be missed. Its status describes
  how much information is present, not whether the employer is real.
- **A short genuine message can reach 35 (Moderate Risk)** from the transparency penalty
  alone, when it has enough recruitment context but gives no employer details. The
  breakdown shows that these points are uncertainty, not suspicious content.
- **The domain comparison uses a built-in list of multi-part suffixes** (such as
  `co.in`, `co.uk`, `com.au`), not the full Public Suffix List, so unusual suffixes may be
  grouped wrongly. Look-alike detection is a simple similarity check.
- **Nothing is verified online.** ScamSense does not check company registries, domain
  ownership, websites or recruiter identities, and it never visits URLs.
- **The dashboard average mixes scoring versions.** Version 1 records (content only) and
  version 2 records (content + transparency) are averaged together, and older records
  are not recalculated.
- **No authentication or multi-user isolation.** Anyone using the app sees and can delete
  all saved analyses.
- **The rate limit is per IP and kept in memory**, so it resets when the server restarts.
- **Intended for local, single-user demonstration** with a local MongoDB instance.
- **Highlighting matches phrase text, not position.** The submitted text is highlighted
  by matching phrase text, so a flagged phrase that also appears in a negated sentence is
  highlighted in both places.
- **No history pagination.** `GET /api/history` returns every record, which is fine for
  local use.

## Future enhancements

- User accounts with authentication, and per-user history.
- Pagination and server-side search for large histories.
- More rules and multilingual phrase lists, configurable without code changes.
- Optional, opt-in checks of public company registries or domain records.
- A larger, real-world (anonymised) evaluation dataset.
- Exporting an analysis as a PDF report.
- Returning match positions from the API for exact highlighting.
- Deployment configuration (for example, serving the React build from Express, or a
  container setup).

## Author

**Pon Prathakshana G**

Developed as a software developer internship assessment project.

---

*ScamSense provides a heuristic risk assessment based on common scam patterns. It is not
legal or financial advice and cannot confirm whether a job offer is fraudulent. Always
verify offers through official company channels.*
