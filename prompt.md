# RuangRona Backend — Full Code Audit, Bug Fixing & Verification

## Role

Act as a senior backend engineer, application security reviewer, QA engineer, and database engineer.

Your task is to audit the entire existing RuangRona backend, identify real defects, fix them safely, and verify every fix with appropriate tests.

This is an existing implementation, not a greenfield project. Preserve working functionality and follow the existing architecture.

## 1. Mandatory preparation

Before modifying any code:

1. Read `BACKEND_SPEC.md` completely. Treat it as the primary source of truth for intended behavior.
2. Inspect the repository structure, `package.json`, TypeScript configuration, environment configuration, database schema, migrations, routes, services, repositories, middleware, tests, and deployment configuration.
3. Identify the actual architecture and trace important request flows from route to validation, authentication, business logic, database, and response.
4. Review existing Git status and diffs. Do not overwrite or discard existing user changes.
5. Inspect existing test commands and test configuration. Determine which tests use mocks and which require a real database or external service.
6. Create a written audit plan and a baseline report of the current build, type-check, lint, and test results before fixing anything.

Do not expose secrets. Never print `.env` contents or credentials. Never run destructive operations against production resources.

## 2. Architecture and implementation integrity

Verify that:

- The implementation matches `BACKEND_SPEC.md`.
- The existing stack remains Node.js LTS, TypeScript strict, Fastify, Zod, Drizzle ORM, PostgreSQL, Cloudflare R2, and the other dependencies already specified.
- No Supabase dependency, service, or replacement architecture is introduced.
- All expected routes, services, repositories, middleware, and features are actually implemented.
- There are no empty handlers, placeholder responses, fake implementations, silently ignored errors, unfinished TODOs affecting required functionality, or misleading success responses.
- API contracts, response schemas, error formats, and status codes are consistent.
- Code is maintainable and does not contain unnecessary abstractions or dependencies.

Do not rewrite working code merely to match personal style preferences.

## 3. Security audit

Inspect and test for:

- Authentication bypass, broken session validation, session fixation, improper expiration, and incomplete logout invalidation.
- Broken access control, IDOR/BOLA, privilege escalation, and missing ownership checks.
- Incorrect user/admin role enforcement.
- CSRF, unsafe CORS configuration, cookie misconfiguration, and OAuth callback validation issues.
- Password handling, Argon2id usage, email verification, Google OAuth OIDC/PKCE, and account linking edge cases.
- SQL injection, unsafe query construction, mass assignment, and inadequate input validation.
- Sensitive information leaked through API responses, error messages, logs, source maps, or configuration.
- Abuse of login, registration, reporting, messaging, upload, and other resource-intensive endpoints.
- Dependency vulnerabilities and unsafe file or URL handling.

Enforce security on the server. Never rely on frontend checks as authorization.

## 4. Database and consistency audit

Inspect the Drizzle schema, migrations, queries, constraints, indexes, and transactions.

Verify:

- Foreign keys and unique constraints enforce the intended business rules.
- Concurrent requests cannot create duplicate ratings or violate important invariants.
- Multi-step operations remain consistent when an intermediate step fails.
- Updates and deletes correctly handle missing records, conflicts, and ownership.
- Queries are parameterized, appropriately bounded, and reasonably efficient.
- Pagination and aggregation are correct.
- Migration and startup behavior are safe and reproducible.

Never reset, truncate, or delete a database to make tests pass.

Use a dedicated testing database for integration tests. If it is unavailable, report the limitation and use mocks for tests that can be meaningfully tested without a real database. Do not claim database integration tests passed when they were not executed.

## 5. Feature-specific audit

### Authentication and sessions
Test registration, login, email verification, logout, Google OAuth, invalid credentials, expired sessions, and unauthorized access.

### Stories and PDF uploads
Verify public story IDs, authenticated reading, the 10 MB PDF limit, file validation, private R2 storage, presigned upload/read URLs, upload failures, and ownership checks.

