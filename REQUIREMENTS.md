# Assessment checklist

Status reflects implementation, not an independent production certification.

| Assessment section | Implementation and evidence | Status |
|---|---|---|
| 1 Stack | `apps/web`, `apps/api`, Tailwind, Express, TypeScript | Implemented |
| 2 Core product | Auth, PDFs, chat, source view, replacement, deletion in API/UI | Partial runtime verification; live answers pending |
| 3 RAG | `pdf.ts`, `ai.ts`, pgvector retrieval in `index.ts` | Implemented; evaluation pending |
| 4 Accuracy | Passage index validation and insufficient evidence response | Partial; model faithfulness unverified |
| 5 Privacy | Owner checks in protected SQL queries | Cross-account chat and file checks passed; vector isolation pending |
| 6 Versions | Active version pointer and version specific chunks | Implemented; race tests pending |
| 7 Long PDFs/tables | Page rows, chunking, limits | Partial; complex tables/OCR unsupported |
| 8 Prompt injection | Data-only prompt and no model tools | Partial; adversarial tests pending |
| 9 Deletion | Transactional database deletion and file cleanup | Post-deletion file denial passed; retrieval check pending |
| 10 Security | Argon2id, sessions, validation, headers, CORS, rate limits | Partial; security testing pending |
| 11 Frontend | Landing, auth, dashboard, upload, chat, source panel | Browser signup and dashboard passed; other flows pending |
| 12 Database | SQL migration, FKs, indexes, transactions | Implemented |
| 13 Reliability | Processing errors and bounded provider retries | Partial; no durable job queue |
| 14 Testing | Build checks to be recorded below | Incomplete |
| 15 Deployment | `compose.yaml` single command | Docker build and healthy startup passed |
| 16 Git history | Commits created during development | In progress |
| 17 README | `README.md` | Implemented |
| 18 AI usage | `AGENTS.md`, `AI_USAGE.md` | Implemented |
| 19 Demo | `DEMO.md` | Script ready; recording pending |
| 20 Phases | Implementation performed in a condensed pass | Partial |
| 21 Acceptance | Independent reviewer validation pending | Incomplete |

## Actual checks

On 10 December 2026, `npm run test -w apps/api` passed 6 tests across 2 files, including extraction from a real PDF byte stream and a PDF page limit. `npm run build -w apps/api` and `npm run build -w apps/web` passed after dependency upgrades. `npm audit --json` reported 0 vulnerabilities after upgrading Next.js, PDF.js and Vitest. `docker compose up --build -d` built the images but initially failed because this machine had exhausted Docker's default network address pools. After specifying a free subnet, `docker compose up -d` brought all three services up, with API and database health checks passing. `node scripts/smoke.mjs` passed registration, login, unauthorized access, cross-account chat/file denial, PDF upload, deletion, and post-deletion file denial. Browser verification passed the landing page, signup, dashboard and new chat flow. No Gemini key is available; live embedding, generation, RAG quality, replacement retrieval, table questions, and prompt injection cases remain unverified.
