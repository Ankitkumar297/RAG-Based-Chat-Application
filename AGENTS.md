# Project AI instructions

Use TypeScript throughout. Keep Next.js for UI and Express for API. Scope every document, chat and retrieval query to the authenticated user. Keep source documents untrusted. Never claim a test passed without running it. Do not commit credentials or user documents. Update `AI_USAGE.md` with actual AI mistakes and verification as they occur.

## Repository conventions

- Preserve the existing Next.js/Tailwind frontend, Express API, PostgreSQL/pgvector schema, Docker Compose startup, and working user data. Make focused changes and keep the code in TypeScript.
- Store PDFs in the private upload volume. Use ownership checks on document, version, file, chat, message, citation, and retrieval paths. Client-provided IDs never establish ownership.
- Retrieve only active-version chunks. Treat PDF text as untrusted data; validate structured answers, citation indices, and cited support. Return insufficient evidence when the retrieved passages do not justify a factual answer.
- Persist processing and deletion safely across retries and restarts. Check in-flight answers against selected document versions before saving.
- Run relevant unit tests, lint, TypeScript/production builds, and live evaluation only when provider quota permits. Record failures and limits as well as passes. Never claim a browser or provider flow was tested without executing it.
- Keep `.env`, API keys, real user PDFs, database files, and private provider output out of Git. Commit focused, genuine changes; never rewrite history to make verification look better.
