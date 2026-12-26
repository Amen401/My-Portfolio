---
name: architecture-conventions
description: >-
  Full-stack architecture and coding conventions for the TypeScript React 19,
  Tailwind CSS v4, Express 5, and PostgreSQL portfolio platform.
---

# Architecture Conventions — My-Portfolio

## Stack & Structure
- **`backend/`** — Express 5 + TypeScript + `pg` (`node-postgres`) + Zod + Nodemailer.
  - Layer flow: `routes/` → `middlewares/` (auth, validate, rateLimiters) → `controllers/` → `services/` / `db/` (`pg.Pool`).
  - Versioned SQL migrations live in `backend/migrations/NNN_<name>.sql`; run idempotently via `backend/src/db/migrate.ts`.
- **`frontend/`** — React 19 + Vite + TypeScript + Tailwind CSS v4 (`@tailwindcss/vite`) + React Router v7 (SPA mode via `react-router`).
  - CSS-first Tailwind config in `src/index.css` using `@import "tailwindcss";` and `@custom-variant dark (&:where(.dark, .dark *));`.

## Data & API Contracts
- Database columns use `snake_case`; REST JSON DTOs use `camelCase` via `backend/src/utils/mappers.ts`.
- Primary keys are `UUID` (`gen_random_uuid()`). Validate UUID format before querying (`400` invalid syntax, `404` missing row).
- Always use parameterized SQL (`$1, $2, ...`); escape `%`, `_`, `\` on `ILIKE` searches via `escapeLike`.
- Never expose `password_hash` or private login `username` on public endpoints (`GET /api/profile`).
- Validate every writable body with Zod allow-lists and validate URLs to `http:` / `https:` (or `mailto:` / `tel:` for display links only).
- Reuse `ProfileContext` on the frontend so header, footer, home, and contact share a single `GET /api/profile` request.
