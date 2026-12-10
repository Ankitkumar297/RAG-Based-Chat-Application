# AI usage record

OpenAI Codex (GPT-6) was used to implement this repository from the user supplied assessment prompt, beginning “# ViralLens Take-Home Assessment — Chat With Your Documents”. The full prompt is in the user supplied attachment and asks for a TypeScript Next.js/Express RAG application, security, versioning, deletion, testing, documentation and demo preparation.

Main development instructions: implement a genuine page-aware RAG pipeline; enforce user isolation in SQL; validate citations; make replacement atomic; avoid false test claims. AI generated the initial code and documentation. Code was reviewed during implementation and checked with compiler/build commands when available. No independent human review is claimed.

Real AI error: the initial authentication middleware wrapped an asynchronous handler that never called `next()`, leaving protected requests hanging. This was found by inspecting the middleware flow and corrected to call `next()` after the session lookup. The correction is in `apps/api/src/index.ts`. A runtime regression test has not yet been executed.

Another identified issue: concurrent replacements could allow an older processing job to activate after a newer version. The activation query was changed to require the candidate version to be newer than the current active version. This is a code review correction; concurrency testing remains pending.

The first migration draft used unconditional `ALTER TABLE ... ADD CONSTRAINT`, which would fail on the second API startup. Review of startup behavior caught this; the migration now guards the constraint with a `pg_constraint` lookup. The first dependency audit also found vulnerable Next.js and PDF.js versions. Both were upgraded; a later production dependency audit reported zero vulnerabilities.

After upgrading Vitest, the test command reported 10 passing tests across four files, while only two test sources existed. The build had copied test files into `dist`, so Vitest ran duplicate source and compiled tests. I identified this by listing source files, added a source-only Vitest configuration and excluded tests from the production TypeScript build. The final test run reported six tests across two files.
