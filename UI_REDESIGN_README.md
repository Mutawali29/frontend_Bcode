# B-Code UI redesign (v2)

Overlay: extract into the project root (the folder containing `frontend/`) and overwrite. No file is deleted; no backend, API, auth, permission or Stripe logic changed.

## Changed / new files
- frontend/tailwind.config.js  (colour scales: blue/indigo -> petrol, violet -> steel, slate/gray -> ink; fonts)
- frontend/index.html, frontend/public/bcode-mark.svg
- frontend/src/index.css  (rewritten: one design system, no stacked !important layers)
- frontend/src/App.jsx  (layout + skip link)
- frontend/src/components/Navbar.jsx (rewritten), CommandPalette.jsx (new), AuthShell.jsx (new), Login.jsx, Register.jsx
- frontend/src/pages/Dashboard.jsx, FilterImei.jsx

## Design
Navy structure, petrol for actions, one red "laser" accent used only where the product reads something (active nav, route change, login label). Fonts: Bricolage Grotesque (titles), IBM Plex Sans (UI), IBM Plex Mono (IMEI/codes), loaded from Google Fonts in index.html.

## UX additions
Ctrl/Cmd+K command palette, collapsible sidebar (remembered), breadcrumbs, dashboard period switch (30d/90d/6m), "Needs attention" strip, interactive stock bar and weekly chart, IMEI tools (extract, Luhn check, dedupe, separators), login via real form (Enter works, caps-lock hint), register errors inline instead of alert().

Note: Dashboard period switch calls the same endpoints with a wider date range. Other pages (Procurement, Inventory, Sales, Analytics, BI) are re-themed through the shared tokens; run `npm run lint && npm run build` and click through them once.

## v2.1
Dashboard reworked to remove template patterns: headline computed from live data, "needs attention" line, numbered lifecycle flow, device ledger table. Legacy pages: pill tabs become underline tabs, all-caps labels become sentence case. Browser tab titles per page, CSV export in IMEI Tools, dashboard period remembered.

## v2.2 (final polish)
Branded session-restore screen, 404 page, per-page crash guard (sidebar keeps working), offline banner, content entrance, print styles. Sales/Operations tab strips match the rest. All UI messages unified in English (error and success notices were mixed Indonesian/English; Barcode label-language dictionaries untouched). Technical wording such as "MySQL database" removed from the UI.
