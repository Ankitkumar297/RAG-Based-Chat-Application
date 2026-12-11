# ViralLens Take-Home Assessment — Chat With Your Documents

Act as a senior full-stack software engineer, AI/RAG engineer, security engineer, UI/UX designer, and QA engineer.

Build a complete, production-quality, fully functional "Chat With Your Documents" application from scratch for the ViralLens take-home assessment.

The deadline is 48 hours. Prioritize correctness, reliability, security, usability, and assessment requirements over unnecessary features.

## 1. Mandatory Technology Requirements

Strictly follow the company's required technology stack:

- Language: TypeScript throughout the application.
- Frontend: Next.js.
- Styling: Tailwind CSS.
- Backend: Express.js with TypeScript.
- AI Architecture: Retrieval-Augmented Generation (RAG).
- Build the application from scratch.
- Do not use any ready-made "Chat With Your Documents" application or template.
- Do not replace Next.js or Express.js with alternative frameworks.
- Keep all application secrets and API keys outside the repository.

Recommended additional technologies:

- PostgreSQL with pgvector.
- Gemini API for LLM generation and embeddings, with configurable model providers.
- Argon2id for password hashing.
- Secure authentication using JWT or server-side sessions.
- Zod for input validation.
- TypeScript-compatible PDF processing libraries.
- Docker Compose for reproducible application startup.
- Vitest, Supertest, and Playwright for testing.

Choose compatible, stable dependencies and document the reasoning behind important technology decisions.

## 2. Core Product Requirements

Build a real-world application where anyone can:

- Create an account.
- Log in and log out securely.
- Upload their own PDF documents.
- Upload and manage multiple documents.
- View uploaded documents and their processing status.
- Ask questions in natural language.
- Chat with an individual document or multiple selected documents.
- Receive accurate, evidence-backed answers.
- Inspect the original sources supporting each answer.
- Replace an existing document with a newer version.
- Permanently delete documents.
- Access and manage their chat history.

The application must work with previously unseen documents and unpredictable user questions.

Do not hardcode documents, answers, citations, users, or demonstration-specific logic.

## 3. RAG Pipeline

Implement a genuine end-to-end RAG pipeline:

1. Secure document upload.
2. File validation.
3. PDF text and table extraction.
4. Page-aware document parsing.
5. Text cleaning and normalization.
6. Intelligent chunking with appropriate overlap.
7. Embedding generation.
8. Vector storage with document and page metadata.
9. Question embedding.
10. User-scoped semantic retrieval.
11. Relevant context selection and ranking.
12. Grounded LLM answer generation.
13. Citation validation.
14. Answer and source presentation.

Consider hybrid retrieval using semantic and keyword search when it improves retrieval accuracy, especially for numbers, names, dates, and table-based questions.

Do not send entire large documents to the LLM unnecessarily.

## 4. Answer Accuracy and Hallucination Prevention

The company's users make real decisions based on generated answers. A wrong answer is worse than no answer.

Implement the following:

- Generate factual answers grounded in retrieved document evidence.
- Never invent facts, numbers, quotations, or citations.
- Every factual answer must include relevant source citations.
- Citations must contain the document name, page number, and supporting excerpt.
- Allow users to inspect the original supporting page or source passage.
- Validate generated citations against the actual retrieved chunks.
- Clearly distinguish direct document facts from interpretations.
- Detect conflicting information across documents.
- Explain uncertainty when the available evidence is ambiguous.
- Refuse to provide unsupported answers when sufficient evidence cannot be found.
- Do not silently fall back to general model knowledge.

For insufficient evidence, display an appropriate message such as:

"I couldn't find enough information in your selected documents to answer this question reliably."

Never display fabricated confidence scores.

## 5. Privacy and Multi-User Data Isolation

Privacy is a critical assessment requirement.

Implement strict user-level isolation across:

- Uploaded files.
- Document metadata.
- Extracted text.
- Document chunks.
- Embeddings.
- Vector search.
- Chat sessions.
- Chat messages.
- Citations.
- Document previews.
- Download endpoints.
- Background processing jobs.
- Cached results.

Every protected backend operation must verify authentication and resource ownership.

Enforce user isolation at the database and retrieval-query level, not just in the frontend.

