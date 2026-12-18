# Brahmachari Morning Report & Daily Attendance System

Dynamic attendance tracking and morning report dashboard built with **NestJS**, **MongoDB (Mongoose)**, and **React + Chart.js**.

## Attendance Scoring Rules
Daily attendance is marked per devotee across 4 morning programs (`Mangala Arti`, `Japa`, `Guru Puja`, `SB Class`):
- **`P` (Present)** → **100%**
- **`L` (Late)** → **50%**
- **`A` (Absent)** → **0%**
- **Unmarked (`null`)** → Excluded from averages (not counted as zero)

Daily entries automatically roll up into calendar weeks (`Mon–Sun` per month) and monthly averages on the Dashboard. Historical attendance (April–November 2026) is stored in MongoDB, and new months can be marked directly on the website or imported in bulk via **Bulk Excel Upload**.

- **Public access**: The Morning Report **Dashboard** tab is open without signing in.
- **Protected access**: **Mark Daily Attendance**, **Person-wise Monthly**, **Bulk Excel Upload**, **Daily Log**, and **Devotees** management require Admin sign-in when `AUTH_REQUIRED=true`.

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
- `GET /api/attendance/monthly-devotee?devoteeId=...&month=YYYY-MM` — Full-month sheet for a single devotee (protected when `AUTH_REQUIRED=true`)
- `PUT /api/attendance/monthly-devotee` — Bulk save a whole month's attendance for one devotee (protected when `AUTH_REQUIRED=true`)
- `POST /api/attendance/import-excel` — Preview (`dryRun=true`) or bulk import a monthly Excel sheet (protected when `AUTH_REQUIRED=true`)
- `GET /api/attendance/daily/dates?month=YYYY-MM` — List dates with saved attendance
- `GET /api/attendance/daily/range?from=...&to=...&devoteeId=...` — Query daily attendance log
- `GET/POST/PATCH/DELETE /api/devotees` — Manage devotee roster
