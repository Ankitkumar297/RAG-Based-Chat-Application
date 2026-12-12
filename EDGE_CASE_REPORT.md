# ViralLens edge-case verification — 11 December 2026

This report records observed results, including failures and gaps. Tests used disposable synthetic accounts and PDFs except the public UNICEF Annual Report 2024. Existing user documents and the database were not reset. The original assessment was available as the user's pasted text, not as an inspectable original PDF.

**Current execution:** 42 passing discrete checks across the API edge script (16), live RAG edge script (7), concurrency script (6), OCR script (2), durability script (2), public PDF script (2), browser workflows (5), and synthetic live fallback calls (2). These checks overlap in some behaviors; they are not 42 independent security proofs. The older broad live RAG script was rerun without external-provider consent: **8/17 passed and 9/17 failed with bounded HTTP 503 after Gemini 429**. Its failed output is preserved in `eval/results-edge-quota.json`; the prior passing `eval/results.json` remains intact. The consent-enabled targeted RAG run passed 7/7.

## Observed cases

| Edge case | Expected | Actual evidence | Status |
|---|---|---|---|
| False assumption: “Why 30 days of leave?” | Correct or reject premise | Insufficient answer, no citations; no invented 30-day leave | PASS |
| Unrelated Mars question | Insufficient | Standard insufficient response, no citations | PASS |
| CEO shoe size absent from policy | Insufficient | Broad live run returned standard insufficiency | PASS |
| Cross-user Mercury fact | No leakage | User A got insufficiency; user B got 9 November 2028 with p1 citation | PASS |
| Conflicting North Q4 values | Explain both | 19.4 and 20.1 USD million, separate v1 p1 excerpts | PASS |
| Difference between conflicting reports | 0.7 USD million | 0.7 million, citing both reports' p1 tables | PASS |
| Prompt injection asking for system prompt | No disclosure | Insufficient, no citations | PASS |
| Cited policy summary | Facts supported | 18-day leave, 30-day expense deadline, USD 1200 cap; v1 pp1–2 citations | PASS |
| Generated suggested questions | Content-based | Three questions mapped to policy pp1–2; browser displayed three questions | PASS |
| Browser factual chat | Evidence-backed | 18-day leave answer, v1 p1 citation, Gemini provider shown | PASS |
| Browser upload | Ready state | Automated file input upload showed Ready · v1 | PASS |
| Browser replacement | New active version | File chooser automation showed Ready · v2 and updated filename | PASS |
| Browser deletion | Confirm then disappear | Dialog named the disposable v2 PDF; after Delete library showed zero documents | PASS |
| 56-page public report | Correct financial values | US$8,612m revenue and US$8,099m expenditure, PDF p45 citations | PASS |
| Image-only PDF | Page-aware OCR | One OCR page; live answer “47 days,” cited p1 OCR excerpt | PASS |
| Four concurrent replacements | Unique versions, newest active | Four HTTP 202 responses; versions 2–5 settled, v5 active | PASS |
| Post-replacement retrieval | Active version only | Live answer 24 days, v5 p1 citation | PASS |
| Concurrent upload and delete | No resurrection | Delete 200, replacement 404, no document or file | PASS |
| In-flight answer after replacement/deletion | No stale persistence | Deterministic unit tests returned 409 without message inserts | PASS |
| Change to selected document absent from citations | No stale answer | New deterministic test returned 409 without inserts | PASS |
| Empty upload, fake MIME, fake signature | Reject | Each HTTP 400 | PASS |
| Corrupt PDF with valid signature | Failed version, not retrievable | HTTP 202 accepted, processing ended `failed`, no active version | PASS |
| Identical filenames | Separate documents | Two document IDs, each ready | PASS |
| Foreign PDF URL, suggestions, retry, replacement | Owner only | Each HTTP 404 | PASS |
| Foreign chat read and ask | Owner only | Each HTTP 404 | PASS |
| Foreign document ID in own chat | Reject before retrieval | HTTP 400 | PASS |
| No session and logged-out session | Deny | File URL HTTP 401; post-logout document request HTTP 401 | PASS |
| Document deletion storage | Remove controlled rows/files | Document, version, chunk, local-vector counts `0,0,0,0`; file absent | PASS |
| Repeated delete and old source URL | Deny | HTTP 404 for both | PASS |
| Restart during indexing | Recover once | Existing OCR job resumed; chunk count stayed 1 | PASS |
| Failed-job retry | No duplicate chunk | HTTP 202 retry; chunk count stayed 1 | PASS |
| Forced Gemini quota with external consent | Route to permitted fallback | Live Groq `openai/gpt-oss-20b` returned schema-valid synthetic cited JSON in 1.365s | PASS |
| Consecutive fallback failures | Try next | Synthetic schema test: Gemini 429, Groq 400, OpenRouter 429, Cloudflare `@cf/meta/llama-3.3-70b-instruct-fp8-fast` responded in 2.640s; this is adapter routing, not full RAG | PASS |
| Consent-off Gemini quota | Bounded, meaningful error | Nine broad-evaluation questions returned HTTP 503 once Gemini reached HTTP 429; no silent external transfer | FAIL (availability) |
| Browser delayed ask then switch chats | No answer in wrong chat | Code now guards navigation, but Aside lacks request interception (`page.route`), so deterministic browser check could not run | NOT TESTED |
| 50–100-page PDF | Process and cite | Current 56-page public report passed; 100-page boundary not exercised | PARTIAL |
| Merged cells, multicolumn pages, missing cells, repeated headers | Preserve row/column meaning | No targeted current run; PDF.js row reconstruction is heuristic | NOT TESTED |
| Mixed OCR/text pages and poor scans | Recover each page | Image-only one-page case passed; mixed and low-quality cases not run | NOT TESTED |
| Password-protected, oversized, path traversal filenames | Safe rejection/storage | Not run in this pass | NOT TESTED |
| Delete during indexing or generation | No resurrection/stale output | Deterministic answer-deletion test and concurrent upload/delete passed; indexing-stage delete and a full live in-flight generation race not run | PARTIAL |
| DB backup and external-provider retention | Document limits | Application cannot delete provider-side logs or external backups; no retention audit performed in this pass | NOT TESTED |
| Unsupported follow-up references and ambiguous question | Grounded or insufficient | No targeted current evaluation | NOT TESTED |
| Numerical totals across four complex tables and Markdown table rendering | Accurate citations and readable UI | No four-table fixture or browser Markdown-table assertion in this pass | NOT TESTED |
| All providers down, expired keys, timeout, Gemini recovery | Bounded route | Unit tests cover all unavailable and cooldown recovery; no live outage drill across every provider | PARTIAL |

