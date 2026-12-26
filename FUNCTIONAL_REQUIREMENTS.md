# Functional Requirements Document (FRD) — Personal Portfolio Platform

**Version:** 1.1  
**Date:** 2026-12-26  
**Source System:** `My-Portfolio` (extracted from full codebase audit)

> **UI Design Freedom Note:** Visual layout, typography, spacing, component framing, navigation style, and aesthetic direction are **not** restricted by this document. Only functional capabilities, routes, API/data contracts, security rules, accessibility (`WCAG AA+`), light/dark parity, responsiveness, and loading/empty/error states are binding requirements.

---

## 1. Purpose & Scope

This document defines the complete functional, data, integration, security, and non-functional requirements for a dynamic personal software engineering portfolio platform with:

1. **Public Portfolio Website** — showcases owner profile, resume, skills/tech stack, engineering projects with detailed case studies, live portfolio metrics, and a contact inquiry form.
2. **Authenticated Admin Control Center** — enables the portfolio owner to manage profile details, credentials, projects, tech stack entries, and incoming visitor messages (including email replies).

---

## 2. User Roles

| Role | Description | Access |
| --- | --- | --- |
| **Visitor (Public)** | Unauthenticated user browsing the portfolio. | Public pages, public read APIs, and contact message submission. |
| **Administrator (Owner)** | Authenticated single owner managing portfolio content and inquiries. | All public features plus protected admin dashboard and CRUD APIs. |

---

## 3. Functional Requirements

### 3.1 Public Portfolio Pages

#### FR-PUB-01: Landing / Home Page (`/`)
- Display owner identity: full name, profession, headline description, supporting bio, profile photo, location, availability indicator, and years of experience.
- Provide primary navigation actions: **Explore Projects** (`/projects`) and **Download Resume / CV** (uses configured `cvUrl`, with optional bundled fallback PDF).
- Display external social/contact links (GitHub, LinkedIn, Telegram, Website, public Contact Email) only when configured with valid URLs (`http:` / `https:` / `mailto:`).
- Display **live portfolio metrics** sourced from backend (never hardcoded):
  - Years of experience (from profile)
  - Total projects count
  - Completed projects count
  - Active technologies count
- Display **featured/recent projects** linking directly to their case-study detail pages.
- Display **tech stack showcase** loaded dynamically from database (name + logo image).
- Handle loading, empty, and API error states with a working **Retry** action.

#### FR-PUB-02: Projects Archive (`/projects`)
- Fetch and display all published projects from the backend.
- Support **search** across project title, description, and tech stack tags.
- Support **filtering by lifecycle status**: `All`, `Completed`, `In Progress`, `Planned`.
- Support **filtering by technology** (dynamically populated from available project `techStack` values).
- Support **resetting all active filters** in one click.
- Support switching between **Grid (cards)** and **List (table/index)** views.
- Show matching project count (e.g., `Showing X of Y`).
- Each project item displays title, short summary, status badge, tech stack tags, reference ID, link to full details (`/projects/:id`), and optional GitHub / Live Demo external links.
- Handle loading, empty (with filter reset), and error (with retry) states.

#### FR-PUB-03: Project Case Study Details (`/projects/:id`)
- Fetch single project by unique identifier (`GET /api/projects/:id`).
- Display back navigation to `/projects`, title, status badge, short ID, summary description, tech stack tags, and optional **Live Demo** / **Source Code** links.
- Display project preview screenshot (`imageUrl`) when present.
- Conditionally render:
  - **Problem Statement** (`problem`)
  - **Technical Solution** (`solution`)
  - **Key Features / Engineering Highlights** (`features` list)
- Handle invalid ID (`400`), missing project (`404`), loading, and network error states with retry and return link.

#### FR-PUB-04: Contact Page (`/contact`)
- Display public contact channels loaded from profile: public contact email (`mailto:`), phone (`tel:`), location, LinkedIn, GitHub, Telegram, and Website (only valid configured entries).
- **Never** expose the private admin login `username` as the public email.
- Provide a contact inquiry form with required fields:
  - `name` (1–120 characters)
  - `email` (valid email format, max 254 characters)
  - `message` (1–5000 characters, live character counter)
- Validate fields client-side and server-side; display inline error feedback and toast notification on failure.
- Submit inquiry to `POST /api/messages`; show loading/disabled state during submission to prevent duplicate sends.
- Persist inquiry to database even if email notification delivery fails (best-effort SMTP notification returning `emailSent` flag).
- Display confirmation screen on success with an option to send another message.

