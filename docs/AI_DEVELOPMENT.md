# ScamSense — AI-Assisted Development with Code0

This document describes how **Code0**, an AI coding agent, was used to build ScamSense,
and how each piece of AI-assisted work was independently verified by the developer.

---

## How the work was organised

Each development activity followed the same workflow:

1. **Requirement:** the developer described the feature, its constraints and what not
   to change. For example: no authentication yet, no frontend changes, do not run
   `npm run dev`, do not commit.
2. **Plan:** before changing any code, Code0 inspected the existing code and wrote an
   implementation plan. The plan listed the proposed files, design decisions and
   verification commands. Questions that only the developer could decide were asked
   first.
3. **Approval:** the developer reviewed the plan and approved it before any file was
   written. Only the commands listed in the approved plan could be run.
4. **Implementation:** Code0 worked through the plan's tasks one at a time. Each task was
   marked complete only with evidence, such as test or build output.
5. **Verification:** Code0 ran the automated checks it had planned. The developer then
   verified the result independently, as described for each activity below.

---

## Activity 1 — MERN project scaffolding

**Development requirement**
- Create the initial project structure inside the existing repository: a `client`
  folder (React with Vite, Tailwind CSS, React Router DOM, Lucide React, Recharts) and a
  `server` folder (Express, Mongoose, CORS, dotenv, nodemon).
- Add a basic Express server on port 5000 with a `GET /api/health` endpoint, and a React
  placeholder page displaying "Welcome to ScamSense".
- Add `npm run dev` scripts in both folders, a root `.gitignore` and `server/.env.example`.

**How Code0 assisted**
- Set up the React, Vite, Tailwind CSS and Express configuration, and the dependency and
  script configuration in both `package.json` files.
- Created the folder structure (`components`, `pages`, `services`; `models`, `routes`,
  `controllers`, `config`, `utils`).
- Wrote the health route and controller, the placeholder page, the `.gitignore` and
  `.env.example`.

**Independent verification**
- I independently verified the health endpoint and the React welcome page.

**Final outcome**
A working MERN skeleton: the API responds on `/api/health` and the React app renders the
welcome page. Both start with `npm run dev` in their own folder.

---

## Activity 2 — Scam detection algorithm

**Development requirement**
- Implement a rule-based job offer risk analysis engine with eight weighted rules: fees
  35, OTP/password/PIN 35, no interview 20, guaranteed selection 15, urgency 15,
  unrealistic income 15, WhatsApp-only 10, vendor purchase 20.
- Scoring: each rule counts once, the score is capped at 100, and the thresholds are
  0–29 Low, 30–59 Moderate, 60–100 High.
- Avoid false positives for negative statements such as "We never charge registration
  fees" and "Never share your OTP".
- Expose the engine through a validated `POST /api/analyze` endpoint, with automated
  tests using `node:test`.

**How Code0 assisted**
- Wrote the detection engine in `server/utils/scamDetector.js`: case-insensitive regular
  expressions, a negation check limited to the same clause, scoring, recommendations and
  disclaimer.
- Wrote input validation in `server/utils/validateAnalysisInput.js` (description
  required, 10,000-character limit).
- Added a separate controller and route for `POST /api/analyze`, with consistent JSON
  responses and status codes.
- Wrote the automated tests for the engine and validation. Code0 used a test-writing
  helper agent to draft part of them, then reviewed and completed them.

**Independent verification**
- I independently ran the original 48 automated tests, which passed.
- I tested the analyzer with suspicious recruitment messages.

**Final outcome**
An explainable detection engine. Every warning reports the rule, the matched phrase as
written, its points, an explanation and a recommended action. The engine is reachable
through `POST /api/analyze` and covered by 48 automated tests (detection and validation).

---

## Activity 3 — MongoDB integration

**Development requirement**
- Connect the application to a local MongoDB database
  (`mongodb://127.0.0.1:27017/scamsense`), reading `MONGO_URI` from `server/.env`, and
  connect before Express starts.
- Store each analysis without the original job description, and redact sensitive values.
- Add history APIs (`GET /api/history`, `GET /api/history/:id`,
  `DELETE /api/history/:id`) and `GET /api/dashboard/stats`.
- Add integration tests that use a separate test database and never delete user data.

**How Code0 assisted**
- Wrote `server/config/db.js` for the Mongoose connection.
- Split the Express app (`server/app.js`) from start-up (`server/server.js`), so the
  server connects to MongoDB before listening and the tests can run the app on their own
  port.
- Wrote the `Analysis` model (score 0–100, risk level enum, timestamps) and
  `server/utils/redactSensitive.js`.
- Updated the analyze controller to save results and return the database `id`.
- Wrote the history and dashboard controllers and routes, with handling for invalid IDs
  (400), missing records (404) and database errors (500).
