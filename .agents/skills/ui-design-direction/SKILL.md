---
name: ui-design-direction
description: >-
  Swiss Editorial Engineer design system, Obsidian/Paper dual-theme tokens,
  typography, motion, and accessibility standards for My-Portfolio.
---

# UI Design Direction — My-Portfolio

## Creative Direction: Swiss Editorial Engineer
- **Palette:** Slate-Graphite dark default (`#0f1217` canvas, `#161b23` surface, `#1f2631` elevated, `#e6eaf0` ink) with Architectural Stone light parity (`#eff1f4` canvas, `#ffffff` surface, `#e5e8ee` elevated, `#161b22` ink).
- **Accent:** Refined cobalt (`#6a9bf7` links/indicators dark, `#1d4ed8` light; solid primary buttons `#2563eb` dark / `#1d4ed8` light for `≥ 5.17:1` WCAG AA contrast with `#ffffff`). All 60+ theme token pairs verified `≥ 4.90:1`.
- **Typography (3 families):**
  - Display / statements: `Space Grotesk` (`500`–`700`, tight `-0.03em` to `-0.04em` tracking, `tabular-nums` on metrics)
  - Body / UI: `Inter` (`400`–`600`, comfortable `14.5px` prose with `1.65` leading, `max-w-[65ch]`)
  - Index / metadata / refs: `JetBrains Mono` (`400`–`500`, `11px` chapter numbers, IDs, dates, counters)
- **Layout Grammar:** Architectural `max-w-[1160px]` hairline guide rails on desktop, floating translucent header bar, generous editorial whitespace, magazine-spread featured projects, 2-column gallery / tabular ledger toggle, long-form case-study essay with sticky chapter rail, dual-pane contact concierge, split-pane admin Messages mail client, and tabbed 4-section Profile Settings.

## Motion & Accessibility
- Opt **in** to spatial motion via `@media (prefers-reduced-motion: no-preference)`; keep elements visible by default.
- Animate compositor-only properties (`transform`, `opacity`) plus color/border transitions; avoid endless (>5s) auto-running pulse animations.
- Maintain `WCAG AA+` contrast in both themes, responsive `375px`–`1440px+` with zero horizontal overflow, semantic HTML labels, keyboard-accessible dialogs (`Escape` close, `role="dialog"`, `aria-modal="true"`), and touch-visible action controls (never hover-only).