#### FR-PUB-05: Global Navigation, Theme & Error Handling
- Sticky responsive navigation with active route state across `Home`, `Projects`, `Contact`, and discrete `Admin` / `Dashboard` access.
- Mobile-friendly menu drawer with backdrop scrim and automatic close on route change.
- **Light / Dark Mode toggle** persisted in `localStorage`, defaulting to system preference (`prefers-color-scheme`), applied before first paint to prevent theme flash.
- Responsive footer with copyright, navigation links, and configured social icons.
- Dedicated **404 Not Found** page for unmatched routes with links back to Home and Projects.
- Single shared public profile fetch across header, footer, home, and contact pages (avoiding duplicate API calls).

---

### 3.2 Authentication & Session Management

#### FR-AUTH-01: Admin Login (`/admin/login`)
- Authenticate using `username` (email/identifier) and `password`.
- Include password show/hide toggle, loading/disabled submit state, inline error banner, and toast feedback.
- Verify credentials against bcrypt-hashed password stored in database.
- Issue signed **JWT** token with expiration (2 hours in hardened backend).
- Redirect already-authenticated admins directly to `/admin/dashboard` (or original requested admin route).
- Protect login endpoint against brute-force attempts via rate limiting.

#### FR-AUTH-02: Route Protection & Session Lifecycle
- Guard all `/admin/*` workspace routes (redirect `/admin` index to `/admin/dashboard`).
- Unauthenticated users visiting protected admin routes are redirected to `/admin/login` while preserving target path.
- Validate JWT presence and client-side expiration (`exp` claim) on application boot; clear stale/legacy storage flags.
- Automatically clear session and redirect to login on any `401 Unauthorized` response from protected APIs (except failed login attempts).
- **Sign Out** button clears `token` and `user` from storage immediately and redirects to `/admin/login`.

---

### 3.3 Admin Control Center

#### FR-ADM-01: Admin Layout & Navigation
- Unified admin header with mobile drawer toggle, workspace title, **View Public Site** link, and theme toggle.
- Collapsible sidebar navigation grouping:
  - **Workspace:** Dashboard, Projects, Tech Stack
  - **Communications:** Messages (showing live unread non-ignored count badge)
  - **Settings:** Profile & Security
- Sidebar footer displays signed-in admin identity and **Sign Out** button.

#### FR-ADM-02: Dashboard Overview (`/admin/dashboard`)
- Fetch aggregated metrics from protected `GET /api/stats`:
  - Total Projects
  - Completed Projects (plus shipped percentage)
  - Unread Inbox Messages (excluding ignored messages) + total messages count
  - Tech Stack count
- Display **Recent Projects** list with status badge and working preview link (`/projects/:id`).
- Display **Recent Inquiries** list (excluding ignored) with unread/replied badges and dates.
- Display **Profile Summary** card with quick navigation to Edit Profile and Manage Tech Stack.
- Handle loading, empty, and error/retry states.

#### FR-ADM-03: Manage Projects (`/admin/manage-projects`) — Full CRUD
- List all projects with debounced **search** and **status filter** (`All`, `Completed`, `In Progress`, `Planned`).
- **Create Project:** Modal form with fields:
  - `title` (required)
  - `description` (required)
  - `status` (`Completed` | `In Progress` | `Planned`)
  - `imageUrl` (optional valid HTTP/HTTPS URL with live preview)
  - `problem` (optional narrative)
  - `solution` (optional narrative)
  - `features` (optional multi-line list, split by newline)
  - `techStack` (optional comma-separated list)
  - `liveLink` (optional valid HTTP/HTTPS URL)
  - `githubLink` (optional valid HTTP/HTTPS URL)
- **Update Project:** Opens same modal pre-filled with existing values; updates only the target record by unique ID without corrupting sibling items in UI state.
- **Delete Project:** Requires confirmation dialog; removes record from database and updates UI state immediately.
- Handle loading, empty, saving/disabled, and error feedback states.

#### FR-ADM-04: Manage Tech Stack (`/admin/tech-stack`) — Full CRUD
- Display configured technologies (icon preview + name + URL) with debounced search.
- **Create Technology:** Opens draft Add modal (no database write occurs until user clicks Save; Cancel leaves DB untouched).
- **Update Technology:** Opens Edit modal pre-filled with current `name` and `logoUrl` + live preview.
- **Delete Technology:** Requires confirmation dialog before permanent deletion.
- Validate non-empty `name` and strictly valid `http:`/`https:` `logoUrl`.
- Action buttons must remain accessible on touch/mobile and keyboard (never hover-only).

