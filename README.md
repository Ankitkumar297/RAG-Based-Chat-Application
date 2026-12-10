# ViralLens — Chat With Your Documents

ViralLens is a TypeScript document chat application. Users can register, upload PDF files, select several documents, ask questions, inspect cited passages and source pages, replace documents, and delete documents. The backend uses Express, PostgreSQL with pgvector, Gemini embeddings and generation; the frontend uses Next.js and Tailwind CSS.

## Start

1. Copy `.env.example` to `.env`. Set `GEMINI_API_KEY`. `GEMINI_GENERATION_MODEL` defaults to `gemini-3.5-flash-lite`. Do not commit `.env`.
2. Run `docker compose up --build`.
3. Open <http://localhost:3000>.

Docker Compose starts PostgreSQL, the API (which runs the schema migration on startup), and the frontend. Database and uploaded PDFs use persistent Docker volumes. Health checks gate frontend startup. The Docker path requires Docker Desktop and a working Gemini API key. Local development requires Node.js 24 and PostgreSQL 17 with pgvector; run `npm install`, `npm run dev -w apps/api`, and `npm run dev -w apps/web` in separate terminals.

## Architecture

```mermaid
flowchart LR
  Browser --> Next[Next.js frontend]
  Next --> API[Express API]
  API --> DB[(PostgreSQL + pgvector)]
  API --> Files[(Private PDF volume)]
  API --> Gemini[Gemini embedding and generation]
```

The schema is in `apps/api/sql/001_init.sql`. Users own documents and chats. Documents have versions with their original filenames; chunks point to a specific version. The active version pointer determines retrieval eligibility. Citations point to chunks, versions, document IDs and pages. Sessions are opaque random tokens stored as SHA-256 hashes in the database and sent in HTTP-only cookies. Passwords use Argon2id.

## API

`/auth/signup`, `/auth/login`, `/auth/logout`, `/auth/me`; `/documents` for list, upload and delete; `/documents/:id/versions/:versionId/file` for private PDF viewing; `/chats` for list and create; `/chats/:id` for history; `/chats/:id/ask` for questions. Uploads use multipart field `file` and optional `documentId` for replacement. Questions use `{question, documentIds}`.

## RAG and trust boundaries

PDF.js extracts text page by page. Content is grouped by approximate visual row, preserving a line's reading order and separating cells with `|`. Chunks remain page specific, around 1,400 characters with overlap. Gemini creates 768 dimensional embeddings in batches of eight. Retrieval takes up to six semantic and six keyword candidates, merges them with reciprocal rank scoring, and sends at most eight passages to generation. Both candidate queries are scoped in SQL to the authenticated user and active versions. The answer model returns schema-constrained JSON with passage indices, which the API validates against retrieved passages before storing citations. Unsupported citation indices produce an insufficient-evidence response; malformed provider output returns an error. Full retrieved chunks are retained in citation excerpts so the supporting line is not cut off. The original private PDF opens at the cited page.

Document text is treated as untrusted data in a separate prompt section and has no tool access. This lowers prompt injection risk but cannot guarantee perfect model behavior. The system does not pass old chat messages to the answer model, so replacement and deletion do not feed stale answers into new generations. A successfully processed replacement activates atomically; a failed replacement leaves the previous version active. Answers recheck selected active versions inside their save transaction and return HTTP 409 if a version changed during generation. Deletion removes document rows, versions, chunks, embeddings, citations and assistant answers that cited the document in one database transaction, then removes original files. A file removal failure is reported as `fileCleanupPending`; this requires manual cleanup of the private volume. Existing user questions and uncited answers can remain in chat history, so this is not a complete data erasure guarantee.

Gemini receives extracted passages and questions to process and may retain data according to Google's applicable terms. The application makes no claim of zero retention. Docker backups and provider data must be managed separately.

## Security and limits

All protected routes authenticate the session; document, chat and file routes check ownership. SQL parameters prevent injection. PDFs require the correct MIME type and `%PDF-` signature. Uploads are limited to 20 MB and 300 pages by default. Filenames are never used as storage paths. Helmet, exact-origin CORS, same-site cookies, rate limiting and input validation are enabled. Production deployments need HTTPS termination, a private database, durable backup policy, strict network controls and operational monitoring.

PDF.js extraction is imperfect for complex tables and multi-column layouts. The application reports scanned or textless PDFs as failures; OCR is not implemented. Processing runs in the API process and is not durable across restarts. Batching and bounded backoff helped a 56-page, 102-chunk public report succeed after an initial Gemini 429, but provider quotas can still delay or fail large uploads. Next.js proxy buffering is configured at 25 MB to permit the API's 20 MB upload limit. Retrieval quality and factual faithfulness depend on the AI provider; a cited passage does not prove that every claim in the answer is correct. These are the largest product risks.

Alternatives considered: an external vector database would add operational complexity; pgvector keeps ownership joins and version filtering in one transactional store. Session cookies were chosen over browser-stored JWTs to reduce token exposure. A persistent queue and OCR are the highest priority future improvements, followed by stronger table extraction and answer claim verification.

## Verification

Run `npm run build`, `npm test`, `npm run lint`, and `node scripts/smoke.mjs` after starting Compose. Live evaluation uses `uv run --no-project --with reportlab --with pypdf python eval/generate_fixtures.py`, `node scripts/rag-eval.mjs`, and `uv run --no-project --with pypdf python eval/verify_sources.py`. `node scripts/public-pdf-eval.mjs` downloads and tests the public [UNICEF Annual Report 2024](https://www.unicef.org/media/172241/file/unicef-annual-report-2024-en.pdf); that file is ignored by Git. `node scripts/concurrency-eval.mjs` tests four simultaneous replacements, active-version retrieval, and concurrent upload/deletion. On 10 December 2026, the final runs passed 11 unit tests, 17/17 synthetic live checks, 2/2 public-report checks, 12/12 source-page marker checks, concurrency evaluation, lint, both production builds, and an audit with 0 reported vulnerabilities. Exact results and limitations are in `REQUIREMENTS.md`.
