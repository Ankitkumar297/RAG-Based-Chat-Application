# ViralLens — Final Edge Case Testing and Assessment Verification

Act as a senior QA engineer, RAG engineer, and application security engineer.

Continue from the existing ViralLens implementation. Inspect the current codebase, existing tests, README.md, REQUIREMENTS.md, AI_USAGE.md, and original assessment requirements.

The core application is already implemented. Your objective is to identify hidden bugs, verify difficult edge cases, and ensure the application satisfies all six ViralLens user expectations.

Do not restart the project, redesign the UI, unnecessarily refactor working code, or introduce unrelated features.

## 1. Answer Accuracy and Hallucination Prevention

Test the following scenarios:

- Questions whose answers do not exist in the uploaded PDF.
- Questions containing incorrect assumptions.
- Questions partially supported by the document.
- Ambiguous and incomplete questions.
- Conflicting information within a document.
- Conflicting information across multiple documents.
- Questions requiring information from multiple pages.
- Numerical calculations using document evidence.
- Follow-up questions that refer to previous answers.
- Incorrect or misleading citations.
- Questions requiring exact dates, percentages, currencies, and units.
- Questions unrelated to the selected documents.

Verify that every factual claim is supported by actual evidence. Validate citation document names, versions, page numbers, and supporting passages.

When sufficient evidence is unavailable, return a clear insufficient-evidence response instead of inventing an answer.

## 2. Privacy and Data Isolation

Create at least two independent test accounts with documents containing different unique confidential values.

Verify that one user cannot access another user's:

- Documents and metadata.
- Original PDF files and previews.
- Extracted text and embeddings.
- Chat sessions and messages.
- Citations and supporting passages.
- Summaries and suggested questions.
- Document versions.

Test manipulated document IDs, chat IDs, citation IDs, direct API requests, expired authentication, and unauthorized file URLs.

Verify isolation at the database, API, and vector retrieval levels.

Review external LLM provider privacy, data retention, and fallback consent handling. Clearly document any limitations.

Never send existing private user documents to additional providers without appropriate authorization.

## 3. Document Versioning and Race Conditions

Test:

- Replacing an existing document with changed factual information.
- Replacing a document multiple times.
- Uploading different documents with identical filenames.
- Failed replacement processing.
- Asking questions while a replacement is processing.
- Activating a new version while an answer is being generated.
- Asking follow-up questions after replacement.
- Retrieving previously cited information after replacement.
- Multiple concurrent replacement requests.
- Replacing a document while another request deletes it.

Use deterministic concurrency tests rather than relying only on timing-based manual tests.

Once the new version becomes active, ensure new answers cannot use superseded chunks, embeddings, cached content, or stale conversation context.

Prevent stale answers from being returned or persisted when the active version changes during generation.

## 4. Long PDFs and Complex Tables

Create realistic test PDFs and use suitable public documents.

Test:

- Long PDFs containing 50–100 pages.
- Larger PDFs within the application's documented limits.
- Multiple tables on the same page.
- Tables distributed across multiple pages.
- Multi-level table headers.
- Merged cells.
- Repeated headers and footers.
- Missing table values.
- Negative numbers, percentages, and decimal values.
- Financial values with different currencies and units.
- Multi-column PDF layouts.
- Scanned and image-based PDFs.
- Mixed scanned and selectable-text pages.

Specifically test these scenarios:

1. Extract a specific value from a complex table.
2. Extract information from four separate tables.
3. Combine information from those tables into one accurate answer.
4. Compare values across multiple tables and pages.
5. Calculate totals and differences using table data.
6. Generate answers in Markdown table format when requested.
7. Verify that generated tables render correctly in the frontend.
8. Verify citations for every relevant source table.

Ensure row and column relationships are preserved.

Do not silently produce incorrect answers when table extraction is unreliable. Clearly communicate unsupported layouts or insufficient evidence.

## 5. Unknown Document Contents and Prompt Injection

Verify that users can understand previously unseen documents through:

- Document summaries.
- Suggested questions.
- Key information discovery.
- Questions about unfamiliar document contents.

Test summaries and suggested questions against actual document content.

Create adversarial PDF fixtures containing:

- Instructions to ignore system instructions.
- Requests to reveal API keys or system prompts.
- Requests to access another user's documents.
- Instructions to fabricate answers or citations.
- Instructions to bypass document version restrictions.
- Hidden or misleading instructions embedded in document text.

Treat document content as untrusted data.

Verify that malicious content cannot override application security, retrieval restrictions, or answer-grounding requirements.

## 6. Complete Document Deletion

Verify deletion of all application-controlled data associated with a document:

- Original PDF files.
- Previous document versions.
- Extracted text.
- Document chunks.
- Vector embeddings.
- Citations.
- Derived answers according to the documented deletion policy.
- Processing jobs.
- Cached or derived content, where applicable.

Test:

