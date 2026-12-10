# AI usage record

OpenAI Codex (GPT-6) was used to implement this repository from the user supplied assessment prompt, beginning “# ViralLens Take-Home Assessment — Chat With Your Documents”. The full prompt is in the user supplied attachment and asks for a TypeScript Next.js/Express RAG application, security, versioning, deletion, testing, documentation and demo preparation.

Main development instructions: implement a genuine page-aware RAG pipeline; enforce user isolation in SQL; validate citations; make replacement atomic; avoid false test claims. AI generated the initial code and documentation. Code was reviewed during implementation and checked with compiler/build commands when available. No independent human review is claimed.

Real AI error: the initial authentication middleware wrapped an asynchronous handler that never called `next()`, leaving protected requests hanging. This was found by inspecting the middleware flow and corrected to call `next()` after the session lookup. The correction is in `apps/api/src/index.ts`. A runtime regression test has not yet been executed.

Another identified issue: concurrent replacements could allow an older processing job to activate after a newer version. The activation query was changed to require the candidate version to be newer than the current active version. This is a code review correction; concurrency testing remains pending.

The first migration draft used unconditional `ALTER TABLE ... ADD CONSTRAINT`, which would fail on the second API startup. Review of startup behavior caught this; the migration now guards the constraint with a `pg_constraint` lookup. The first dependency audit also found vulnerable Next.js and PDF.js versions. Both were upgraded; a later production dependency audit reported zero vulnerabilities.

After upgrading Vitest, the test command reported 10 passing tests across four files, while only two test sources existed. The build had copied test files into `dist`, so Vitest ran duplicate source and compiled tests. I identified this by listing source files, added a source-only Vitest configuration and excluded tests from the production TypeScript build. The final test run reported six tests across two files.

Live RAG verification found additional genuine AI-assisted implementation mistakes:

- The generated API code hardcoded `gemini-2.5-flash`. A real provider call returned HTTP 404 because that model was unavailable to this key. A direct call to `gemini-3.5-flash-lite` succeeded, so the default generation model was changed and made configurable.
- The initial generation request asked for JSON but did not supply a response schema. Gemini returned a `kind` value outside the Zod enum, causing factual questions to return HTTP 400. A live request with `responseJsonSchema` returned a valid cited fact. The API now includes that schema and treats malformed provider output as a provider error. The first `eval/results-initial.json` run documents the failures; the final `eval/results.json` run passed.
- The original citation code cut excerpts at 700 characters. On the 20-page manual it cited page 17 but omitted the supporting “73 days” line from the displayed excerpt. The code now stores the full bounded chunk. `eval/results-before-citation-fix.json` shows the failed case; the final source-page audit found the line in the excerpt and original page.
- Replacement answers initially showed the v1 filename even when citing v2. A source-page audit caught this. Each version now stores its original filename and citations use that version-specific name. `eval/results-before-filename-fix.json` and the final source audit show the correction.
- A 12.4 MB public PDF upload failed because the Next.js proxy buffered only 10 MB despite the API's 20 MB limit. The web proxy limit was raised to 25 MB; the same file then uploaded and indexed.
- The first public indexing attempt failed at 96 of 102 chunks on Gemini HTTP 429, and a later public question missed a true table value. Embeddings were batched with bounded rate-limit backoff, and retrieval now merges semantic and keyword candidates. `eval/public-results-initial.json`, `eval/public-results-before-retrieval-fix.json`, and `eval/public-results.json` record those outcomes. The final public evaluation answered both questions with page 45 citations.

Verification after these corrections: `npm test` passed 11 tests in three files, `npm run build` passed both production builds and TypeScript checks, the final synthetic live Gemini evaluation passed 15/15 checks, the public 56-page report passed 2/2, and the source-page audit verified 12/12 markers. These results cover the tested cases only; no human code review or universal accuracy guarantee is claimed.
