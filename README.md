# Brahmachari Morning Report & Daily Attendance System

Dynamic attendance tracking and morning report dashboard built with **NestJS**, **MongoDB (Mongoose)**, and **React + Chart.js**.

## Attendance Scoring Rules
Daily attendance is marked per devotee across 4 morning programs (`Mangala Arti`, `Japa`, `Guru Puja`, `SB Class`):
- **`P` (Present)** → **100%**
- **`L` (Late)** → **50%**
- **`A` (Absent)** → **0%**
- **Unmarked (`null`)** → Excluded from averages (not counted as zero)

Daily entries automatically roll up into calendar weeks (`Mon–Sun` per month) and monthly averages on the Dashboard. Daily attendance from **April 2026 through November 2026** (imported from `Attendance.xlsx`) is stored in `backend/src/seed/apr-jun-2026.ts`, `backend/src/seed/jul-oct-2026.ts`, and `backend/src/seed/nov-2026.ts`, and seeded automatically on startup when the database is empty or missing November 2026 (configurable via `AUTO_SEED`). **December 2026** onwards is left blank so it can be marked directly on the website.

- **Public access**: The Morning Report **Dashboard** tab is open without signing in.
- **Protected access**: **Mark Daily Attendance**, **Daily Log**, and **Devotees** management require Admin sign-in when `AUTH_REQUIRED=true`.

---

## Required Credentials & Configuration

Copy `backend/.env.example` to `backend/.env` and configure:

| Variable | Purpose | Example |
|---|---|---|
| `MONGO_URI` | MongoDB Atlas or local MongoDB connection string (`MONGODB_URI` also supported) | `mongodb+srv://user:pass@cluster.mongodb.net/care` |
| `AUTH_REQUIRED` | Protect attendance marking, daily log, & roster edits with login | `true` (or `false` for open local use) |
| `ADMIN_USERNAME` | Admin login username | `admin` |
| `ADMIN_PASSWORD` | Admin password (plain text or bcrypt hash) | `harekrishna` |
| `JWT_SECRET` | Secret used to sign login tokens | `long-random-hex-string` |
| `PORT` | Backend API port | `3000` |
| `AUTO_SEED` | Seed the 40 devotees & Apr–Nov 2026 daily attendance if DB is empty | `true` |

---

## Running Locally

### 1. Configure Environment
```powershell
Copy-Item backend\.env.example backend\.env
# Edit backend\.env with your MONGODB_URI, ADMIN_PASSWORD, and JWT_SECRET
```

### 2. Development Mode (2 terminals)
Terminal 1 (NestJS API on `http://localhost:3000/api`):
```powershell
npm run dev:backend
```

Terminal 2 (React Vite UI on `http://localhost:5173`):
```powershell
npm run dev:frontend
```

### 3. Single-Server Production Mode
Build both backend and frontend, then let NestJS serve both `/api` and the built React app at `http://localhost:3000`:
```powershell
npm run build
npm run start:prod
```

---

## API Endpoints
- `GET /api/auth/status` — Auth mode & current session status
- `POST /api/auth/login` — Exchange `username` & `password` for JWT
- `GET /api/attendance/dashboard` — Dynamic weekly, monthly, program, and overall metrics
- `GET /api/attendance/daily?date=YYYY-MM-DD` — Daily roll-call sheet for a date
- `PUT /api/attendance/daily` — Bulk save daily `P` / `L` / `A` entries (protected when `AUTH_REQUIRED=true`)
- `GET /api/attendance/daily/dates?month=YYYY-MM` — List dates with saved attendance
- `GET /api/attendance/daily/range?from=...&to=...&devoteeId=...` — Query daily attendance log
- `GET/POST/PATCH/DELETE /api/devotees` — Manage devotee roster
- `POST /api/seed/apr-oct-2026` — Re-seed April–October 2026 daily records (protected when `AUTH_REQUIRED=true`)
- `POST /api/seed/nov-2026` — Re-seed November 2026 daily records (protected when `AUTH_REQUIRED=true`)
- `POST /api/seed/apr-nov-2026` — Re-seed April–November 2026 daily records (protected when `AUTH_REQUIRED=true`)
