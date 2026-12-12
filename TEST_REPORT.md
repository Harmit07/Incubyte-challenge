# Test Report — Event Ticket Booking System (StagePass)

Generated on: 2026-12-12

## Summary

| Suite | Runner | Test Files | Passed | Failed | Statement / Line Coverage | Branch Coverage | Function Coverage |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Backend API** (`backend/`) | Vitest + Supertest (SQLite `test.db`) | 8 | 59 | 0 | 96.74% | 87.70% | 98.71% |
| **Frontend SPA** (`frontend/`) | Vitest + React Testing Library (`jsdom`) | 8 | 12 | 0 | 84.12% | 71.69% | 59.09% |
| **Total** | | **16** | **71** | **0** | — | — | — |

---

## Backend Test Suite (`npm --prefix backend run test:coverage`)

All backend integration tests execute against a real file-based SQLite database (`backend/prisma/test.db`) migrated via Prisma before each run.

### Test Files Executed
1. `tests/integration/health.test.ts` — **1 passed** (GET `/api/health` + SQLite connectivity)
2. `tests/unit/auth.service.test.ts` — **5 passed** (registration hashing, duplicate email, email normalization, login verification)
3. `tests/unit/auth.middleware.test.ts` — **5 passed** (JWT presence/validity checks, `requireRole` RBAC enforcement)
4. `tests/integration/auth.test.ts` — **8 passed** (`POST /api/auth/register`, `POST /api/auth/login`, role-escalation guard, `409`/`401`/`400` handling)
5. `tests/unit/event.service.test.ts` — **8 passed** (event creation, unique `eventCode`, update/delete guards, search range validation)
6. `tests/integration/events.test.ts` — **10 passed** (admin-only CRUD, upcoming event ordering, multi-criteria `/api/events/search`, duplicate `eventCode` `409`, RBAC `401`/`403`)
7. `tests/unit/booking.service.test.ts` — **9 passed** (total price calculation, past-event rejection, seat limits, ownership/double-cancel/post-start cancellation rules, `addSeats`)
8. `tests/integration/bookings.test.ts` — **13 passed** (`POST /api/events/:id/book`, `totalPrice` snapshot isolation, invalid ticket counts, concurrent booking oversell protection, `POST /api/events/:id/add-seats`, `GET /api/bookings/me`, `POST /api/bookings/:id/cancel`, concurrent cancellation double-refund protection)

### Backend Coverage Breakdown (`v8`)

| Module | % Stmts | % Branch | % Funcs | % Lines |
| :--- | :---: | :---: | :---: | :---: |
| `src/app.ts` | 93.93 | 66.66 | 100.00 | 93.93 |
| `src/config/env.ts` | 100.00 | 0.00 | 100.00 | 100.00 |
| `src/controllers/*` | 95.40 | 88.57 | 100.00 | 95.40 |
| `src/errors/app-error.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/middleware/*` | 86.88 | 78.94 | 100.00 | 86.88 |
| `src/repositories/*` | 96.51 | 83.33 | 93.75 | 96.51 |
| `src/routes/*` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/services/*` | 99.46 | 98.43 | 100.00 | 99.46 |
| `src/utils/*` | 94.87 | 91.66 | 100.00 | 94.87 |
| `src/validators/*` | 100.00 | 100.00 | 100.00 | 100.00 |
| **All files** | **96.74** | **87.70** | **98.71** | **96.74** |

---

## Frontend Test Suite (`npm --prefix frontend run test:coverage`)

### Test Files Executed
1. `src/tests/App.test.tsx` — **1 passed** (unauthenticated redirect to `/login`)
2. `src/tests/AuthForms.test.tsx` — **2 passed** (login password toggle + quick-fill submit, register client-side password validation)
3. `src/tests/EventCard.test.tsx` — **4 passed** (event metadata display, enabled/disabled `Book` button for sold-out and started events, admin-only controls)
4. `src/tests/EventFilters.test.tsx` — **1 passed** (search criteria submission and filter reset)
5. `src/tests/BookingModal.test.tsx` — **1 passed** (live total price calculation and booking confirmation)
6. `src/tests/MyBookingsPage.test.tsx` — **1 passed** (status display and conditional `Cancel Booking` visibility for upcoming confirmed bookings)
7. `src/tests/DashboardPage.test.tsx` — **1 passed** (dashboard load, search filter, and booking modal flow)
8. `src/tests/AdminPage.test.tsx` — **1 passed** (create event, add seats, and delete event modals)

### Frontend Coverage Breakdown (`v8`)

| Module | % Stmts | % Branch | % Funcs | % Lines |
| :--- | :---: | :---: | :---: | :---: |
| `src/App.tsx` | 83.90 | 66.66 | 80.00 | 83.90 |
| `src/components/*` | 88.92 | 68.04 | 63.41 | 88.92 |
| `src/context/AuthContext.tsx` | 82.35 | 85.71 | 100.00 | 82.35 |
| `src/pages/*` | 87.23 | 76.47 | 65.85 | 87.23 |
| `src/utils/format.ts` | 100.00 | 57.14 | 100.00 | 100.00 |
| **All files** | **84.12** | **71.69** | **59.09** | **84.12** |

---

## Typechecks & Production Builds
* `npm --prefix backend run typecheck` (`tsc --noEmit`): **Passed**
* `npm --prefix backend run build` (`tsc -p tsconfig.build.json`): **Passed**
* `npm --prefix frontend run typecheck` (`tsc -b --noEmit`): **Passed**
* `npm --prefix frontend run build` (`tsc -b && vite build`): **Passed**
