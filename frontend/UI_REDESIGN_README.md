# B-Code Frontend UI Refresh — Overlay Package

This package refreshes the B-Code frontend presentation and shared workspace navigation. It is intentionally an **overlay**, not a replacement frontend archive: it contains only files added or modified for this update. Existing files that are not listed below are not removed or overwritten.

## Installation

1. Stop the frontend development server.
2. Make a backup of the current `frontend` folder.
3. Extract this ZIP into the existing B-Code project root — the folder that contains both `frontend` and `backend`.
4. Allow the listed files to overwrite their existing versions.
5. Start the frontend and run the checks below.

Do not extract the archive inside `frontend` itself; the paths already begin with `frontend/`.

## Files included

Modified files:

- `frontend/index.html`
- `frontend/src/App.jsx`
- `frontend/src/components/Navbar.jsx`
- `frontend/src/index.css`
- `frontend/src/pages/AdminCoinsManagement.jsx`
- `frontend/src/pages/Barcode.jsx`
- `frontend/src/pages/Barcode/Excel.jsx`
- `frontend/src/pages/Barcode/Multiple.jsx`
- `frontend/src/pages/FilterImei.jsx`
- `frontend/src/pages/ProfilePage.jsx`

New file:

- `frontend/UI_REDESIGN_README.md`

No backend, database, environment, dependency, API client, authentication context, permission logic, or Stripe integration files are included or changed.

## UI and UX changes

- Introduced a shared workspace visual language: neutral canvas, restrained blue accent, consistent typography, surface borders, spacing, inputs, buttons, tables, and focus states.
- Reworked the workspace sidebar and top bar, including clearer active navigation, responsive mobile navigation, user menu, keyboard Escape handling, and stable hook ordering while authentication state loads.
- Unified workspace content spacing and heading hierarchy across all protected pages through the shared layout and global component styles.
- Removed legacy negative-margin layout hacks from the active Barcode Generator, Multiple Barcode, Excel Barcode, and IMEI utility pages.
- Restyled the IMEI utility and improved copy feedback so copying no longer forces a page reload.
- Refined Profile and User Credits presentation without changing their existing update or API handlers.
- Added responsive and reduced-motion handling for the shared shell.

## Verification

The edited JavaScript/JSX files were syntax-parsed successfully, and the stylesheet was parsed successfully. The local dependency installation did not complete in the build environment, so a full Vite build and ESLint run were not available here.

Run these commands on the project machine:

```powershell
cd frontend
npm run lint
npm run build
```

Then manually check the Dashboard, Procurement, Inventory, Stocktaking, Sales, Analytics, Business Intelligence, Barcode Generator (Single / Multiple / Excel), IMEI utility, Profile, and User Credits screens at desktop and mobile widths.
