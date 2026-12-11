# ViralLens — Final Submission Preparation

Continue from the existing ViralLens application. The development, UI redesign, RAG evaluation, and edge-case testing have already been completed.

Your current objective is to prepare a professional, complete, and reviewer-friendly submission that satisfies the original ViralLens take-home assessment.

Do not redesign the UI, add unnecessary features, reset the database, or modify existing working business logic.

## 1. Git Repository and Commit History

Prepare the existing Git repository for final submission.

- Preserve the entire genuine incremental Git commit history.
- Do not squash, rewrite, or fabricate commits.
- Review the repository structure and remove unnecessary generated artifacts from tracking where appropriate.
- Verify that .env files, API keys, credentials, private PDFs, database files, and sensitive user data are not tracked.
- Check the entire Git history for accidentally committed secrets.
- Verify .gitignore and .env.example.
- Ensure all necessary source code, migrations, configuration files, tests, and documentation are included.
- Ensure the Git working tree is clean.
- Prepare the repository for uploading to GitHub.
- Do not create a public repository or push remotely without my approval.

Provide the final Git status, commit count, commit history summary, and commands required to push the repository to GitHub.

## 2. Single-Command Application Startup

The company requires either a deployed URL or one command that starts everything.

Use the existing Docker Compose setup as the primary submission method.

The reviewer should be able to clone the repository, configure the required environment variables, and start the complete application using:

docker compose up --build

Verify that this command starts:

- Next.js frontend.
- Express.js backend.
- PostgreSQL database with pgvector.
- Database migrations.
- Document processing services and workers, if applicable.
- Required persistent storage.
- Health checks.

Test startup in an isolated clean environment without deleting existing user data or database volumes.

Ensure .env.example contains every required and optional environment variable with safe placeholder values.

Clearly explain how reviewers can obtain and configure their own Gemini API key and optional fallback provider keys.

Document the application URL, API health endpoint, prerequisites, startup instructions, shutdown instructions, and common troubleshooting steps.

Do not include my personal API keys in the repository.

## 3. Professional README.md

Review and improve the existing README.md.

The README must directly answer all questions requested by ViralLens:

- How to run the application.
- How the application works.
- Important technical decisions.
- Trade-offs made during development.
- What was intentionally not built and why.
- Biggest risks in the product.

Include the following sections:

### Project Overview
Explain the problem, solution, and intended users.

### Core Features
Describe authentication, PDF upload, RAG chat, citations, user isolation, document versioning, table extraction, document summaries, suggested questions, deletion, and implemented LLM fallback functionality.

### Technology Stack
Clearly identify TypeScript, Next.js, Tailwind CSS, Express.js, PostgreSQL, pgvector, Docker, and actual AI providers.

### Quick Start
Provide exact commands and environment configuration required to run the project.

### System Architecture
Include a readable Mermaid architecture diagram showing frontend, backend, authentication, PDF processing, embeddings, vector retrieval, LLM generation, citations, and database.

### RAG Pipeline
Explain document extraction, chunking, embeddings, hybrid retrieval, context selection, answer generation, citation validation, and insufficient-evidence handling.

### Privacy and Security
Explain authentication, resource ownership, multi-user isolation, private file access, prompt injection protection, and external AI provider privacy considerations.

### Document Lifecycle
Explain uploading, indexing, version replacement, stale-answer prevention, and complete application-controlled deletion.

### Technical Decisions and Trade-offs
Explain why the actual technologies and architectural approaches were selected, alternatives considered, benefits, and limitations.

### What Was Intentionally Not Built
Document features that were excluded or only partially implemented and explain why.

### Biggest Product Risks
Discuss actual risks, including:

- Hallucinations and misleading citations.
- Complex PDF table extraction.
- Scanned PDF quality.
- External AI provider quotas and availability.
- Third-party data retention.
- Concurrent document operations.
- Processing reliability and scalability.

### Testing and Evaluation
Include actual verified test results, RAG evaluation results, browser testing, security tests, concurrency tests, and known untested scenarios.

### Known Limitations
Be transparent about partially verified features, unavailable providers, and remaining edge cases.

Keep the README professional, concise, technically accurate, and easy for a reviewer to navigate.

Do not claim functionality that has not been implemented or verified.

## 4. AI Setup and AI Usage Documentation

The assessment explicitly requires the AI coding setup, main prompts used, and at least one genuine example where AI was wrong and how the mistake was caught.

Create or improve the following files:

### AGENTS.md

Document the actual Codex development instructions, including:

- Mandatory technology stack.
- Project architecture and coding conventions.
- Security requirements.
- RAG accuracy requirements.
- Testing expectations.
- Git commit practices.
- Rules against fabricated results.
- Rules for preserving existing functionality and user data.

### AI_PROMPTS.md

Include the actual available major prompts used during development:

- Initial master implementation prompt.
- RAG verification prompt.
- Security and concurrency testing prompt.
- Additional feature improvement prompt.
- Multi-LLM fallback prompt.
- Frontend redesign prompt.
- Final edge-case testing prompt.
- Final submission preparation prompt.

Preserve original prompt wording wherever available.

If an original prompt is unavailable, explicitly label any reconstruction as a summary rather than presenting it as the exact original prompt.

### AI_USAGE.md

Explain:

- How Codex was used during development.
- Which implementation tasks AI assisted with.
- How generated code was reviewed and verified.
- How automated tests and live RAG evaluations were used to identify mistakes.
- How human oversight contributed to the development process.

Document these genuine previously discovered mistakes using existing evidence:

**Mistake 1: UNICEF expenditure retrieval failure**

Explain the original retrieval failure, how the live evaluation exposed it, how semantic and keyword retrieval candidates were merged to correct it, and the actual successful regression result.

**Mistake 2: Concurrent document version allocation race**

Explain how concurrent replacement requests initially caused HTTP 500 errors, how concurrency testing exposed the issue, how version allocation locking corrected it, and how subsequent tests verified unique versions and correct active-version retrieval.

Include actual commit references and relevant test evidence where available.

Do not invent AI mistakes, human review activities, test results, or commit references.

## 5. Requirements Traceability

Review and update REQUIREMENTS.md to map all six original ViralLens user expectations to:

- Implemented solution.
- Relevant source files.
- Verification tests.
- Actual test results.
- Remaining limitations.

Also verify all mandatory technology and submission requirements.

Keep EDGE_CASE_REPORT.md consistent with the final implementation.

Do not hide failed or untested scenarios.

## 6. Final Verification

Before declaring the repository ready:

- Run the existing automated tests.
- Run lint and TypeScript checks.
- Run frontend and backend production builds.
- Verify Docker Compose configuration.
- Verify application startup and health endpoints.
- Verify repository cleanliness.
- Verify that no secrets or private documents are tracked.
- Verify that all README commands are accurate.
- Verify that all documentation links and file references are valid.

Avoid unnecessary live API calls that could exhaust free-tier quotas.

Clearly distinguish previous verified results from newly executed tests.

Create a meaningful final documentation and submission preparation commit.

## 7. Final Submission Report

Provide:

1. Repository readiness status.
2. Actual Git commit count.
3. Git working tree status.
4. Final application startup command.
5. Required environment variables.
6. README completion status.
7. AI setup and prompt documentation status.
8. Genuine AI mistakes documented.
9. Actual verification results.
10. Remaining limitations.
11. Exact commands to upload the repository to GitHub.
12. Remaining manual submission tasks.

The final repository must be easy for ViralLens reviewers to clone, configure, run, inspect, and evaluate.

Do not deploy or push the repository without my approval.

Do not fabricate any completion claims.

Start the final submission preparation now.