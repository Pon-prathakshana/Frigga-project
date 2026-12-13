# ScamSense — Fake Job Offer Risk Analyzer

**Verify before you trust.**

ScamSense is an explainable job offer risk analyzer built with the MERN stack (MongoDB,
Express, React, Node.js). Paste a recruitment message and ScamSense checks it against
eight weighted warning signs. It then shows a risk score from 0 to 100, highlights the
suspicious phrases, and explains each warning with a recommended action. Results are saved
to a local history and summarised on a dashboard.

> **Disclaimer:** ScamSense is a heuristic, rule-based risk assessment tool. It analyses the
> wording of a message only and **cannot confirm or rule out fraud**. Always verify a
> company and its offer through official channels before sharing personal details or
> money.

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
9. [Installation and setup](#installation-and-setup)
10. [Screenshots](#screenshots)
11. [Testing](#testing)
12. [AI-assisted development with Code0](#ai-assisted-development-with-code0)
13. [Known limitations](#known-limitations)
14. [Future enhancements](#future-enhancements)
15. [Author](#author)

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
- Form with optional company name and job title, and a required job description.
- A 10,000-character limit with a live character counter.
- **Load Sample Offer** button with a fictional suspicious offer, for demonstration.
- Circular risk gauge (score out of 100) and a colour-coded risk level with an icon and
  text label.
- The submitted text, with suspicious phrases highlighted using plain React elements (no
  `dangerouslySetInnerHTML`).
- A warning card for each detected rule: matched phrase, points, explanation and
  recommended action.
- Safety recommendations and the backend disclaimer.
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
- Details dialog for any saved analysis.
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
| Backend | cors | 2.8 | Cross-origin requests from the React dev server |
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
    P --> E[Express API :5000]

    subgraph Backend [Node.js and Express]
        E --> RT[Routes]
        RT --> C[Controllers]
        C --> V[Input validation]
        C --> D[Detection engine - 8 weighted rules]
        C --> X[Redaction of sensitive values]
        C --> M[Mongoose Analysis model]
    end

    M --> DB[(MongoDB - scamsense database)]
```

**Request flow for `POST /api/analyze`:**
1. React sends the form data through the Vite proxy.
2. The controller validates the input (`validateAnalysisInput`).
3. The detection engine scores the text (`analyzeJobOffer`).
4. Sensitive values in the matched phrases are redacted (`redactWarnings`).
5. The result is saved through the Mongoose `Analysis` model.
6. The full analysis is returned with its database `id`.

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
│   │   └── filterAnalyses.test.js
│   └── src/
│       ├── main.jsx               # Router + toast provider
│       ├── App.jsx                # Routes, lazy-loaded pages
│       ├── index.css              # Tailwind theme (navy, page, primary colours)
│       ├── services/api.js        # Fetch-based API client and error handling
│       ├── pages/                 # DashboardPage, AnalyzePage, HistoryPage, NotFoundPage
│       ├── components/            # Card, StatCard, RiskBadge, RiskGauge, WarningCard,
│       │   │                      # AnalysisTable, AnalysisDetails, Modal, ConfirmDialog,
│       │   │                      # Toast, HighlightedText, RiskDistributionChart, ...
│       │   └── layout/            # Layout (sidebar + mobile drawer), Sidebar
│       ├── utils/                 # riskLevels, formatDate, highlightText, filterAnalyses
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
    │   ├── scamDetector.js        # Detection engine (rules, negation, scoring)
    │   ├── validateAnalysisInput.js
    │   └── redactSensitive.js
    └── tests/
        ├── scamDetector.test.js
        ├── validateAnalysisInput.test.js
        ├── redactSensitive.test.js
        └── api.integration.test.js
```

## Detection algorithm

The engine is in [`server/utils/scamDetector.js`](server/utils/scamDetector.js). It is
purely rule-based: there is no machine learning and no external service.

### The eight rules

Each rule has one or more case-insensitive regular expressions (`gi` flags).

| # | Rule | Points | Example phrases that match |
|---|---|---:|---|
| 1 | Upfront fees or deposits | 35 | "registration fee", "processing charges", "security deposit", "pay Rs 500 to confirm" |
| 2 | Request for OTP, password or PIN | 35 | "share your OTP", "send us your bank PIN", "UPI PIN is mandatory" (a postal "pin code" is excluded) |
| 3 | No interview required | 20 | "no interview required", "without any interview", "direct selection" |
| 4 | Guaranteed job selection | 15 | "guaranteed job", "100% selection", "selection is guaranteed" |
| 5 | Urgent payment or pressure to act | 15 | "pay the fee immediately", "act now", "confirm within 24 hours", "only 3 seats left" |
| 6 | Unrealistic guaranteed income | 15 | "guaranteed income", "earn ₹5,000 per day", "easy money" |
| 7 | WhatsApp-only recruitment | 10 | "contact us only on WhatsApp", "WhatsApp us", "interview will be on WhatsApp" |
| 8 | Required purchase from a specific vendor | 20 | "purchase the laptop from our approved vendor", "you must buy ... from" |

### Score calculation

1. For each rule, the engine finds the **first match that is not negated**.
2. **Each rule counts once**, no matter how many times its phrases appear.
3. The points of all matched rules are added together. The raw total can reach
   35+35+20+15+15+15+10+20 = **165**.
4. The final score is capped: `score = Math.min(100, total)`. The **maximum score is 100**.
5. The score becomes a risk level:

| Score | Risk level |
|---|---|
| 0 – 29 | Low Risk |
| 30 – 59 | Moderate Risk |
| 60 – 100 | High Risk |

For example, a message with "registration fee" and "share your OTP" scores 35 + 35 = 70,
which is **High Risk**. "No interview required" plus "guaranteed job" scores 20 + 15 = 35,
which is **Moderate Risk**.

### Negation handling

Statements such as *"We never charge registration fees"* or *"Never share your OTP"* are
safety advice, not warning signs. Before counting a match, `isNegated()`:

1. looks only at the **same sentence or clause**, stopping at `.` `!` `?` `;` `,` or a new
   line;
2. takes up to **6 words immediately before** the match;
3. ignores the match if those words contain a negation: `never`, `not`, `no`, `don't`,
   `do not`, `won't`, `will not`, `doesn't`, `does not`, `cannot`, `can't`, `without`,
   `zero`.

Because the check stops at commas, *"Do not delay, pay the registration fee"* is still
flagged. A phrase that contains its own negation, such as "**No** interview required", is
still detected, because only the words *before* the match are checked. If a message has
both a negated and a real mention, the real one is reported.

### Result returned for every analysis

- `score` and `riskLevel`
- `warnings[]`, each with `rule`, `matchedPhrase` (as written in the message), `points`,
  `explanation` and `recommendation`
- `recommendations[]`: the warnings' advice plus two general safety tips, without
  duplicates
- `disclaimer`: states that the result is heuristic and cannot confirm or rule out fraud

## REST API

Base URL in development: `http://localhost:5000`. The React app reaches it through the
Vite proxy at `/api`. All responses are JSON with a `success` field.

| Method | Endpoint | Purpose | Example request |
|---|---|---|---|
| `GET` | `/api/health` | Check that the API is running | `curl http://localhost:5000/api/health` |
| `POST` | `/api/analyze` | Validate, analyze and save a job offer | `curl -X POST http://localhost:5000/api/analyze -H "Content-Type: application/json" -d '{"companyName":"Acme","jobTitle":"Intern","jobDescription":"Pay the registration fee and share your OTP."}'` |
| `GET` | `/api/history` | List all saved analyses, newest first | `curl http://localhost:5000/api/history` |
| `GET` | `/api/history/:id` | Get one saved analysis | `curl http://localhost:5000/api/history/<id>` |
| `DELETE` | `/api/history/:id` | Delete one saved analysis | `curl -X DELETE http://localhost:5000/api/history/<id>` |
| `GET` | `/api/dashboard/stats` | Totals per risk level and average score | `curl http://localhost:5000/api/dashboard/stats` |

### Request body for `POST /api/analyze`

| Field | Required | Rules |
|---|---|---|
| `jobDescription` | Yes | Text, not empty after trimming, at most 10,000 characters |
| `companyName` | No | Text, at most 200 characters |
| `jobTitle` | No | Text, at most 200 characters |

### Example responses

`POST /api/analyze` → **200**
```json
{
  "success": true,
  "data": {
    "id": "6650f1c2a1b2c3d4e5f60718",
    "companyName": "Acme",
    "jobTitle": "Intern",
    "score": 70,
    "riskLevel": "High Risk",
    "warnings": [
      {
        "rule": "Upfront fees or deposits",
        "matchedPhrase": "registration fee",
        "points": 35,
        "explanation": "Asking candidates to pay registration, processing or deposit fees is one of the most common signs of a fake job offer.",
        "recommendation": "Do not pay any fee or deposit. Real employers pay you, not the other way around."
      }
    ],
    "recommendations": ["..."],
    "disclaimer": "This result is based on heuristic, rule-based checks of the text only. ...",
    "createdAt": "2026-12-13T08:30:00.000Z"
  }
}
```
(The second warning is shortened here.)

`GET /api/history` → **200**
`{ "success": true, "count": 2, "data": [ { "id", "companyName", "jobTitle", "riskScore", "riskLevel", "warnings", "recommendations", "disclaimer", "createdAt", "updatedAt" } ] }`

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
| 500 | Unexpected server or database error (JSON message, no stack trace) |

## Database schema and data privacy

### `Analysis` model ([`server/models/Analysis.js`](server/models/Analysis.js))

Collection: `analyses` in the `scamsense` database.

| Field | Type | Validation |
|---|---|---|
| `companyName` | String | trimmed, max 200, default `""` |
| `jobTitle` | String | trimmed, max 200, default `""` |
| `riskScore` | Number | required, whole number, **0 – 100** |
| `riskLevel` | String | required, one of `Low Risk`, `Moderate Risk`, `High Risk` |
| `warnings` | Array of `{ rule, matchedPhrase, points (0–100), explanation, recommendation }` | sub-documents without their own `_id` |
| `recommendations` | Array of String | |
| `disclaimer` | String | required |
| `createdAt`, `updatedAt` | Date | added automatically (`timestamps: true`) |

An index on `createdAt` (descending) supports newest-first history queries.

### Data privacy measures

- **The original job description is never stored.** Only the analysis result is saved.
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
  - Company name and job title are limited to 200 characters each.
- **Local only:** the app is designed to run on a local machine with a local MongoDB
  instance.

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
| `MONGO_URI` | `mongodb://127.0.0.1:27017/scamsense` | Database used by the app |
| `MONGO_URI_TEST` | `mongodb://127.0.0.1:27017/scamsense_test` | Separate database for the integration tests (the name must end in `_test`) |
| `CLIENT_URL` | `http://localhost:5173` | Origin allowed by CORS |

Never commit `.env`; it is already excluded by `.gitignore`.

### 4. Check MongoDB

Make sure the MongoDB service is running. The database and collection are created
automatically when the first analysis is saved. If MongoDB is not reachable, the API
prints a clear message and exits instead of starting without a database.

### 5. Start the development servers

Use two terminals:

```bash
# Terminal 1 - API on http://localhost:5000
cd server
npm run dev
```

```bash
# Terminal 2 - React app on http://localhost:5173
cd client
npm run dev
```

Open http://localhost:5173. Requests to `/api` are forwarded to the API by the Vite proxy.
To check the API on its own, open http://localhost:5000/api/health.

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
npm test --prefix server    # 65 tests: detection, validation, redaction, API + MongoDB integration
npm test --prefix client    # 16 tests: text highlighting and history search/filter
npm run build --prefix client
```

| Suite | File | Tests |
|---|---|---:|
| Detection engine | `server/tests/scamDetector.test.js` | 37 |
| Input validation | `server/tests/validateAnalysisInput.test.js` | 11 |
| Redaction | `server/tests/redactSensitive.test.js` | 7 |
| API + MongoDB integration | `server/tests/api.integration.test.js` | 10 |
| Text highlighting | `client/tests/highlightText.test.js` | 9 |
| History search and filter | `client/tests/filterAnalyses.test.js` | 7 |

The integration tests use a **separate `scamsense_test` database**. They refuse to run if
the database name does not end in `_test`, so they never touch your real data. See
**[docs/TESTING.md](docs/TESTING.md)** for details and the manual test cases.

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
- **No authentication or multi-user isolation.** Anyone using the app sees and can delete
  all saved analyses.
- **Intended for local, single-user demonstration** with a local MongoDB instance.
- **No external company verification service.** ScamSense does not check company
  registries, domains or recruiter identities.
- **Highlighting matches phrase text, not position.** The submitted text is highlighted
  by matching phrase text, so a flagged phrase that also appears in a negated sentence is
  highlighted in both places.
- **No history pagination.** `GET /api/history` returns every record, which is fine for
  local use.

## Future enhancements

- User accounts with authentication, and per-user history.
- Pagination and server-side search for large histories.
- More rules and multilingual phrase lists, configurable without code changes.
- Optional checks of company websites, email domains or public company registries.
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
