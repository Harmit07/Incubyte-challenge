# StagePass — Event Ticket Booking System (TDD Kata)

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (Red → Green → Refactor)**, clean layered architecture, transactional SQLite persistence, JWT authentication with role-based access control, and a responsive React + Tailwind CSS single-page application.

---

## Key Features

### Backend REST API (`backend/`)
* **Authentication & RBAC**: User registration (`POST /api/auth/register` — always creates a standard `USER`) and login (`POST /api/auth/login`) with `bcryptjs` password hashing and JWT bearer tokens.
* **Event Management**:
  * Upcoming events listing (`GET /api/events`) sorted chronologically.
  * Multi-criteria search (`GET /api/events/search`) by `name`, `venue`, `category`, date range (`startDate`/`endDate`), and price range (`minPrice`/`maxPrice`).
  * Admin-only event creation (`POST /api/events`), updates (`PUT /api/events/:id`), deletion (`DELETE /api/events/:id`), and seat allocation (`POST /api/events/:id/add-seats`).
* **Transactional Bookings & Cancellations**:
  * Atomic ticket booking (`POST /api/events/:id/book`) using Prisma `$transaction` + conditional seat decrement to prevent overselling under concurrent requests.
  * Enforces whole-number ticket counts (`>= 1` and `<= seatsAvailable`), blocks past events, and snapshots `totalPrice` at the time of booking.
  * User booking history (`GET /api/bookings/me`) and owner-only pre-event cancellation (`POST /api/bookings/:id/cancel`) that atomically restores seats and prevents double cancellation.

### Frontend SPA (`frontend/`)
* **Auth Views**: Autofill-friendly Login and Registration forms with password visibility toggles and quick-fill evaluation buttons for seeded `USER` and `ADMIN` accounts.
* **Events Dashboard**: Live upcoming events grid, search & expandable advanced filters, seat availability badges, and `Book` action automatically disabled when sold out or started.
* **Booking Flow**: Accessible native `<dialog>` booking modal with live total price calculation and inline error handling.
* **My Bookings**: Confirmed/cancelled summary counters, booking timestamps, snapshotted prices, and conditional `Cancel Booking` actions.
* **Admin Console**: Dedicated management table plus inline event card actions to create, edit, add seats, and delete events.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend** | Node.js, TypeScript, Express 4, Zod, `bcryptjs`, `jsonwebtoken` |
| **Database & ORM** | SQLite (`dev.db` / `test.db`), Prisma ORM (`@prisma/client`) |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS v4, React Router v7, `lucide-react` |
| **Testing** | Vitest, Supertest (backend), React Testing Library & `jsdom` (frontend) |

---

## API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health and SQLite connection check |
| `POST` | `/api/auth/register` | Public | Register a new `USER` account |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/events` | Protected | List all upcoming events |
| `GET` | `/api/events/search` | Protected | Search by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin | Create a new event (enforces unique `eventCode`) |
| `PUT` | `/api/events/:id` | Admin | Update event details (enforces unique `eventCode`) |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/book` | Protected | Book `{ "tickets": N }` tickets atomically |
| `POST` | `/api/events/:id/add-seats` | Admin | Add `{ "seats": N }` seats to an event |
| `GET` | `/api/bookings/me` | Protected | View logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Protected | Cancel own upcoming booking and restore seats |

---

## Local Setup & Running Instructions

### Prerequisites
* **Node.js** v20+ (built & verified on `v23.7.0`) and **npm** (`v10+`).

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```
The backend API runs on **`http://localhost:4000`**.

#### Seeded Evaluation Accounts
Running `npm run prisma:seed` creates 6 sample upcoming events and two evaluation accounts:
* **Admin**: `admin@stagepass.dev` / `Admin123!`
* **Standard User**: `user@stagepass.dev` / `User123!`

### 2. Frontend Setup
Open a second terminal from the repository root:
```bash
cd frontend
npm install
npm run dev
```
The frontend SPA runs on **`http://localhost:5173`** and proxies `/api/*` requests to `http://localhost:4000`.

### 3. Running Tests & Coverage
From the repository root:
```bash
# Run both backend and frontend test suites
npm test

# Run with coverage reports
npm --prefix backend run test:coverage
npm --prefix frontend run test:coverage
```
See [TEST_REPORT.md](./TEST_REPORT.md) for the full test and coverage summary (71/71 passing tests across 16 test files).

