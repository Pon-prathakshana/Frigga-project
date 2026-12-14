# ScamSense — Testing Guide

This guide explains how to run ScamSense's automated tests and the synthetic evaluation,
what each test covers, and a set of manual test cases for checking the application in a
browser.

All automated tests use Node.js's built-in **`node:test`** and **`node:assert/strict`**
modules. No test framework or extra package is required.

---

## 1. Running the automated tests

Run these from the repository root:

```bash
npm test --prefix server           # backend: 282 tests
npm test --prefix client           # frontend utilities: 32 tests
npm run build --prefix client      # production build check
npm run evaluate --prefix server   # synthetic-dataset evaluation (prints metrics)
```

Each command finishes on its own; none of them starts a long-running server.

**Last recorded run (14 December 2026):** server **282 passed, 0 failed**; client **32
passed, 0 failed**; client build succeeded with no errors.

| Command | Requires MongoDB? | What it runs |
|---|---|---|
| `npm test --prefix server` | Yes, for the 20 integration tests | `node --test` over `server/tests/*.test.js` |
| `npm test --prefix client` | No | `node --test` over `client/tests/*.test.js` |
| `npm run build --prefix client` | No | `vite build` (fails on compile errors) |
| `npm run evaluate --prefix server` | No | `server/evaluation/runEvaluation.js` |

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

The security tests (`security.test.js`) build the Express app with `createApp()` and do
**not** need MongoDB.

---

## 2. What the automated tests cover

### Backend — `server/tests/`

