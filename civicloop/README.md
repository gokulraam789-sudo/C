# CivicLoop

Civic issue reporting and public accountability for Chennai, Tamil Nadu.
Citizens report problems, departments fix them with photo evidence, citizens verify the fix, and anyone can watch the numbers.

> **Current status: Phase 1 of 7 (frontend only).** The app runs entirely on a demo data layer stored in your browser.
> There is no database, backend, PWA or deployment yet. Those come in later phases.

## Run it (GitHub Codespaces)

```bash
cd civicloop
npm install
npm run dev
```

Codespaces will show a pop-up "Open in Browser" for port 5173. If not, open the **Ports** tab and click the globe icon beside 5173.

Other commands: `npm run build` (production build) and `npm run preview`.

## Demo accounts (demonstration only)

All accounts use the password `demo1234`.

| Role | Email |
|---|---|
| Citizen | tharika@, arjun@, meena@, karthik@, fatima@ `civicloop.demo` |
| Department | roads@, waste@, water@, lights@ `civicloop.demo` |
| Administrator | admin@civicloop.demo |

Tharika has a complaint (CL-2026-0017) waiting for her verification. Data is stored in `localStorage`; Admin > Settings > "Reset demo data" restores the original set.

## The 22 routes

| # | Path | Who |
|---|---|---|
| 1 | /login | everyone |
| 2 | /register | everyone |
| 3 | /citizen | citizen |
| 4 | /citizen/report | citizen |
| 5 | /citizen/complaints | citizen |
| 6 | /citizen/complaints/:id | citizen |
| 7 | /citizen/map | citizen |
| 8 | /citizen/notifications | citizen |
| 9 | /citizen/profile | citizen |
| 10 | /department | department |
| 11 | /department/complaints | department |
| 12 | /department/complaints/:id | department |
| 13 | /department/performance | department |
| 14 | /admin | admin |
| 15 | /admin/complaints | admin |
| 16 | /admin/complaints/:id | admin |
| 17 | /admin/departments | admin |
| 18 | /admin/users | admin |
| 19 | /admin/duplicates | admin |
| 20 | /admin/settings | admin |
| 21 | /public | anyone |
| 22 | /public/map | anyone |

## Folder structure

```
src/
  main.jsx, App.jsx, index.css      app entry, all routes, global styles
  services/api.js                   ALL data calls (demo now, Express backend in Phase 3)
  services/auth.js                  login/register/logout (demo now, Supabase Auth later)
  services/geocode.js               Nominatim lookups (cached, ~1 request/second)
  data/demoData.js, store.js        demo seed data + in-browser store
  context/AuthContext.jsx           current user
  hooks/useApi.js                   loads data and refreshes on change (stands in for Realtime)
  utils/                            helpers, performance score, image compression
  components/                       Layouts, ui, maps, CameraCapture, Charts, tables, timeline
  pages/{auth,citizen,department,admin,public}/   one file per route
```

## Technology (Phase 1)

React 18, Vite, JavaScript, Tailwind CSS 3, React Router, Lucide, React Leaflet, Axios, React Hook Form, Recharts, exifr, self-hosted fonts via @fontsource (Tinos and Arimo).
Added in later phases: Supabase, Express, Zod, Helmet, vite-plugin-pwa and the rest of the backend stack.

## Environment variables

Phase 1 needs none. See `.env.example`. Never commit a real `.env`.

## Notes

- Maps use OpenStreetMap tiles until you set `VITE_TILE_URL` (MapTiler) for production.
- Photos in demo complaints are placeholders; photos you upload or capture are real (kept in browser storage).
- Demo credentials are for demonstration only and must never be used in production.
