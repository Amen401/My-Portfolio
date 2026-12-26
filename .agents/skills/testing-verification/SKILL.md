---
name: testing-verification
description: >-
  Automated testing, build verification, and database migration/seed safety
  rules for My-Portfolio.
---

# Testing & Verification — My-Portfolio

## Safety Rules
- Never run destructive migrations, drops, or resets against non-test databases without explicit user approval.
- Keep `backend/src/db/seed.ts` env-driven and refuse to overwrite existing records unless `--force` is explicitly passed.
- Never embed real credentials in tests or fixtures.

## Required Checks Before Reporting Done
- **Backend (`backend/`):** `npm run typecheck`, `npm run build`, and `npm test` (Vitest + Supertest covering auth, profile privacy, CRUD, validation, UUID/error handling, and unread inbox logic).
- **Frontend (`frontend/`):** `npm run typecheck`, `npm run lint`, `npm run build`, and `npm test` (Vitest + Testing Library smoke tests for routing guards, filters, forms, and URL sanitization).
- Report exact command outcomes; disclose any skipped or failing check honestly.