- Wrote integration tests against a `scamsense_test` database. A guard refuses to run
  them against any database whose name does not end in `_test`.

**Independent verification**
- I independently verified MongoDB connectivity.
- I tested saving and retrieving analysis records.

**Final outcome**
Analyses are stored in MongoDB with privacy measures in place: no job description, and
sensitive values redacted. History and dashboard statistics are served by dedicated
endpoints. The backend test suite grew to 65 tests: 48 detection and validation tests, 7
redaction tests and 10 API/MongoDB integration tests.

---

## Activity 4 — React frontend development

**Development requirement**
- Build a professional, responsive cybersecurity-style dashboard (navy sidebar, light
  background, indigo accent) with three pages:
  - **Dashboard:** statistics, donut chart, average score, recent analyses, safety tips.
  - **Analyze Offer:** form, character counter, sample offer, risk gauge, safely
    highlighted phrases, warning cards, recommendations, disclaimer.
  - **History:** search, filter, details dialog, delete with confirmation.
- Use only real backend data, a reusable Fetch API service, and a Vite proxy for `/api`.
  No new packages.

**How Code0 assisted**
- Inspected the backend routes and response structures before writing the frontend,
  including that analyze returns `score` while history returns `riskScore`.
- Wrote the API service (`client/src/services/api.js`) with error handling, and the Vite
  proxy configuration.
- Built reusable components, including:
  - Sidebar, Layout, StatCard, RiskBadge and RiskGauge (SVG)
  - WarningCard, AnalysisTable, Modal and ConfirmDialog
  - Toast and the Recharts donut
- Built the three pages.
- Implemented phrase highlighting with plain React text elements, without
  `dangerouslySetInnerHTML`.

**Independent verification**
- I independently verified low-risk and moderate-risk analysis results.
- I independently verified the dashboard calculations.

**Final outcome**
A complete three-page React frontend connected to the real API. It handles loading,
empty and error states, and prevents duplicate submissions.

---

## Activity 5 — UI refinement and debugging

**Development requirement**
- Perform a final review, responsive design and debugging pass while keeping the existing
  theme:
  - fix the partly hidden View button in the dashboard's Recent Analyses table
  - make tables, charts and the sidebar work on desktop, tablet and mobile
  - improve highlight readability
  - avoid duplicate risk labels
  - check the History dialogs
  - remove unused code
  - improve accessibility
- Do not change the detection algorithm, database schema or API responses.

**How Code0 assisted**
- Reviewed the frontend code and identified the causes of the reported problems.
  - **Hidden View button:** grid items that could not shrink below their content pushed
    the Recent Analyses table wider than the screen.
  - **Other issues found:**
    - a dialog that could get out of sync with React state after Escape
    - delete errors shown behind an open dialog
    - a race condition when opening details quickly
    - duplicate risk labels on the result
- Fixed them:
  - **Layout:** made cards shrinkable, and made tables adapt to the card's width with
    container queries.
  - **Dialogs:** rebuilt the mobile drawer on the native `<dialog>` element, and fixed
    the dialog state and error display.
  - **Analyzer:** improved highlight readability and keyboard focus.
  - **Performance:** lazy-loaded the pages, which removed the build's chunk-size warning.
  - **Cleanup:** removed unused files.
- Added 16 frontend unit tests for text highlighting and history search/filter, using
  `node:test`.

**Independent verification**
- I independently inspected the updated dashboard.
- I confirmed the View buttons were visible at the tested zoom level.
- I ran the frontend production build.

**Final outcome**
A responsive and more accessible interface. The dashboard's View buttons are visible, and
dialogs and the mobile navigation drawer support the keyboard. The frontend has its own
automated tests.

---

## Summary

| # | Activity | Code0's main contribution | Developer's independent verification |
|---|---|---|---|
| 1 | MERN project scaffolding | React/Vite/Tailwind and Express setup, dependencies, scripts | Verified the health endpoint and the React welcome page |
| 2 | Scam detection algorithm | Eight weighted rules, negation handling, validation, automated tests | Ran the original 48 automated tests (passed); tested suspicious messages |
| 3 | MongoDB integration | Connection, schema, redaction, history and dashboard APIs, integration tests | Verified MongoDB connectivity; tested saving and retrieving records |
| 4 | React frontend development | Dashboard, analyzer, history, risk visualisation, API integration | Verified low- and moderate-risk results and dashboard calculations |
| 5 | UI refinement and debugging | Responsive layout, table overflow fix, accessibility, cleanup, frontend tests | Inspected the dashboard, confirmed View buttons visible at the tested zoom level, ran the production build |

The current automated test results can be reproduced at any time with the commands in
[TESTING.md](TESTING.md).
