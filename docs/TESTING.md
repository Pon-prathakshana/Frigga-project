# ScamSense — Testing Guide

This guide explains how to run ScamSense's automated tests, what each test covers, and a
set of manual test cases for checking the application in a browser.

All automated tests use Node.js's built-in **`node:test`** and **`node:assert/strict`**
modules. No test framework or extra package is required.

---

## 1. Running the automated tests

Run these from the repository root:

```bash
npm test --prefix server        # backend: 65 tests
npm test --prefix client        # frontend utilities: 16 tests
npm run build --prefix client   # production build check
```

Each command finishes on its own; none of them starts a long-running server.

| Command | Requires MongoDB? | What it runs |
|---|---|---|
| `npm test --prefix server` | Yes, for the 10 integration tests | `node --test` over `server/tests/*.test.js` |
| `npm test --prefix client` | No | `node --test` over `client/tests/*.test.js` |
| `npm run build --prefix client` | No | `vite build` (fails on compile errors) |

### Test database safety

The integration tests (`server/tests/api.integration.test.js`) use a **separate
database**:

- **Which database:** `MONGO_URI_TEST` from `server/.env`, or
  `mongodb://127.0.0.1:27017/scamsense_test` by default.
- **Safety guard:** the tests **refuse to run** unless the database name ends with
  `_test`, so the real `scamsense` database is never used.
- **Cleanup:** only the `analyses` collection of the **test** database is emptied, before
  and after the suite.
- **No HTTP port clash:** the Express app is started on a random free port
  (`app.listen(0)`) and called with the built-in `fetch`.
- **If MongoDB is not reachable,** the connection times out after 3 seconds. The
  integration suite is then reported as **skipped**, not passed, and the other tests
  still run.

---

## 2. What the automated tests cover

### Backend — `server/tests/`

| File | Tests | Covers |
|---|---:|---|
| `scamDetector.test.js` | 37 | Legitimate offer (score 0, Low Risk); suspicious offer (fee + OTP = 70, High Risk) with matched phrases; moderate offer (no interview + guaranteed job = 35); repeated keywords counted once; negative statements ignored ("We never charge registration fees.", "Never share your OTP with anyone."); a negated mention followed by a real one is flagged; `isNegated` clause boundaries; all 8 rules together (raw 165, capped at 100); each rule on its own with its points and phrase; postal "pin code" not treated as a PIN; case-insensitive matching keeps original casing; risk level boundaries (29/30, 59/60, 100); empty, whitespace and non-text input |
| `validateAnalysisInput.test.js` | 11 | Trimming; optional company name and job title; exactly 10,000 characters accepted; missing, empty, whitespace-only, non-text and 10,001-character descriptions rejected; undefined/null body; non-text company name; job title over 200 characters |
| `redactSensitive.test.js` | 7 | Emails, URLs, phone numbers (spaced and `+91-` formats) and values after OTP/password/PIN are replaced with `[REDACTED]`; normal phrases unchanged; non-text input; `redactWarnings` changes only `matchedPhrase` and does not modify the original array |
| `api.integration.test.js` | 10 | Covers the following against the test database: <ul><li>`POST /api/analyze` saves and returns an `id` plus the existing response fields</li><li>the stored record has no job description and has redacted phrases</li><li>an empty description returns 400 and saves nothing</li><li>history is newest first</li><li>get by ID works; an invalid ID returns 400 and a missing ID returns 404</li><li>dashboard stats counts and average are correct</li><li>delete returns 200, then 404 on a second delete</li><li>malformed JSON returns 400</li><li>the model rejects scores of 101, -1 and 50.5</li></ul> |
| **Total** | **65** | |

### Frontend — `client/tests/`

| File | Tests | Covers |
|---|---:|---|
| `highlightText.test.js` | 9 | Splitting the submitted text into plain and highlighted parts: <ul><li>empty text and no matches</li><li>case-insensitive matching with original casing kept</li><li>every occurrence highlighted</li><li>overlapping phrases merged into one highlight listing both rules</li><li>separate phrases kept separate</li><li>line breaks, spaces and HTML-like text never changed</li><li>warnings without a phrase ignored</li></ul> |
| `filterAnalyses.test.js` | 7 | History search and filter: newest-first order kept; search by company name or job title (case-insensitive); risk level filter; search and filter combined; missing values; original list not modified |
| **Total** | **16** | |

React components, layout and dialogs have **no automated browser tests**, because no
browser-testing package is installed. Use the manual test cases below for them.

---

## 3. Manual test cases

Prerequisites:
- MongoDB is running.
- `npm run dev` is running in both `server/` and `client/`.
- The app is open at http://localhost:5173.

