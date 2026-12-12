# ViralLens — Chat With Your Documents

## Project overview

ViralLens is a reviewer-runnable document intelligence application for people who need answers traceable to their own PDF pages. A free-tier HTTPS deployment is available for assessment testing; local Docker Compose remains the most reliable way to run it. The six core expectations are evidence-backed answers, private user data, safe document replacement, long-PDF and table handling, guidance on unknown documents with prompt-injection resistance, and application-controlled deletion.

## Core features and technology stack

Account signup/login/logout, private chat history, multi-PDF upload, processing status, active-version replacement, deletion, page citations, source preview, summaries, suggested questions, and multi-document comparison are implemented. The stack is TypeScript throughout, with Next.js, Tailwind CSS, Express.js, PostgreSQL, pgvector, and Docker Compose. Gemini is the primary generation and embedding provider. Consent-gated generation adapters cover Groq, OpenRouter, Cloudflare Workers AI, Cohere, restricted NVIDIA trial evaluation, and optional local Ollama. A separate local MiniLM vector index handles Gemini embedding failures without mixing vector spaces.

## Quick start

Prerequisites: Docker Desktop or Docker Engine with Compose, internet access for the first image build, and a Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey). Copy `.env.example` to `.env`, set `GEMINI_API_KEY`, then run `docker compose up --build`. Open [http://localhost:3000](http://localhost:3000); the proxied health route is [http://localhost:3000/api/health](http://localhost:3000/api/health). Use `docker compose down` to stop while retaining the named data volumes. Do not run `docker compose down -v` if you want to preserve documents and chats. Check `docker compose ps` and `docker compose logs api web db` when startup fails. Port 3000 must be free. Optional provider keys remain backend-only and are listed in `.env.example`; external fallback requires per-account consent.

The latest focused verification, observed failures, and remaining manual checks are in [EDGE_CASE_REPORT.md](EDGE_CASE_REPORT.md). It covers disposable-account isolation, browser upload/replacement/deletion, live citations, a 56-page public report, OCR, recovery, and concurrent operations. The report also preserves nine bounded provider errors after Gemini quota exhaustion in a consent-off run. External document transfer remains disabled for new accounts until the user enables fallback consent.

## Live assessment deployment (12 December 2026)

- App: [ViralLens HTTPS workspace](https://virallens-ankit-kumars-projects-e928b460.vercel.app/)
- API: [Render health endpoint](https://virallens-api-4omy.onrender.com/health)
- Source: [GitHub repository](https://github.com/Ankitkumar297/RAG-Based-Chat-Application)

Next.js runs on Vercel and forwards same-origin `/api` requests to the Express Docker service on Render. A separate Neon PostgreSQL 17 project hosts pgvector data and private PDF bytes. Production sets `DOCUMENT_STORAGE=database`, so document files survive Render restarts and are removed in the same database transaction as document versions. Local Compose continues using its private upload volume. The Render service is the $0 Free 0.1 CPU/512 MB plan; Vercel and Neon are on free plans. No paid resources were enabled. Neon Free's 1 GB project storage includes PDFs and vectors. Render can sleep after 15 idle minutes, takes time to wake, and can suspend a free service for excess outbound traffic. These limits make this an assessment deployment, not an availability or backup guarantee. [Render free limits](https://render.com/docs/free), [Neon free storage](https://neon.com/blog/neon-free-plan-1-gb-per-project).

Deployment steps: create a separate Neon project with PostgreSQL and pgvector, create a Render Docker web service from `Dockerfile.api` on the Free plan, and set backend-only `DATABASE_URL`, `GEMINI_API_KEY`, `DOCUMENT_STORAGE=database`, `WEB_ORIGIN` to the exact Vercel HTTPS origin, and `NODE_ENV=production`. Set `LOCAL_EMBED_OFFLINE=1`, `LOCAL_EMBED_CACHE_DIR=/app/model-cache`, `OCR_CACHE_DIR=/tmp/ocr-cache`, and the documented upload/OCR limits. The API migrates the schema at startup. Create a Vercel Next.js project with root directory `apps/web` and `API_INTERNAL_URL` set to the Render HTTPS URL. Keep optional provider keys on Render only; each account must opt in before external fallback receives retrieved passages. The deployment does not migrate local user data. Never import the local `.env` wholesale because its Compose database URL and origins differ.

Public verification used only disposable accounts and synthetic PDFs: browser signup/login/logout, upload, Gemini policy answer (18 days, v1 p1), cited summary (v1 pp1–2), three generated questions, insufficient evidence for a private phone number, v2 replacement answer (24 days, v2 p1), original-PDF preview, and approved deletion all worked. Direct public API checks processed text, scanned, and long synthetic PDFs, returned byte-identical previews, and denied cross-user file/suggestion/replacement/retrieval requests. A file survived a Render restart byte for byte and was subsequently deleted. Neon queries confirmed zero deleted file/chunk/citation rows. Five uncited chat messages remained after browser document deletion, consistent with the documented application deletion policy. Mobile at 390×844 showed no horizontal overflow; no browser console errors were captured. See [EDGE_CASE_REPORT.md](EDGE_CASE_REPORT.md) for exact limits and results. A public synthetic finance-table comparison, 20-page manual fact, and malicious-instruction question also passed with real Gemini calls; a public 56-page report answer, forced provider-fallback drill, backup restore, and third-party retention audit were not performed in this deployment pass.

ViralLens is a TypeScript document chat application. Users can register, upload PDF files, select several documents, ask questions, inspect cited passages and source pages, replace documents, and delete documents. The backend uses Express, PostgreSQL with pgvector, Gemini embeddings and generation; the frontend uses Next.js and Tailwind CSS.

## Start

1. Copy `.env.example` to `.env`. Set `GEMINI_API_KEY`. `GEMINI_GENERATION_MODEL` defaults to `gemini-3.5-flash-lite`. Do not commit `.env`.
2. Run `docker compose up --build`.
3. Open <http://localhost:3000>.

Docker Compose starts PostgreSQL, the API (which runs the schema migration on startup), and the frontend. Database and uploaded PDFs use persistent Docker volumes. Health checks gate frontend startup. The Docker path requires Docker Desktop and a working Gemini API key. Local development requires Node.js 24 and PostgreSQL 17 with pgvector; run `npm install`, `npm run dev -w apps/api`, and `npm run dev -w apps/web` in separate terminals.

For a clean-start check, an isolated `virallensreview` Compose project was built with fresh volumes. PostgreSQL and the API became healthy, nine public tables were created by migration, `/api/health` returned 200, and `node scripts/smoke.mjs` passed. The disposable review volumes were removed; the original local stack and data-backed volumes were restored. This verifies local Compose startup, not a hosted deployment.

## System architecture

```mermaid
flowchart LR
  Browser --> Next[Next.js and Tailwind UI]
  Next -->|session cookie and same-origin proxy| API[Express API]
  API -->|authentication and ownership| DB[(PostgreSQL + pgvector)]
  API --> PDF[PDF.js extraction and OCR]
  PDF --> Files[(Private PDF volume)]
  PDF --> Embed[Gemini or local MiniLM embeddings]
  Embed --> DB
  API --> Retrieve[User and active-version scoped retrieval]
  Retrieve --> DB
  Retrieve --> Generate[Gemini-first generation and permitted fallback]
  Generate --> Verify[Citation and grounding validation]
  Verify --> DB
  Verify --> Next
```

The schema is in `apps/api/sql/001_init.sql`. Users own documents and chats. Documents have versions with their original filenames; chunks point to a specific version. The active version pointer determines retrieval eligibility. Citations point to chunks, versions, document IDs and pages. Sessions are opaque random tokens stored as SHA-256 hashes in the database and sent in HTTP-only cookies. Passwords use Argon2id.

## API

`/auth/signup`, `/auth/login`, `/auth/logout`, `/auth/me`; `/documents` for list, upload and delete; `/documents/:id/versions/:versionId/file` for private PDF viewing; `/chats` for list and create; `/chats/:id` for history; `/chats/:id/ask` for questions. Uploads use multipart field `file` and optional `documentId` for replacement. Questions use `{question, documentIds}`.

## RAG pipeline and document lifecycle

PDF.js extracts text page by page. Content is grouped by approximate visual row, preserving a line's reading order and separating cells with `|`. Chunks remain page specific, around 1,400 characters with overlap. Gemini creates 768 dimensional embeddings in batches of eight. Retrieval takes up to six semantic and six keyword candidates, merges them with reciprocal rank scoring, and sends at most eight passages to generation. Both candidate queries are scoped in SQL to the authenticated user and active versions. The answer model returns schema-constrained JSON with passage indices, which the API validates against retrieved passages before storing citations. Unsupported citation indices produce an insufficient-evidence response; malformed provider output returns an error. Full retrieved chunks are retained in citation excerpts so the supporting line is not cut off. The original private PDF opens at the cited page.

Document text is treated as untrusted data in a separate prompt section and has no tool access. This lowers prompt injection risk but cannot guarantee perfect model behavior. The system does not pass old chat messages to the answer model, so replacement and deletion do not feed stale answers into new generations. A successfully processed replacement activates atomically; a failed replacement leaves the previous version active. Answers recheck selected active versions inside their save transaction and return HTTP 409 if a version changed during generation. Deletion removes document rows, versions, chunks, embeddings, citations and assistant answers that cited the document in one database transaction, then removes original files. A file removal failure is reported as `fileCleanupPending`; this requires manual cleanup of the private volume. Existing user questions and uncited answers can remain in chat history, so this is not a complete data erasure guarantee.

Gemini receives extracted passages and questions to process and may retain data according to Google's applicable terms. The application makes no claim of zero retention. Docker backups and provider data must be managed separately.

## Privacy, security, and limits

All protected routes authenticate the session; document, chat and file routes check ownership. SQL parameters prevent injection. PDFs require the correct MIME type and `%PDF-` signature. Uploads are limited to 20 MB and 300 pages by default. Filenames are never used as storage paths. Helmet, exact-origin CORS, same-site cookies, rate limiting and input validation are enabled. Production deployments need HTTPS termination, a private database, durable backup policy, strict network controls and operational monitoring.

PDF.js extraction is imperfect for complex tables and multi-column layouts. Image-only pages use English Tesseract.js OCR after PDF.js rendering; OCR results preserve PDF page numbers. OCR is limited to 40 pages by default and can misread poor scans, handwriting, and tables. Processing state and original PDF files persist. API startup resumes interrupted versions, and failed versions can be retried without duplicate stored chunks. Batching and bounded backoff helped a 56-page, 102-chunk public report succeed after an initial Gemini 429, but provider quotas can still delay or fail large uploads. A same-origin Next.js route handler forwards uploads and long-running questions to Express; the former rewrite timed out after roughly 30 seconds. A 12,438,263-byte PDF upload passed through the new handler. A separate Gemini check tests each factual answer against cited passages and falls back to insufficient evidence when it rejects support. This model judgement is fallible and cannot prove every claim. These are the largest product risks.

## Technical decisions and trade-offs

PostgreSQL/pgvector keeps ownership joins, vectors, and version activation in one transactional store; a separate vector service would scale independently but introduce another authorization and synchronization boundary. Server-side sessions reduce exposure compared with browser-stored JWTs but require a database lookup. PDF.js enables TypeScript page-aware extraction but its row reconstruction is heuristic for dense tables and multiple columns. The separate Gemini and local vector indexes preserve embedding-space correctness at the cost of extra storage and potentially different rankings. Persisted version jobs recover after API restarts without a queue service, but a distributed worker fleet would scale better.

## What was intentionally not built

A distributed job queue, database row-level security, reliable text-coordinate highlighting inside original PDFs, formal claim entailment, and a full automated Playwright suite were outside this assessment's scope. The app offers cited excerpts and page navigation. `DEMO.md` is a recording script; no demo video is claimed.

## Biggest product risks

Model-based citation checking can still accept misleading answers. Complex tables and poor scans may lose row/column meaning. Free-tier quotas and provider outages can return bounded errors. Third-party providers and backups may retain data after application deletion. Concurrent operations are guarded in tested races, but heavier distributed workloads and deletion during active indexing require more validation. The free hosted deployment has HTTPS, but lacks a verified backup/restore plan, formal monitoring, and a privacy policy.

## Verification

After startup, run `npm ci`, `npm test`, `npm run lint`, `npm run build`, and `node scripts/smoke.mjs`. Live scripts under `scripts/` create disposable accounts and consume provider quota. The final focused pass recorded 42 passing checks, including 7/7 targeted live RAG answers and 2/2 results from the public [UNICEF Annual Report 2024](https://www.unicef.org/media/172241/file/unicef-annual-report-2024-en.pdf). A broader consent-off rerun passed 8/17 before Gemini quota caused nine bounded HTTP 503 responses. The final unit suite passed 26/26, lint and both production builds passed, and `npm audit` reported zero vulnerabilities. The exact answers, citations, failed cases, and untested scenarios are in [EDGE_CASE_REPORT.md](EDGE_CASE_REPORT.md) and `REQUIREMENTS.md`.


## New document guidance and recovery

Each ready document has Summary and Suggest questions controls. Summary fills a prompt that runs through the same user-scoped, active-version RAG path as chat; the final answer requires citations and an independent grounding check. Suggested questions are generated from up to four chunks of the document's active version and carry source page numbers. Selecting two or more documents exposes Compare selected documents, which fills a conflict-aware prompt; the existing RAG evaluation verified separate citations for conflicting reports.

Processing versions remain in the database across restarts. The API resumes them from the private PDF volume at startup, skips already indexed chunk positions, and uses a unique chunk index to prevent duplicates. A failed version can be retried by its owner through the Retry button or the POST /documents/:id/versions/:versionId/retry API route. The OCR language cache contains public model data only and is stored separately from document text. MAX_OCR_PAGES defaults to 40; OCR_CACHE_DIR selects its cache location.

Latest evidence and limitations are in REQUIREMENTS.md. The live image-only PDF OCR answer, restart recovery, and idempotent retry passed. Live summary and repeated comparison attempts were blocked by Gemini HTTP 429 after bounded retries. Highlighting text inside the original PDF viewer is not available; use the page link and source passage panel.

## Gemini quota and request deadlines

Gemini embedding and generation have separate quotas. If Gemini reports an exhausted daily embedding quota, chat and summaries now return HTTP 429 promptly with the provider's approximate retry time. The browser restores the question and shows that message. This does not bypass embedding or substitute an unrelated vector. Transient provider failures get at most one retry within a 30-second provider-call budget. Answer requests have a 65-second API deadline; the Next.js proxy and browser use 70- and 75-second deadlines. An aborted answer is checked before its save transaction so it cannot persist after timeout. Suggested questions use generation only and can work while embedding quota is exhausted.

On 11 December 2026 the configured key exhausted its `gemini-embedding-001` free-tier daily quota. Existing PDFs remained ready but new questions initially could not obtain Gemini query embeddings. Later local-vector fallback and renewed provider availability allowed end-to-end browser and API answers. See `REQUIREMENTS.md` for the original failure and subsequent verified corrections.

## Local embeddings and generation fallback (11 December 2026)

The API now uses Gemini first, then tries Groq, OpenRouter, Cloudflare Workers AI, Cohere, NVIDIA NIM, and optional local Ollama for generation. Each provider has a live model-catalog check, an individual cooldown, a 10-second attempt limit, and a 40-second overall generation limit. Missing keys are skipped. Gemini is tried first again after its cooldown. External providers are disabled per account until the user checks **Allow external AI fallback**; only the question and up to eight selected passages are sent. The consent is stored in `users.allow_external_ai`. Keep all keys in the backend `.env`; Compose passes them to the API only. `COHERE_TRIAL_KEY_CONFIRMED=true` is required before routing to Cohere because its API does not identify a trial key. NVIDIA's trial terms prohibit confidential/personal data and production use, so private document RAG never routes to NVIDIA even when `NVIDIA_TRIAL_EVAL=true`. Ollama requires an installed local model named by `OLLAMA_MODEL` and a reachable `OLLAMA_BASE_URL`.

Gemini's embedding quota is separate. On Gemini embedding failure, the API creates 384-dimensional `Xenova/all-MiniLM-L6-v2@q8` embeddings locally and queries a separate `chunk_local_embeddings` table. Gemini vectors remain in the 768-dimensional `chunks.embedding` column. Retrieval never compares the two spaces. Local vectors are owner-scoped, active-version-scoped, idempotent, and cascade-delete with chunks; existing PDFs and Gemini vectors are preserved. The quantized model is downloaded during the API image build and runs offline. It may produce different rankings from Gemini and the initial image build needs internet access and disk space.

Live catalog and test calls confirmed `gemini-3.5-flash-lite`, Groq `openai/gpt-oss-20b`, Cloudflare `@cf/meta/llama-3.3-70b-instruct-fp8-fast`, Cohere `command-r7b-12-2024`, and NVIDIA `nvidia/nemotron-3.5-lightning-30b-a3b`. The current OpenRouter key reported zero free allowance, so it was skipped. Groq and Cloudflare returned schema-valid cited OOP answers after JSON Schema mode was enabled. Cohere's trial status is unconfirmed; NVIDIA is restricted as above; Ollama is unconfigured. These are not claims that every adapter passed a private-document RAG request.

Privacy: [Gemini free tier](https://ai.google.dev/gemini-api/docs/pricing) may use submitted content to improve products. [Groq](https://console.groq.com/docs/your-data) does not retain inference content by default but describes limited abuse/reliability retention. [OpenRouter](https://openrouter.ai/privacy/) forwards prompts to model hosts with differing policies; the adapter restricts to zero-priced `:free` endpoints and requests `data_collection: deny`. [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/platform/data-usage/) describes zero retention for standard inference and no training, with listed exceptions. [Cohere](https://cohere.com/enterprise-data-commitments) distinguishes trial and enterprise commitments. [NVIDIA API trial terms](https://assets.ngc.nvidia.com/products/api-catalog/legal/NVIDIA%20API%20Trial%20Terms%20of%20Service.pdf) restrict confidential/personal content. Provider-side copies and logs cannot be deleted by ViralLens. Do not enable external fallback for documents whose applicable policy you cannot accept.

The prior quota-error paragraph records the earlier investigation. With the new local vector index, the rebuilt browser answered a question over the 20-page Orion manual using Gemini generation and local search, displayed citations, and opened a supporting page-2 passage. Direct live local-search/Groq-answer/Groq-verifier calls over the existing OOP and resume PDFs also succeeded. See `REQUIREMENTS.md` for exact answers and timings.
