# Personal Portfolio Platform

Full-stack software engineering portfolio and authenticated Admin Control Center built from scratch with **React 19**, **Vite**, **Tailwind CSS v4**, **Express 5**, **TypeScript**, and **PostgreSQL**.

Requirements live in [FUNCTIONAL_REQUIREMENTS.md](./FUNCTIONAL_REQUIREMENTS.md), and the locked UI skeleton lives in [docs/mockup.html](./docs/mockup.html).

## Architecture

- **`backend/`** — Express 5 + TypeScript + `pg` (`node-postgres`) + Zod + bcryptjs + JWT + Nodemailer
  - Versioned SQL schema in `backend/migrations/001_initial_schema.sql`
  - Parameterized SQL queries, UUID validation (`400`/`404`), `ILIKE` wildcard escaping, Helmet, CORS allow-list, JSON size cap (`100kb`), and rate limiting on login & contact submission
- **`frontend/`** — React 19 + Vite + TypeScript + Tailwind CSS v4 + React Router v7 (SPA mode)
  - Dark matte charcoal default with clean Light mode parity (zero-FOUC inline script + `localStorage` + `color-scheme` sync)
  - Single shared `ProfileProvider`, keyboard-accessible dialogs, and full loading/empty/error states

## Prerequisites

- Node.js `>= 20` (developed on `v24.13.0`)
- PostgreSQL 17 (local service `postgresql-x64-17` or any PostgreSQL instance)

## Quick Start

### 1. Backend Setup

```powershell
cd backend
npm install
Copy-Item .env.example .env
# Edit backend/.env with your PostgreSQL DATABASE_URL, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
```

Create the PostgreSQL database (e.g. `portfolio_db`), then apply migrations and seed the initial profile:

```powershell
npm run migrate
npm run seed
npm run dev
```

*(Note: `npm run seed` refuses to overwrite an existing profile unless `--force` is explicitly passed.)*

API runs at `http://localhost:5001/api` (`GET /api/health` checks DB connectivity).

### 2. Frontend Setup

```powershell
cd frontend
npm install
Copy-Item .env.example .env
# Confirm VITE_API_URL=http://localhost:5001/api
npm run dev
```

App runs at `http://localhost:5173`.

## Verification Commands

```powershell
# Backend
cd backend
npm run typecheck
npm run build
npm test

# Frontend
cd frontend
npm run typecheck
npm run lint
npm run build
npm test
```

## Security Notes

- Never commit `.env` files, credentials, API keys, or tokens (protected by `.gitignore`).
- Public `GET /api/profile` never exposes `password_hash` or private admin login `username`.
- Contact form submissions are persisted even when SMTP (`EMAIL_USER`/`EMAIL_PASS`) is not configured (`emailSent: false`).