#### FR-ADM-05: Profile & Security Settings (`/admin/profile`)
- Fetch editable profile via protected `GET /api/profile/admin` (**never** returns password hash).
- Independent section-based updates (sending only that section's fields) with per-section saving state and automatic refresh of shared public profile context:
  1. **Core Identity** (`PUT /api/profile/identity`): `fullName`, `profession`, `yearsOfExperience`, `address`, `profilePic`, `cvUrl`.
  2. **Bio & Summary** (`PUT /api/profile/narratives`): `description`, `bio`.
  3. **Contact & Social Links** (`PUT /api/profile/connections`): `contactEmail`, `phone`, `github`, `linkedin`, `telegram`, `website`.
  4. **Admin Login Credentials** (`PUT /api/profile/credentials`):
     - `username` (required, non-empty)
     - `newPassword` (optional — blank preserves existing password; if provided, minimum 8 characters)
     - `confirmPassword` (must match `newPassword`)
     - `currentPassword` (required to verify identity before committing changes)
- New password input fields **must always initialize empty** (never pre-filled with hashes or placeholders).

#### FR-ADM-06: Messages Inbox (`/admin/messages`)
- List incoming contact inquiries sorted newest first.
- Display accurate **Unread Inquiries** badge counting only `!isRead && !isIgnored`.
- Support **debounced search** across sender name, email, and message body.
- Support combined filters:
  - Read status: `All`, `Unread Only`, `Read Only`
  - Reply status: `All`, `Replied`, `Pending Reply`
  - Ignored inbox toggle (`Show Ignored` / `Active Inbox`)
  - Local timezone date range (`start` / `end`)
  - **Reset All Filters** button (clears search, status, ignored, and date range)
- Support message actions:
  - **Mark as Read** (`PUT /api/messages/:id/read`)
  - **Toggle Ignore / Restore** (`PUT /api/messages/:id/ignore`)
  - **Reply via Email** (`POST /api/messages/:id/reply`): sends email reply via configured SMTP, records `replyText` and `repliedAt`, and marks message read. Supports follow-up replies.
  - **Delete Message** (`DELETE /api/messages/:id`): requires confirmation dialog.
- Sender email renders as clickable `mailto:` link when valid.

---

## 4. Data Models

### 4.1 Profile
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `fullName` | String | Required |
| `bio` | String | Required |
| `profession` | String | Required |
| `description` | String | Required |
| `profilePic` | String | Optional URL |
| `cvUrl` | String | Optional URL |
| `contactEmail` | String | Optional public email (separate from login `username`) |
| `linkedin`, `telegram`, `github`, `website` | String | Optional URLs |
| `address` | String | Optional |
| `phone` | String | Optional |
| `yearsOfExperience` | String | Optional (e.g., `"3+"`) |
| `username` | String | Required, unique — **private admin login ID** |
| `password` | String | Required — **bcrypt hash, never returned by any API** |
| `createdAt`, `updatedAt` | Date | Auto timestamps |

### 4.2 Project
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `title` | String | Required |
| `description` | String | Required |
| `techStack` | String[] | Optional list |
| `status` | Enum | `"Completed"` \| `"In Progress"` \| `"Planned"` (default `"In Progress"`) |
| `githubLink`, `liveLink`, `imageUrl` | String | Optional URLs |
| `problem`, `solution` | String | Optional text |
| `features` | String[] | Optional list |
| `createdAt`, `updatedAt` | Date | Auto timestamps |

### 4.3 TechLogo
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `name` | String | Required |
| `logoUrl` | String | Required valid `http:`/`https:` URL |
| `createdAt`, `updatedAt` | Date | Auto timestamps |

### 4.4 Message
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `name` | String | Required (1–120 chars) |
| `email` | String | Required valid email (≤ 254 chars) |
| `message` | String | Required (1–5000 chars) |
| `isRead` | Boolean | Default `false` |
| `isIgnored` | Boolean | Default `false` |
| `repliedAt` | Date | Optional timestamp |
| `replyText` | String | Optional text |
| `createdAt`, `updatedAt` | Date | Auto timestamps |

---

## 5. REST API Specification

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Liveness check (`{ status: "ok" }`) |
| `POST` | `/api/auth/login` | Public (rate-limited) | Authenticate admin, return `{ token, user }` |
| `GET` | `/api/profile` | Public | Return public profile fields only (excludes `password`, `username`) |
| `GET` | `/api/profile/admin` | Bearer JWT | Return editable profile including `username` (excludes `password`) |
| `PUT` | `/api/profile/identity` | Bearer JWT | Update identity, avatar, CV URL |
| `PUT` | `/api/profile/narratives` | Bearer JWT | Update `bio` and `description` |
| `PUT` | `/api/profile/connections` | Bearer JWT | Update public email, phone, social links |
| `PUT` | `/api/profile/credentials` | Bearer JWT | Verify `currentPassword`, update `username` and optional new password |
| `GET` | `/api/stats/public` | Public | Return `{ projects, completedProjects, techStack }` |
| `GET` | `/api/stats` | Bearer JWT | Return `{ projects, completedProjects, totalMessages, unreadMessages, techStack }` |
| `GET` | `/api/projects` | Public | List projects (supports `?search=` and `?status=`) |
| `GET` | `/api/projects/:id` | Public | Get single project by ID |
| `POST` | `/api/projects` | Bearer JWT | Create project |
| `PUT` | `/api/projects/:id` | Bearer JWT | Update project |
| `DELETE` | `/api/projects/:id` | Bearer JWT | Delete project (`204`) |
| `GET` | `/api/tech-logos` | Public | List tech logos (supports `?search=`) |
| `POST` | `/api/tech-logos` | Bearer JWT | Create tech logo |
| `PUT` | `/api/tech-logos/:id` | Bearer JWT | Update tech logo |
| `DELETE` | `/api/tech-logos/:id` | Bearer JWT | Delete tech logo (`204`) |
| `GET` | `/api/messages` | Bearer JWT | List messages (supports `?search=`) |
| `POST` | `/api/messages` | Public (rate-limited) | Submit contact message + best-effort email notification |
| `PUT` | `/api/messages/:id/read` | Bearer JWT | Mark message as read |
| `PUT` | `/api/messages/:id/ignore` | Bearer JWT | Toggle ignored flag |
| `POST` | `/api/messages/:id/reply` | Bearer JWT | Send SMTP reply and record reply state |
| `DELETE` | `/api/messages/:id` | Bearer JWT | Delete message (`204`) |

---

## 6. External Integrations & Environment Variables

### Backend
- `MONGO_URI` — MongoDB connection string (supports cached serverless connection reuse)
- `JWT_SECRET` — Secret key for signing/verifying admin JWT tokens
- `PORT` — Server port (default `5001`)
- `NODE_ENV` — `development` | `production` | `test`
- `FRONTEND_URL` / `CORS_ORIGINS` — Allowed browser origins
- `EMAIL_USER` / `EMAIL_PASS` — SMTP (Gmail) credentials for contact notifications & admin replies (optional for local startup)
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` / `CONTACT_EMAIL` — Used only by initial seed script

### Frontend
- `VITE_API_URL` — Base URL of backend API including `/api`

---

## 7. Security & Non-Functional Requirements

- **Password Security:** Hash passwords with bcrypt; never expose hashes in API responses or UI state; enforce minimum 8-character password updates.
- **Privacy:** Separate public `contactEmail` from private admin login `username`.
- **Secrets Hygiene:** Never commit `.env` files, credentials, or tokens; never log JWTs.
- **Injection & Abuse Protection:** Escape regex input on searches, validate ObjectIds (`400`/`404`), allow-list writable request body fields, strip CR/LF from email headers, enforce `http:`/`https:` URL allow-lists, limit JSON payload size (`100kb`), and rate-limit login and public contact endpoints.
- **Reliability:** Graceful error handling with standard HTTP status codes (`400`, `401`, `404`, `409`, `429`, `500`, `503`), masked internals in production, best-effort contact notification email delivery, and cached DB connection for serverless hosting.
- **Usability & Accessibility:** Full light/dark mode contrast (WCAG AA+), responsive across mobile/tablet/desktop with zero horizontal overflow, semantic HTML labels, keyboard-accessible dialogs (`Escape` close, ARIA roles), touch-friendly controls, clear loading/empty/error/success feedback, and reduced-motion respect.
- **Seed Safety:** Initial database seed must be env-driven and refuse to wipe existing data unless explicitly forced.