### 4. Deploying to Vercel (PostgreSQL)
While local development and tests run on SQLite (`backend/prisma/schema.prisma`), production deployment on Vercel uses PostgreSQL via [backend/prisma/schema.prod.prisma](backend/prisma/schema.prod.prisma), [api/index.js](api/index.js), and [vercel.json](vercel.json):
1. Push the PostgreSQL schema & seed once from `backend/`:
   ```bash
   DATABASE_URL="<YOUR_POSTGRES_URL>" npx prisma db push --schema=prisma/schema.prod.prisma
   DATABASE_URL="<YOUR_POSTGRES_URL>" npx prisma generate --schema=prisma/schema.prod.prisma
   DATABASE_URL="<YOUR_POSTGRES_URL>" npx tsx prisma/seed.ts
   ```
2. Import the repository on Vercel (Framework Preset: **Other**, Root Directory: `.`) and configure:
   * `DATABASE_URL` = `<YOUR_POSTGRES_URL>`
   * `JWT_SECRET` = `<STRONG_RANDOM_SECRET>`
   * `JWT_EXPIRES_IN` = `1d`
   * `NODE_ENV` = `production`

---

## Application Screenshots

### Sign In & Registration
| Sign In | Create Account |
| :---: | :---: |
| ![Sign In Page](docs/screenshots/login.png) | ![Create Account Page](docs/screenshots/register.png) |

### Upcoming Events Dashboard & Ticket Booking
| Upcoming Events Dashboard | Booking Modal |
| :---: | :---: |
| ![Upcoming Events Dashboard](docs/screenshots/dashboard.jpg) | ![Booking Modal](docs/screenshots/booking-modal.jpg) |

### My Bookings & Cancellation
![My Bookings Page](docs/screenshots/my-bookings.png)

### Admin Event Console & Event Creation
| Admin Event Console | Create New Event Modal |
| :---: | :---: |
| ![Admin Event Console](docs/screenshots/admin-console.jpg) | ![Create New Event Modal](docs/screenshots/create-event-modal.jpg) |

---

## My AI Usage

### AI Tools Used
* **Antigravity (Google DeepMind / Gemini)**: Used as an interactive AI engineering pair throughout planning, backend TDD cycles, frontend implementation, and documentation.

### How I Used AI
1. **Architecture & Planning**: Collaborated with the AI to break down the assessment specification into a layered TypeScript backend (`Routes → Controllers → Services → Repositories`) with Prisma + SQLite and a React + Tailwind CSS SPA, validating trade-offs (e.g., Express over NestJS for lean Red-Green-Refactor cycles, and SQLite with transactional conditional updates for concurrency safety).
2. **Test-Driven Development (Red → Green → Refactor)**: Followed strict TDD commits across Auth (`4999822` → `dd110ad` → `77a2f10`), Events (`6f2a48c` → `bdaf52b` → `f5c0122`), and Bookings (`b7681c0` → `d96bfdd` → `b75cfb2`). I directed the AI to write failing unit and Supertest integration tests first, verified the RED failures, implemented minimal passing layers, and refactored shared helpers (`roundCurrency`, `buildSearchWhere`, booking guard methods).
3. **Concurrency & Edge-Case Hardening**: Used AI to design and test atomic Prisma `$transaction` conditional `updateMany` checks to prevent seat overselling and double-cancellation race conditions, and to verify SQLite `LIKE` vs exact case-insensitive category filtering (preventing `"concert"` from matching `"conference"`).
4. **Frontend UI & Accessibility**: Used the Modern Web Guidance workflow alongside AI to build native `<dialog>` modals (`showModal()`), autofill-ready sign-in/sign-up forms, accessible password toggles, and React Testing Library component specs.
5. **Debugging**: Diagnosed and fixed `tsconfig.build.json` output paths for `node dist/server.js`, SQLite `mode: 'insensitive'` limitations, React 19 `<search>` landmark warnings in `jsdom`, and TypeScript mock interface drift.

### Reflection on AI Impact
Using AI in structured, phased TDD increments significantly accelerated boilerplate and test-case generation while keeping business rules strictly verified against a real SQLite database at every step. The clearest value came from pairing human architectural constraints (strict Red-Green-Refactor commit boundaries, role-escalation prevention, transactional integrity) with rapid AI implementation and test feedback loops. Reviewing every generated file, typecheck, and test output remained essential—catching subtle edge cases such as `rootDir` compilation paths and jsdom modal testing behavior early.

The complete, unedited AI session transcript is preserved in [`prompts/`](./prompts/).