| File | Tests | Covers |
|---|---:|---|
| `scamDetector.test.js` | 37 | The original 8-rule `analyzeJobOffer()` (scoring version 1), unchanged: legitimate offer (0, Low Risk); fee + OTP = 70, High Risk; no interview + guaranteed job = 35; repeated keywords counted once; negative statements ignored; `isNegated` clause boundaries; all 8 rules (raw 165, capped at 100); each rule with its points; postal "pin code"; case-insensitive matching; risk level boundaries; empty and non-text input |
| `detectionV2.test.js` | 62 | <ul><li>**Contrast words:** "We never charge fees but pay a registration fee." and "Do not share your OTP but send your password." are flagged; however/although/yet also split clauses; a plain negation is still ignored</li><li>**Safety advice and educational text** ("Scammers often ask…", "Beware of fake recruiters…", "…is a common scam") is not flagged, but advice in one sentence does not hide a request in the next</li><li>**Rule 9** UPI, PhonePe (`Rs. 1,500/-`), QR code, Google Pay, gift card, USDT; not salary by bank transfer, a stipend paid via UPI, or "UPI fraud is common"</li><li>**Rule 10** Aadhaar/PAN, bank/IFSC, passport, debit card requests; not onboarding-day documents or safety advice</li><li>**Rule 11** refundable training charge, laptop deposit, ID card charges, verification fee; not "the company bears all training costs"</li><li>**Rule 12** shortener, IP, punycode, credentials, misleading subdomain; not the company's own site or subdomain, or a plain `.xyz` domain</li><li>**Rule 13** AnyDesk, TeamViewer QuickSupport, AnyDesk code; not "never install AnyDesk"</li><li>**Rule 14** "₹3,000 daily working only 1 hour", "Rs 50,000 per week by liking videos"; not normal stipends, CTC or salary text</li><li>**Overlap groups:** a fee paid via UPI counts 35 not 65; income rules count once; repeated phrases listed once; separate groups add up and cap at 100</li><li>a legitimate offer with salary, onboarding and safety text scores 0; a task-scam scores high; domain-mismatch findings add 20; unknown finding ids are ignored</li></ul> |
| `domainUtils.test.js` | 28 | Registrable domains (including `co.in`-style suffixes and IPs); 12 email format cases including over-254 characters; website parsing (adds `https://`, only http/https, invalid hosts) and detection of shorteners, IPs, punycode and credentials; personal email providers; link extraction and link issues, including the company's own subdomain and generic company words |
| `senderAnalysis.test.js` | 15 | No fields → "not compared"; Gmail is an observation, never a finding; matching domains are "consistent", never "verified"; different and look-alike domains are findings; the first email in the message is used when the field is empty; no comparison with only one side; each website structure issue; an unusual TLD alone is informational; message links on another domain; observations never contain the email or domain |
| `riskAssessment.test.js` | 14 | Separate content, penalty and overall scores; a complete ordinary message scores 0 with Information Available; a genuine PPO scores 0 with full details and 35 (penalty only) without; each missing item adds its weight; form fields count; short fragments and non-recruitment text are Not Assessed; overall never exceeds 100; boundaries 25/30 and 55/60; email/website mismatch adds 20; Gmail is not scored; a fictional-sample disclaimer is informational only |
| `transparencyCheck.test.js` | 42 | The fictional PPO internship: content score 0, Insufficient Information, all four checks failing, penalty 35, "generic signature" detail, recommendations and authenticity note; Information Available / Limited Information cases with their penalties; only true/false and fixed text returned; missing input is Not Assessed; generic and personal signatures; company name from the form or message; free email and WhatsApp links are not websites; ordinary offer wording adds 0 content points; 7 sample disclaimers detected and ordinary text not |
| `security.test.js` | 21 | Helmet headers and no `X-Powered-By`; the configured origin is allowed and others get no CORS permission; 400 for array bodies, nested objects, array fields, unknown fields, invalid email, invalid website, NUL characters, number descriptions and JSON-string bodies; 413 over 100 kb; malformed JSON returns a short message without a stack trace; 12-character IDs rejected; `isValidAnalysisId`; JSON 404; **429 after the analysis rate limit** while other endpoints are not limited; `parseAllowedOrigins` |
| `validateAnalysisInput.test.js` | 11 | Trimming; optional company name and job title; exactly 10,000 characters accepted; missing, empty, whitespace-only, non-text and too-long descriptions rejected; undefined/null body; non-text company name; job title over 200 characters |
| `validationAndLogging.test.js` | 17 | Strict mode: valid email and website trimmed; sender fields left out when not given; arrays, strings, unknown fields and object fields rejected; invalid or over-long email; `ftp` and spaced websites; line breaks in single-line fields; NUL in the description; line breaks and tabs still allowed in the description. Safe logging: emails, numbers, URLs and database credentials masked; name and code kept; never the stack; non-error values |
| `redactSensitive.test.js` | 7 | Emails, URLs, phone numbers and values after OTP/password/PIN are replaced with `[REDACTED]`; normal phrases unchanged; non-text input; `redactWarnings` changes only `matchedPhrase` |
| `evaluation.test.js` | 8 | The dataset has at least 30 messages, is balanced, and every item is well formed with a known label and status; confusion matrix, precision, recall, F1 and accuracy maths; 0 instead of NaN; the report covers every threshold and message. **No accuracy figures are asserted.** |
| `api.integration.test.js` | 20 | Against the test database: <ul><li>save and return an `id`; no description stored and phrases redacted; empty description → 400, nothing saved</li><li>history newest first; get by ID; invalid ID 400, missing ID 404; dashboard counts and average; delete then 404; malformed JSON 400; the model rejects 101, -1 and 50.5</li><li>transparency and `isSampleContent` returned and stored without contact values; a PPO message scores suspicious 0, penalty 25, overall 25</li><li>records without the transparency fields return `transparency: null`</li><li>the version 2 breakdown and sender observations are returned; the stored summary has no email, website, domains or description; history returns the stored version 2 fields</li><li>**a version 1 record is returned as version 1 and not recalculated**; the dashboard works with version 1 and 2 records together</li><li>unexpected fields are rejected without saving</li></ul> |
| **Total** | **282** | |