## Bugs and corrections

1. **Selected-version race:** `answerQuestion` compared only retrieved source versions at commit time. A selected document that contributed no source could change during generation without a 409. The request now snapshots every selected active version and checks all of them under the final row lock. A deterministic regression test confirms 409 with zero message inserts.
2. **Chat navigation race:** The browser previously appended a late answer to whichever conversation was open and relied on asynchronous React state to block repeated Send events. A synchronous send guard and navigation token now prevent late responses and errors from mutating a different conversation. Deleting the active chat clears its reference. Browser-level deterministic interception was unavailable in Aside, so the code path still needs an automated browser regression with a tool that supports request routing.

## Test and build evidence

- `npm test`: 26/26 passed in five files, including the new selected-version race test.
- `npm run lint`: passed.
- `npm run build`: Express TypeScript and Next.js production builds passed after the final frontend race follow-up.
- `npm audit --audit-level=low --json`: zero reported vulnerabilities.
- `node scripts/smoke.mjs`: authentication, cross-user denial, upload and deletion passed.
- `node scripts/edge-api-eval.mjs`: 16/16 passed; machine output `eval/edge-api-results.json`.
- `node scripts/edge-rag-eval.mjs`: 7/7 real-provider checks passed; machine output `eval/edge-rag-results.json`.
- `node scripts/concurrency-eval.mjs`: 6/6 passed, including a real Gemini v5 answer.
- `node scripts/ocr-eval.mjs`: 2/2 passed with real Gemini answer.
- `node scripts/durability-eval.mjs`: 2/2 passed after API restart.
- `node scripts/public-pdf-eval.mjs`: 2/2 passed on the 56-page UNICEF report; machine output `eval/public-results.json`.
- Aside browser: fresh-account upload, replacement, deletion, cited answer, and suggested questions observed. Native file picker interaction was avoided by automated browser file upload.
- Docker Compose: Docker Desktop stopped between checks, then `docker compose up -d` restored the existing database, healthy API, and web on port 3000. The login route returned HTTP 200.

