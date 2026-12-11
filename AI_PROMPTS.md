# AI prompts used during development

Codex was directed by the user across several chat turns. This file distinguishes verbatim prompts preserved in the repository from summaries of turns whose full wording is only in the chat history. It does not imply that every instruction was completed.

| Stage | Available prompt record | Scope and result |
|---|---|---|
| Initial implementation | [Full verbatim user attachment](prompts/initial-assessment.md) | Mandatory TypeScript, Next.js, Tailwind, Express; RAG, privacy, versions, deletion, tests, docs, demo |
| RAG verification | **Summary of chat turn:** use real Gemini calls, test PDF upload/extraction/indexing/retrieval, factual citations, long PDFs and tables, insufficient evidence, replacement, isolation, injection, deletion; update requirements with actual evidence | Led to live synthetic and UNICEF evaluations and source-page audit |
| Security and concurrency | **Summary of chat turn:** complete browser workflows, concurrent upload/replacement/deletion/retrieval, adversarial access, Compose and assessment audit | Led to replacement locking, in-flight answer checks, smoke and concurrency scripts |
| Feature improvements | Verbatim opening: “Concurrent answer safety: prevent stale or deleted document content from being returned or persisted when document replacement or deletion occurs during answer generation.” Remaining turn summarized: citation entailment, OCR, durable jobs, summaries, suggestions, comparison, source highlighting | Implemented and recorded limits in `REQUIREMENTS.md` |
| Chat hang correction | Verbatim opening: “Fix the critical chat response issue in the existing ViralLens application.” The turn described a ready OOP PDF and a chat spinner that did not stop | Led to provider quota diagnosis and bounded request deadlines |
| Multi-provider fallback | Verbatim order: “1. Gemini 2. Groq 3. OpenRouter 4. Cloudflare Workers AI 5. Cohere 6. NVIDIA NIM 7. Optional local Ollama”. Remaining turn summarized: model discovery, free-tier constraints, embedding-space isolation, consent, fallback tests | Led to consent-gated provider router and separate local vector index |
| Frontend redesign | Verbatim opening: “Redesign and significantly improve the existing ViralLens application's frontend UI/UX.” Remaining turn summarized: preserve backend, responsive three-panel workspace, auth, document menus, accessibility, browser verification | Led to UI commit `9322957` |
| Final edge-case testing | [Full verbatim user attachment](prompts/final-edge-case.md) | Led to `EDGE_CASE_REPORT.md` and the final race fixes |
| Final submission preparation | [Full verbatim user attachment](prompts/final-submission.md) | Requested repository audit, reviewer docs, verification, and a submission commit. The user's subsequent direct message explicitly authorized pushing to the linked GitHub repository. |

The quoted openings and fallback order are copied from available user messages. Entries labeled **Summary** are descriptions, not reconstructions presented as exact original text. `AGENTS.md` records the actual repository instructions. `AI_USAGE.md` records observed AI mistakes and test evidence.