Some existing tests were changed in this upgrade because the behaviour they encoded was
changed on purpose: 9 tests in `transparencyCheck.test.js` (new check ids, weights and
penalties) and 2 in `api.integration.test.js` (the check id list, and the PPO message now
scoring 25 from the transparency penalty).

### Frontend — `client/tests/`

| File | Tests | Covers |
|---|---:|---|
| `highlightText.test.js` | 9 | Splitting the submitted text into plain and highlighted parts: empty text and no matches; case-insensitive matching with original casing kept; every occurrence; overlapping phrases merged; separate phrases kept separate; line breaks, spaces and HTML-like text never changed; warnings without a phrase ignored |
| `filterAnalyses.test.js` | 7 | History search and filter: newest-first order kept; search by company or job title; risk level filter; both combined; missing values; original list not modified |
| `senderAndBreakdown.test.js` | 16 | Recruiter email and company website validation (empty is allowed; invalid formats rejected); the score breakdown for version 2 records, version 1 records and capped scores; the "no indicators" text never says verified or safe |
| **Total** | **32** | |

React components, layout and dialogs have **no automated browser tests**, because no
browser-testing package is installed. Use the manual test cases below for them.

---

## 3. Synthetic evaluation

`npm run evaluate --prefix server` scores the 40 messages in
`server/evaluation/dataset.js` (20 labelled suspicious, 20 ordinary). All of them are
**fictional and were written for this project**.

- **Suspicious content** is compared with the suspicious/ordinary labels, at two
  documented thresholds: **≥ 30** (primary, the Moderate boundary) and **≥ 60** (strict,
  the High boundary).
- **The overall score ≥ 30** is reported for reference only, because it includes the
  transparency penalty.
- **The transparency status** is compared with an expected status written for each
  message.

Actual output of the last run (14 December 2026):

| Threshold | TP | FP | TN | FN | Precision | Recall | F1 | Accuracy |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Suspicious content ≥ 30 | 15 | 0 | 20 | 5 | 100.0% | 75.0% | 85.7% | 87.5% |
| Suspicious content ≥ 60 | 1 | 0 | 20 | 19 | 100.0% | 5.0% | 9.5% | 52.5% |
| Overall score ≥ 30 | 18 | 0 | 20 | 2 | 100.0% | 90.0% | 94.7% | 95.0% |

Misclassified at the primary threshold (suspicious content score below 30):

| ID | Case | Content score |
|---|---|---:|
| S06 | Aadhaar, PAN and bank details before the interview | 25 |
| S07 | "Do not share your OTP … but send your net banking password" | 0 |
| S09 | Starter kit bought from an "approved vendor" | 20 |
| S13 | Look-alike recruiter email domain | 20 |
| S19 | Task scam with a ₹500 deposit | 20 |

Transparency status agreement: **38 / 40**. O12 and O13 were expected to be "Limited
Information"; the check reports "Insufficient Information" because three items are
missing.

No ordinary message reached 30 at any threshold; the highest overall score for an
ordinary message was 20.

> **Limitations of this evaluation.** The dataset is small, synthetic and written by the
> same developer who wrote the rules, so the results are likely optimistic. They show how
> the rules behave on these examples only and **do not establish real-world accuracy**.
> The dataset was not tuned after seeing the results: the misses above are reported as
> they are.

---

## 4. Manual test cases

Prerequisites:
- MongoDB is running.
- `npm run dev` is running in both `server/` and `client/`.
- The app is open at http://localhost:5173.

Expected scores below come from the rules and weights in `server/utils/scamDetector.js`
and `server/utils/transparencyCheck.js`. "Not Assessed" means the text is shorter than
25 words or has fewer than 2 recruitment terms, so no transparency penalty applies.

### Analyze Offer

