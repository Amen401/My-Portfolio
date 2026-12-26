---
name: git-workflow
description: >-
  Project-specific Git and GitHub workflow rules and saved repository
  management permission for My-Portfolio.
---

# Project Git Workflow — My-Portfolio

- **Repo Management Permission:** `allowed`
- **Base Branch:** `refactor/full-audit-modernization` (main upstream: `main`)
- **Branch Naming:** Always work on a dedicated task branch (`feature/<slug>`, `fix/<slug>`, `chore/<slug>`, `docs/<slug>`, `refactor/<slug>`); never commit directly to `main`.
- **Commit Format:** Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`).
- **Commit Trigger:** Only commit when the user explicitly requests a commit. Verify `.gitignore` protects `.env` and secret files before staging.
- **Remote & Destructive Actions:** Require separate explicit confirmation before `push`, PR creation, `merge`, `rebase`, `reset`, force-push, or branch deletion.