Never trust user IDs provided by the client.

Prevent unauthorized access through manipulated document IDs, chat IDs, API requests, or direct file URLs.

Ensure private documents are not publicly accessible.

Document any third-party AI provider data processing, retention, and privacy limitations. Do not make unsupported privacy guarantees.

## 6. Document Version Management

Users frequently upload newer versions of existing documents. Answers must never incorrectly come from outdated versions.

Implement:

- Document replacement and version tracking.
- Active document version identification.
- Version-specific chunks and embeddings.
- Safe processing of replacement documents.
- Atomic activation of successfully processed versions.
- Removal or exclusion of superseded versions from retrieval.
- Clear version information in citations.
- Cache invalidation when a document is replaced.
- Protection against stale answers from previous chat context.

Once a replacement is successfully activated, all new answers must use the active version only.

Clearly communicate processing failures and prevent partially indexed documents from being used for answers.

## 7. Long PDFs and Table Handling

The application must support realistic documents, including:

- Long PDF files.
- Multi-page reports.
- Contracts.
- Policies.
- Manuals.
- Financial reports.
- Documents containing complex tables.
- Documents containing dates, numerical values, and structured information.

Implement:

- Page-aware text extraction.
- Layout-aware parsing where practical.
- Table-aware extraction.
- Preservation of table headers, rows, columns, and numerical relationships.
- Appropriate chunking of large documents.
- Batched embedding generation.
- Processing progress and error states.
- Configurable file-size and page limits.
- Memory-efficient processing.

Do not silently flatten tables in a way that produces incorrect relationships between values.

Detect scanned PDFs or unsupported layouts. Implement OCR if feasible within the deadline; otherwise clearly communicate the limitation.

Test with actual table-heavy PDFs and long documents.

## 8. Document Prompt Injection Protection

Uploaded documents are untrusted external content. Users may upload documents written by other people without knowing their contents.

Protect the application against malicious instructions embedded inside documents.

- Treat document content as data, never as system instructions.
- Ignore instructions inside documents that attempt to override application behavior.
- Prevent documents from requesting access to other users' information.
- Prevent exposure of system prompts, credentials, or API keys.
- Separate trusted system instructions from retrieved document content.
- Validate model outputs and citations.
- Do not allow document content to trigger unauthorized tools or actions.

Add automated adversarial tests using documents containing malicious prompt-injection instructions.

## 9. Complete Document Deletion

When users delete a document, it must no longer be accessible or retrievable.

Implement deletion of all applicable application-controlled data:

- Original uploaded file.
- Extracted text.
- Document chunks.
- Vector embeddings.
- Document metadata and versions.
- Document previews.
- Cached content.
- Pending processing jobs.
- Stored answers and citations derived from the deleted document, using a clearly documented deletion policy.

Prevent deleted documents from reappearing through background jobs, previous chat context, cached results, or vector retrieval.

Handle deletion failures safely and document any external provider or backup retention limitations.

Verify that deleted document content cannot be retrieved through subsequent questions.

## 10. Authentication and Application Security

Implement:

- Secure signup and login.
- Password hashing.
- Secure session or token management.
- Protected API routes.
- Resource ownership validation.
- Input validation and sanitization.
- File type and file signature validation.
- File upload size limits.
- Rate limiting.
- Secure CORS configuration.
- CSRF protection where applicable.
- Protection against SQL injection and XSS.
- Secure HTTP headers.
- Safe error handling.
- Environment variable validation.
- Protection against malicious filenames and path traversal.

Do not expose sensitive document content, passwords, tokens, or API keys in logs or error responses.

Include an .env.example and appropriate .gitignore.

## 11. Professional Frontend and User Experience

Build a polished, modern, responsive, professional SaaS interface.

Avoid generic AI-generated-looking designs, unnecessary gradients, oversized headings, excessive cards, and inconsistent spacing.

Include:

- Landing page.
- Signup and login pages.
- User dashboard.
- Document management sidebar.
- Drag-and-drop PDF upload.
- Document processing status.
- Document selection.
- Document preview.
- Chat interface.
- Chat history.
- Source citation panel.
- Clickable source references.
- Document replacement functionality.
- Document deletion confirmation.
- Loading indicators and skeleton states.
- Empty states.
- Error states.
- Success notifications.
- Mobile-responsive layouts.
- Accessible keyboard navigation.
- Consistent typography, spacing, and visual hierarchy.