| ID | Steps | Input | Expected result |
|---|---|---|---|
| M1 | Click **Load Sample Offer**, then **Analyze Offer** | Built-in fictional sample offer | Overall **100 / 100**, **High Risk**, and a **Sample Content** badge. Phrases are highlighted. One warning card per detected rule; overlapping ones are marked **Already counted (0 points)**. The **Analysis breakdown** shows the content score and penalty |
| M2 | Paste the text and analyze | `We are pleased to offer you a Software Engineering Internship. The selection process includes two interview rounds. Please reply to our official email with your resume.` | Suspicious content **0**, transparency penalty **35**, overall **35**, **Moderate Risk**; transparency **Insufficient Information**. The breakdown explains the 35 points are uncertainty from missing information, not fraud |
| M2a | As M2, but also fill **Company name** `Acme Technologies`, **Recruiter email** `priya.sharma@acmetech.com`, **Company website** `https://acmetech.com` | Same text | Penalty drops to **5** (only the named recruiter is missing), overall **5**, Low Risk; the email and URL observations say the domains are **consistent**, never "verified" |
| M3 | Paste the text and analyze | `No interview required. You will get a guaranteed job with our partner company.` | **35**, **Moderate Risk**, 2 warnings (No interview required 20, Guaranteed job selection 15); transparency **Not Assessed** |
| M4 | Paste the text and analyze | `We never charge registration fees. Never share your OTP with anyone.` | **0**, **Low Risk**; "No known risk indicators detected", with text saying this does not mean the offer is verified or safe |
| M5 | Paste the text and analyze | `REGISTRATION FEE is needed. ShArE yOuR oTp.` | **70**, **High Risk**; matched phrases keep their casing |
| M6 | Leave the description empty (or spaces only) and click **Analyze Offer** | — | Inline error under the description; no request sent, nothing saved |
| M7 | Type or paste a very long description | More than 10,000 characters | The field stops at 10,000; the counter shows `10,000 / 10,000` in red |
| M8 | Double-click **Analyze Offer** quickly | Any valid text | Only one analysis is created (check History) |
| M9 | After a result, click **Analyze Another Offer** | — | Empty form; focus moves to the description field |
| M10 | Click **Clear** | Any text in all fields | All five fields are emptied |
| M11 | Leave company name empty, paste the text and analyze | A message with congratulations, "You have been selected", a hybrid internship, a conditional pre-placement offer (PPO) and a final `Regards,` / `HR Team` signature, with no company, email, phone or website | Suspicious content **0**, penalty **35**, overall **35**, **Moderate Risk**. Transparency **Insufficient Information**, all four items missing (+15, +5, +10, +5), the signature item says it is generic |
| M12 | Paste the text and analyze | `Thank you for interviewing with Acme Technologies Pvt Ltd for the Software Engineer internship. We are pleased to offer you the role. Write to priya.sharma@acmetech.com with questions or visit https://acmetech.com/careers.` then `Best regards,` / `Priya Sharma` on separate lines | **0**, Low Risk; transparency **Information Available** with all four items found |
| M13 | Paste M11's text plus a final line `FICTIONAL SAMPLE — NOT AN ACTUAL OFFER` | | Same scores as M11, plus a **Sample Content** badge |
| M14 | Paste the text and analyze | `We never charge fees but pay a registration fee.` | **35**, Moderate Risk: the "but" starts a new clause, so the fee request is flagged |
| M15 | Paste the text and analyze | `Scammers often ask for a registration fee. Beware of fake recruiters asking you to share your OTP.` | **0**: safety advice is not flagged |
| M16 | Paste the text and analyze | `Pay the ₹500 registration fee via UPI.` | Content **35**, not 65: the UPI warning is shown as **Already counted** under the fee rule |
| M17 | Use M12's text, with **Recruiter email** `hr.acme@gmail.com` and **Company website** `https://acmetech.com` | | The observations note a **personal email address** as information only; no points are added for it |
| M18 | Use M12's text, with **Recruiter email** `careers@acme-tech-hiring.com` and **Company website** `https://acmetech.com` | | The observations report that the domains differ (or look like an imitation); **+20** content points (Contact domain inconsistent with company website) |
| M19 | Type `priya@` in **Recruiter email**, or `not a site` in **Company website**, and click **Analyze Offer** | | Inline error under that field; no request sent |
| M20 | Paste a message with `https://bit.ly/abc123` | | Warning "Suspicious or misleading link" (+15). The link is never opened |