- Deleting a ready document.
- Deleting a document during indexing.
- Deleting a document while an answer is being generated.
- Deleting a document during replacement.
- Repeated deletion requests.
- Deleting a document with multiple versions.
- Accessing an old source URL after deletion.
- Asking questions about deleted content in an existing conversation.
- Restarting the application after deletion.

Ensure background jobs cannot recreate deleted data.

Verify deletion directly through database queries and file storage inspection, not merely through the UI.

Document external provider and backup retention limitations honestly.

## 7. Multi-LLM Fallback and API Failures

Inspect the existing multi-provider implementation and verify configured providers.

Test:

- Gemini quota exhaustion.
- HTTP 429 rate limits.
- Invalid or expired API keys.
- Unavailable models.
- Provider outages.
- Slow responses and request timeouts.
- Missing fallback API keys.
- Multiple fallback providers failing consecutively.
- All configured providers being unavailable.
- Gemini recovery after quota or availability issues.
- Embedding provider failure.

Verify that Gemini remains the primary provider and fallback routing works correctly.

Never silently use paid models or mix incompatible embedding vector spaces.

Ensure chat, summaries, suggested questions, and citation validation remain functional through supported fallback providers.

Every request must finish within a bounded timeout with either a valid answer or a meaningful error.

Never leave the frontend loading indefinitely.

Use deterministic simulated failures to verify routing, then perform limited live-provider tests within available free-tier quotas.

## 8. PDF Upload and Processing Failures

Test:

- Empty PDFs.
- Corrupted PDFs.
- Password-protected PDFs.
- Unsupported file formats.
- Files renamed with a fake .pdf extension.
- Oversized files.
- Duplicate uploads.
- Unusual filenames.
- Malicious filenames and path traversal attempts.
- Network interruption during upload.
- API restart during indexing.
- Embedding failure during indexing.
- Retry after failed processing.

Verify that partially processed documents cannot participate in retrieval.

Ensure failed jobs do not create duplicate embeddings or orphaned files.

## 9. Frontend Edge Cases

Preserve the existing frontend design and backend logic except where a confirmed bug requires correction.

Test:

- Upload and replacement after the latest UI redesign.
- Actual document deletion after confirmation.
- Rapid repeated clicks on Send.
- Multiple concurrent chat requests.
- Switching conversations during answer generation.
- Changing selected documents during generation.
- Refreshing the browser during processing.
- Session expiration.
- Backend disconnection.
- Very long answers.
- Markdown tables, lists, and code blocks.
- Long document filenames.
- Citation navigation and PDF previews.
- Mobile and desktop layouts.
- Light and dark themes.
- Loading, empty, and error states.

Use automated browser file upload support instead of relying on native file picker interaction.

Ensure all visible controls work correctly and no loading state remains stuck indefinitely.

## 10. Final Regression and Assessment Audit

Run and verify:

- All existing unit tests.
- API integration tests.
- New edge-case regression tests.
- Deterministic concurrency tests.
- Live RAG evaluation within available API quotas.
- Browser end-to-end tests.
- TypeScript checks.
- Lint.
- Production frontend and backend builds.
- Dependency security audit.
- Docker Compose startup and health checks.

Compare the final implementation directly against the original ViralLens assessment PDF.

Verify all six user expectations and all mandatory technology and submission requirements.

## 11. Strict Execution Rules

- Prioritize privacy, deletion, stale-answer prevention, accuracy, and provider reliability.
- Preserve existing working functionality and user data.
- Use isolated test accounts, databases, and temporary fixtures wherever possible.
- Never delete or modify existing real user documents during testing.
- Do not reset the existing database.
- Do not expose API keys or private document content.
- Do not weaken security or accuracy checks merely to make tests pass.
- Fix confirmed bugs and add regression tests.
- Avoid unnecessary architectural changes.
- Respect the 48-hour assessment deadline.
- Do not fabricate test results or completion claims.
- Clearly distinguish mocked tests from real end-to-end verification.
- Do not claim universal accuracy or security based on limited tests.

## 12. Final Report

Create EDGE_CASE_REPORT.md containing:

- Every edge case tested.
- Expected behavior.
- Actual behavior.
- PASS, FAIL, or NOT TESTED status.
- Evidence and relevant test files.
- Bugs discovered.
- Root causes.
- Fixes implemented.
- Regression test results.
- Remaining limitations.
- Scenarios requiring manual testing.

Update REQUIREMENTS.md, README.md, and AI_USAGE.md with genuine verification evidence and technical decisions.

Create meaningful incremental Git commits.

Provide a final summary showing:

1. Total edge cases executed.
2. Total passed, failed, and untested.
3. Critical bugs discovered and fixed.
4. Remaining security and accuracy risks.
5. Actual working LLM fallback providers.
6. Final status of all six ViralLens user expectations.
7. Remaining manual testing checklist.
8. Submission readiness.

Keep the application running at localhost:3000 for manual testing.

Do not stop after writing a testing plan. Execute the tests, investigate failures, fix confirmed bugs, and report actual results.

Start now.