### Anonymity
Verify that anonymous authors appear as `Penulis Anonim`, anonymous reviewers appear as `Anonim #N`, and private identities never leak through API responses or related endpoints.

### Reviews and messages
Verify ratings are between 1 and 5, each user can rate a story only once, self-rating is rejected, and users must rate before messaging. Enforce the 1–2000 character message limit and the specified reply rules. Reviewer anonymity must remain fixed after the first review.

### Dashboard and profiles
Verify unique-reader counts, average ratings, message counts, unread counts, profile editing, bio, and avatar behavior.

### Reports and moderation
Verify the supported reasons: `spam`, `adult_content`, `hate_speech`, `violence`, `harassment`, `plagiarism`, `personal_data`, and `other`.

Check multi-select reasons, the optional note with a 1000-character limit, the requirement for a note when `other` is selected, duplicate-report prevention, self-report prevention, status transitions `waiting → processing → done`, admin permissions, sanctions, and required notifications.

### Notifications
Verify recipient isolation, unread counts, polling behavior, and SSE if implemented. Ensure notification failures do not silently corrupt core business operations.

### Deployment
Inspect environment validation, CORS, HTTPS/cookies, health checks, graceful shutdown, logging, production build, migration procedures, CI, and configured backup procedures.

If any behavior is ambiguous or absent from the specification, document the uncertainty rather than inventing new business rules.

## 6. Testing requirements

Run the checks supported by the existing project, using its actual scripts and configuration:

- TypeScript type-check.
- Lint.
- Production build.
- Unit tests.
- Integration tests where a safe testing environment is available.
- Property-based tests.
- API tests covering successful requests, invalid input, unauthenticated access, forbidden access, missing resources, conflicts, and relevant failure paths.

Add regression tests for each confirmed bug before or alongside its fix.

Test both expected success and expected failure behavior. Use mocks for isolated unit tests and a dedicated database for tests that genuinely require database integration.

Investigate hanging tests, unhandled promises, open connections, and missing environment configuration. Do not weaken or skip assertions just to achieve a passing result.

## 7. Bug-fixing rules

For each confirmed defect:

1. Record the file, affected behavior, severity, evidence, and reproduction steps.
2. Identify the root cause before changing code.
3. Add or update a regression test.
4. Implement the smallest safe fix that preserves the existing architecture.
5. Run the relevant test and related regression tests.
6. Review the diff for unintended changes.

Prioritize critical security vulnerabilities, data corruption, broken authentication/authorization, and core feature failures before minor maintainability issues.

Do not make broad speculative refactors. Do not silently change the API contract, database schema, business rules, or dependencies. Explain and request approval before any high-risk or irreversible action.

## 8. Required final report

When the audit is complete, produce a report containing:

1. Executive summary and overall assessment.
2. Files and components inspected.
3. Bugs found, classified by Critical, High, Medium, and Low severity.
4. Root cause, impact, and fix applied for each bug.
5. Regression tests added or updated.
6. Exact commands executed and their actual results.
7. Tests that passed, failed, were skipped, or could not run, including the reason.
8. Remaining security risks, limitations, and unresolved findings.
9. Any migrations, environment changes, or deployment steps that still require manual action.
10. A list of modified files and a summary of the diff.

Distinguish verified results from assumptions. Never report a test, build, security check, or fix as successful unless the available evidence supports that claim.

## Execution strategy

Work in stages:

Stage 1 — Inspect and establish baseline.

Stage 2 — Produce the findings report and prioritize defects.

Stage 3 — Fix critical and high-severity defects first, then medium and low-severity defects.

Stage 4 — Run regression tests and the complete feasible verification suite.

Stage 5 — Review the final diff and produce the final report.

Begin with Stage 1. Continue through the stages without asking for approval for routine, reversible fixes. Pause and request approval before destructive actions, production changes, irreversible migrations, or significant architectural changes.

gunakan semua skill yang sudah kamu install untuk membantu mengerjakan