### Dashboard

| ID | Steps | Expected result |
|---|---|---|
| D1 | Open `/` with no saved analyses | Stat cards show 0 and the "No analyses yet" empty state with an **Analyze New Offer** button |
| D2 | Analyze M1, M3 and M4, then open `/` | Total 3, High 1, Moderate 1, Low 1; donut 33% each; average = (100 + 35 + 0) / 3 = **45** |
| D3 | Check **Recent analyses** | Up to 5 records, newest first; each **View** opens that record's details |
| D4 | With older (version 1) records already saved, analyze a new message | The dashboard still loads and counts both. The average mixes both versions (see the README limitations) |

### History

| ID | Steps | Expected result |
|---|---|---|
| H1 | Open `/history` | All saved analyses, newest first, with risk badges and date and time |
| H2 | Type part of a company name or job title in **Search** | Only matching rows; "Showing X of Y" updates |
| H3 | Choose a **Risk level** filter | Only that level; combined with search if both are set |
| H4 | Use a search with no matches | "No analyses match your filters" with a **Clear filters** button |
| H5 | Click **View** on a new (version 2) record | Gauge, risk badge, **Analysis breakdown**, transparency check with points, **Email and URL observations** (no email or domain is shown, because they are not stored), warnings (`[REDACTED]` where needed), recommendations, disclaimer, and a note that the original text is not stored |
| H5a | Click **View** on a record saved before this upgrade | Its original score is shown unchanged, with a note that it was scored with version 1 (suspicious content only). A record saved before the transparency check shows "Transparency check not available" |
| H6 | Click **Delete**, then **Cancel** (or press Escape) | The record is **still in the list** |
| H7 | Click **Delete**, then **Delete** | The record disappears, the count updates, and an "Analysis deleted" notification appears |
| H8 | Stop the backend, click **Delete**, then **Delete** | The error appears **inside** the dialog and the record stays |

### Errors, layout and accessibility

| ID | Steps | Expected result |
|---|---|---|
| E1 | Stop the backend and reload any page | An error box with a **Try again** button. Through the Vite proxy the message is usually "The server had a problem. Please try again." |
| R1 | Resize to about 375 px, 768 px and 1280 px wide | No horizontal page scrolling; the breakdown tiles stack on narrow widths; tables become cards; View buttons always visible |
| R2 | At under 1024 px, click the ☰ menu button | Drawer opens; Tab stays inside; Escape closes it and focus returns to ☰ |
| A1 | Use only the keyboard | **Skip to content** first; visible focus outlines; the email and website errors mark their fields as invalid and are linked to them (`aria-describedby`); dialogs keep focus and close with Escape |

### API and security checks (optional, with curl)

```bash
curl http://127.0.0.1:5000/api/health
curl -X POST http://127.0.0.1:5000/api/analyze -H "Content-Type: application/json" -d "{\"jobDescription\":\"   \"}"
curl -X POST http://127.0.0.1:5000/api/analyze -H "Content-Type: application/json" -d "{\"jobDescription\":\"Hello\",\"admin\":true}"
curl -i http://127.0.0.1:5000/api/history/123
```

- The first POST returns **400** with `"errors":["jobDescription cannot be empty."]`.
- The second returns **400** with `Unexpected field: admin`.
- The history request returns **400** (invalid ID).
- Sending more than 20 analysis requests within a minute returns **429**.
- `curl -i` responses include Helmet headers and no `X-Powered-By`.
- The API is not reachable from another machine on the network (it listens on
  `127.0.0.1`).