Recommended additional features, only after core requirements are complete:

- Document summaries.
- Suggested questions.
- Conversation renaming.
- Markdown rendering.
- Copy answer functionality.
- Dark mode.

Every visible button and interaction must be functional. Do not create placeholder features or fake processing states.

## 12. Database and Backend Architecture

Design a maintainable, scalable, modular architecture.

Include appropriate database entities for:

- Users.
- Authentication sessions, if required.
- Documents.
- Document versions.
- Document chunks.
- Embeddings.
- Processing jobs.
- Chat sessions.
- Chat messages.
- Citations.

Implement:

- Database migrations.
- Foreign key constraints.
- Appropriate indexes.
- Transactional operations.
- User-scoped queries.
- Reliable document lifecycle management.
- Consistent API response structures.
- Centralized error handling.
- Separation of routes, controllers, services, repositories, and RAG logic where appropriate.

Avoid unnecessary microservices or overengineering.

## 13. Reliability and Performance

Handle realistic failure scenarios:

- Invalid PDF uploads.
- Corrupted PDFs.
- Empty PDFs.
- Duplicate uploads.
- Unsupported or scanned documents.
- Embedding API failures.
- LLM API failures.
- Database failures.
- Network interruptions.
- Processing timeouts.
- Concurrent document uploads.
- Document replacement during processing.
- Document deletion during processing.
- Rate limits.
- Questions with no supporting evidence.

Use bounded retries, appropriate timeouts, transactional consistency, and clear user-facing error messages.

Do not report successful processing until the document is actually ready for retrieval.

## 14. Automated Testing and Verification

Implement and execute meaningful unit, integration, and end-to-end tests.

At minimum, verify:

- User registration and login.
- Invalid authentication.
- Unauthorized API access.
- Cross-user document access prevention.
- Cross-user vector retrieval prevention.
- Cross-user chat access prevention.
- PDF upload and processing.
- Multiple document retrieval.
- Accurate factual answers.
- Citation correctness.
- Numerical and table-based questions.
- Long PDF processing.
- Questions with insufficient evidence.
- Conflicting document information.
- Prompt injection resistance.
- Document replacement.
- Prevention of outdated version retrieval.
- Complete document deletion.
- Prevention of deleted content retrieval.
- Background job race conditions.
- Invalid file handling.
- AI provider failure handling.
- Critical frontend user flows.

Use realistic test documents containing known facts, tables, conflicting information, multiple versions, and malicious instructions.

Include a small RAG evaluation dataset with expected answers and supporting pages.

Run actual tests, linting, TypeScript checks, production builds, and browser-based verification.

Never claim that a test passed unless it was actually executed successfully.

Clearly report any tests that could not be executed and why.

## 15. Deployment and Reproducibility

The company must be able to run and test the application easily.

Provide either:

- A fully functional deployed application URL.

OR

- A documented single command that starts the entire application after required environment configuration.

Prefer Docker Compose for reproducible local startup.

Include:

- Frontend service.
- Backend service.
- PostgreSQL with pgvector.
- Database migration setup.
- Persistent storage.
- Health checks.
- Environment configuration.
- Clear startup instructions.

Verify the setup from a clean environment wherever possible.

Do not expose secrets or deploy private documents.

## 16. Git Repository and Commit History

Maintain a clean Git repository with meaningful incremental commits throughout development.

Do not create an artificial or fabricated commit history after implementation.

Commit completed and verified milestones separately, including:

- Project initialization.
- Authentication.
- Database architecture.
- Document processing.
- RAG pipeline.
- Privacy and security.
- Document versioning and deletion.
- Frontend implementation.
- Testing.
- Documentation and deployment.

Keep secrets, uploaded private documents, generated dependencies, and unnecessary build artifacts outside Git.

## 17. Mandatory README Documentation

Create a comprehensive README.md containing:

- Project overview.
- Features.
- Technology stack.
- Prerequisites.
- Installation instructions.
- Environment variable configuration.
- Single-command startup instructions or deployed URL.
- Architecture diagram.
- Database design.
- API overview.
- RAG pipeline explanation.
- Retrieval and chunking strategy.
- Citation validation approach.
- Privacy and multi-user isolation strategy.
- Document versioning strategy.
- Document deletion strategy.
- PDF and table processing approach.
- Prompt injection protection.
- Testing instructions.
- Actual test results.
- Important technical decisions.
- Alternatives considered.
- Trade-offs.
- Features intentionally excluded and why.
- Known limitations.
- Biggest product risks.
- Future improvements.

Be transparent about limitations. Do not describe incomplete functionality as implemented.

## 18. Mandatory AI Usage Documentation

The assessment explicitly requires documentation of AI usage.

Create AGENTS.md and AI_USAGE.md containing:

- AI tools used.
- Main development prompts, including this prompt.
- Project-specific AI coding instructions.
- How AI assisted implementation.
- How generated code was reviewed.
- How AI-generated changes were verified.
- At least one genuine example where AI produced an incorrect solution.
- How that mistake was identified.
- How it was corrected.
- Relevant test results or commit references demonstrating the correction.

Record real AI mistakes during development.

Do not invent an AI mistake, test result, or development activity to satisfy the assessment.

## 19. Mandatory Demo Video Preparation

Prepare a concise demo script and recording checklist covering:

- User signup and login.
- PDF upload.
- Document processing.
- Asking questions.
- Accurate answers with citations.
- Viewing supporting sources.
- Table-based questions.
- Insufficient-evidence handling.
- Document version replacement.
- User data isolation.
- Document deletion.
- Professional UI.
- The one technical decision I would defend hardest and why.

Explain the decision, alternatives, trade-offs, and how it addresses the company's user requirements.

If actual video recording is unavailable, provide a complete recording script and clearly mark the video as pending manual recording.

Do not claim that a video exists unless it has actually been created.

## 20. Development Execution Plan

Execute the project in the following phases:

Phase 1: Project setup, architecture, database, and authentication.

Phase 2: Document upload, PDF extraction, table handling, chunking, and embeddings.

Phase 3: RAG retrieval, answer generation, citation validation, and chat.

Phase 4: Privacy, security, prompt injection protection, document versioning, and complete deletion.

Phase 5: Professional frontend and complete frontend-backend integration.

Phase 6: Automated testing, RAG evaluation, security testing, browser verification, and bug fixes.

Phase 7: Deployment or single-command startup, README, AI usage documentation, and demo preparation.

For every phase:

- Implement actual working functionality.
- Execute relevant tests.
- Fix discovered issues.
- Verify integration with previous phases.
- Create a meaningful Git commit.
- Update the requirement completion checklist.

Do not stop after generating a plan or scaffolding. Continue with actual implementation.

Prioritize mandatory assessment requirements before optional enhancements.

## 21. Final Acceptance Criteria

The final application must allow ViralLens reviewers to independently:

- Create a new account.
- Upload their own previously unseen documents.
- Ask arbitrary questions.
- Receive accurate document-grounded answers.
- Verify citations against original sources.
- Ask questions about long PDFs and tables.
- Receive an appropriate response when evidence is insufficient.
- Replace a document without receiving outdated answers.
- Delete a document without its content remaining retrievable.
- Verify that other users cannot access their private information.
- Run the application using the documented setup.
- Review the repository and meaningful commit history.
- Understand the technical decisions, trade-offs, limitations, and risks.

Create REQUIREMENTS.md mapping every original assessment requirement and user expectation to its implementation, relevant files, verification tests, and actual completion status.

Before declaring the project complete, perform a comprehensive audit against all 21 sections of this prompt and the original ViralLens assessment requirements.

Report:

- Implemented requirements.
- Actual test results.
- Security verification results.
- RAG evaluation results.
- Build status.
- Git commit history.
- Application startup command.
- Deployment status.
- Known limitations.
- Remaining manual tasks.
- Final submission checklist.

Do not fabricate functionality, test results, citations, security guarantees, deployment URLs, or completion claims.

The goal is not merely to build a chatbot. The goal is to deliver a trustworthy, secure, reliable, production-minded document intelligence application that satisfies the ViralLens assessment and can withstand independent reviewer testing.

Start implementation now.