Expected scores below come from the detection rules and weights in
`server/utils/scamDetector.js`.

### Analyze Offer

| ID | Steps | Input | Expected result |
|---|---|---|---|
| M1 | Click **Load Sample Offer**, then **Analyze Offer** | Built-in fictional sample offer | Score **100 / 100**, **High Risk**, **8** warning signs. Phrases are highlighted in the submitted text. One warning card per rule. Recommendations and disclaimer are shown. A notification says the analysis was saved. |
| M2 | Paste the text and analyze | `We are pleased to offer you a Software Engineering Internship. The selection process includes two interview rounds. Please reply to our official email with your resume.` | Score **0**, **Low Risk**, 0 warning signs, general recommendations shown |
| M3 | Paste the text and analyze | `No interview required. You will get a guaranteed job with our partner company.` | Score **35**, **Moderate Risk**, 2 warnings (No interview required 20, Guaranteed job selection 15) |
| M4 | Paste the text and analyze | `We never charge registration fees. Never share your OTP with anyone.` | Score **0**, **Low Risk**: negated statements are not flagged |
| M5 | Paste the text and analyze | `REGISTRATION FEE is needed. ShArE yOuR oTp.` | Score **70**, **High Risk**; matched phrases keep the original casing |
| M6 | Leave the description empty (or spaces only) and click **Analyze Offer** | — | Inline error under the description field; no request is sent and nothing is saved |
| M7 | Type or paste a very long description | More than 10,000 characters | The field stops at 10,000; the counter shows `10,000 / 10,000` in red |
| M8 | Double-click **Analyze Offer** quickly | Any valid text | Only one analysis is created (check History) |
| M9 | After a result, click **Analyze Another Offer** | — | Empty form is shown, and keyboard focus moves to the description field |
| M10 | Click **Clear** | Any text in the form | All three fields are emptied |

### Dashboard

| ID | Steps | Expected result |
|---|---|---|
| D1 | Open `/` with no saved analyses | Stat cards show 0 and the "No analyses yet" empty state is shown with an **Analyze New Offer** button |
| D2 | Analyze M1, M2 and M3, then open `/` | Total 3, High 1, Moderate 1, Low 1; donut shows 33% each; average = (100 + 0 + 35) / 3 = **45** |
| D3 | Check **Recent analyses** | Up to 5 records, newest first; each **View** button is fully visible and opens that record's details on the History page |

### History

| ID | Steps | Expected result |
|---|---|---|
| H1 | Open `/history` | All saved analyses, newest first, with risk badges and date and time |
| H2 | Type part of a company name or job title in **Search** | Only matching rows; "Showing X of Y" updates |
| H3 | Choose a **Risk level** filter | Only that level is shown; combined with search if both are set |
| H4 | Use a search with no matches | "No analyses match your filters" with a **Clear filters** button |
| H5 | Click **View** on a row | Details dialog: gauge, risk badge, warnings (sensitive values shown as `[REDACTED]`), recommendations, disclaimer, and a note that the original text is not stored |
| H6 | Click **Delete**, then **Cancel** (or press Escape) | Dialog closes; the record is **still in the list** |
| H7 | Click **Delete**, then **Delete** | Record disappears from the list, the count updates, and an "Analysis deleted" notification appears |
| H8 | Stop the backend, click **Delete**, then **Delete** | The error message appears **inside** the dialog and the record stays in the list |

### Errors, layout and accessibility

| ID | Steps | Expected result |
|---|---|---|
| E1 | Stop the backend and reload any page | An error box ("Could not load the dashboard" / "Could not load the history") with a **Try again** button. In development the Vite proxy itself answers with an error status, so the message is usually "The server had a problem. Please try again." The "Cannot reach the ScamSense server…" message appears when the browser cannot reach the server at all. |
| R1 | Resize the window to about 375 px, 768 px and 1280 px wide | No horizontal page scrolling; tables become cards on narrow widths; View buttons always visible |
| R2 | At under 1024 px, click the ☰ menu button | Navigation drawer opens; Tab stays inside it; Escape closes it and focus returns to ☰ |
| A1 | Use only the keyboard (Tab, Shift+Tab, Enter, Escape) | A **Skip to content** link appears first; every control has a visible focus outline; dialogs keep focus inside and close with Escape |

### API checks (optional, with curl)

```bash
curl http://localhost:5000/api/health
curl http://localhost:5000/api/dashboard/stats
curl -X POST http://localhost:5000/api/analyze -H "Content-Type: application/json" -d "{\"jobDescription\":\"   \"}"
```

The last request should return **400** with
`{"success":false,"message":"Validation failed","errors":["jobDescription cannot be empty."]}`.