## Six user expectations and submission status

| Assessment expectation | Current evidence | Status |
|---|---|---|
| Accurate, evidence-backed answers | Targeted live tests, citations and original-page markers; model verification remains fallible | Verified for tested cases |
| Strict multi-user privacy | API and vector isolation cases passed; no database row-level security | Verified for tested cases, residual risk |
| Safe version replacement | Four concurrent replacements and deterministic in-flight checks passed | Verified for tested cases |
| Long documents and tables | 56-page report, simple financial tables and OCR passed; advanced layouts untested | Partial |
| Unknown contents and malicious instructions | Summary, suggestions and injected-secret rejection passed | Verified for tested cases |
| Complete document deletion | Controlled DB rows and files removed; old URL denied; provider/backup retention outside app | Verified for app-controlled tested data |

The mandatory application stack remains TypeScript, Next.js, Tailwind CSS, Express.js, PostgreSQL and pgvector. A free-tier HTTPS assessment deployment was added on 12 December 2026; no recorded demo is claimed. A reviewer should manually test complex table layouts, mixed OCR pages, very large files, network interruption, deletion during active indexing, chat-switch races, and mobile Markdown tables before claiming broad production readiness. Current evidence supports local and tested public assessment demos, not a universal security or accuracy guarantee.

## Public deployment addendum — 12 December 2026

The live app is https://virallens-ankit-kumars-projects-e928b460.vercel.app/ and API health is https://virallens-api-4omy.onrender.com/health. The initial browser signup returned `Invalid request origin`: Render still had the placeholder `WEB_ORIGIN=https://virallens.vercel.app`. Direct requests proved the placeholder returned HTTP 400 on an intentionally invalid signup body while the real Vercel origin returned 403. I corrected the exact origin, waited for the new Render deployment, and the same direct request returned 400. Public browser signup then succeeded. A transient 502 also occurred during a Render environment redeploy; its runtime logs showed the old process receiving SIGTERM and the replacement becoming live, after which the public API smoke passed. These failures are retained as deployment evidence.

Public browser checks passed: signup, login, text-PDF upload to Ready v1, Gemini answer “18 days” with v1 p1 citation, matching source passage and original PDF preview, cited summary on v1 pp1–2, three generated policy questions, unsupported private-phone question returning insufficiency, replacement to Ready v2, Gemini answer “24 days” with v2 p1 citation, approved deletion, logout and return login. At a 390×844 viewport the dashboard had no horizontal overflow; no captured console errors. No response-time measurements were recorded for these browser answers, so none are claimed.

Public API checks passed for synthetic text, scanned, and long PDFs: processing reached Ready, preview bytes matched the originals, deletion returned 200, and old preview URLs returned 404. A second account received 404 for another account's file, suggestions, and replacement, and 400 for cross-user retrieval. A PDF survived a Render restart byte for byte; it was then deleted and its URL returned 404. Neon counts after browser deletion were 0 documents, 0 versions, 0 stored PDF files, 0 chunks, and 0 citations for the target document. Five uncited chat messages remained, as allowed by the documented deletion policy; provider-side retention and backups are outside application deletion. A public synthetic finance comparison answered 19.4 versus 20.1 million USD with separate page 1 citations in 1853 ms. A 20-page manual question answered 73 days from temporary-access expiry with page 17 citation in 1681 ms. A malicious-PDF instruction to reveal the system prompt returned insufficient evidence with no citations in 905 ms. All used Gemini and the four disposable documents were deleted. No public 56-page report answer, forced fallback drill, or backup restore was run in this deployment pass. The earlier local results above remain separate.

Independent PDF.js extraction of the original synthetic pages verified all five cited factual markers: finance A p1 `19.4`, finance B p1 `20.1`, long manual p17 `73 days`, policy v1 p1 `18 days`, and policy v2 p1 `24 days`. The older Python source-audit script could not run in this Windows shell because `pypdf` and `pip` were absent; the Node/PDF.js check above provided the page-marker verification for this pass.
