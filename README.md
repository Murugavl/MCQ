# PrepDesk — Interactive MCQ Practice Studio

A modern, responsive full-stack MCQ preparation platform built for competitive exams (such as RRB Station Master), aptitude practice, technical interviews, and self-paced study.

**Frontend:** React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · Lucide React  
**Backend:** FastAPI · PyMongo · MongoDB Atlas · bcrypt · PyJWT

---

## ✨ Key Features

- **Distraction-Free Quiz Experience** — One question per screen with progress tracking, keyboard/click navigation, mark-for-review status, optional countdown timer, and instant **green/red answer validation** with explanations.
- **Always Shuffled, Non-Repeating Cycles** — Every quiz launch shuffles both question order and A–D options. A tracked `seenQuestionIds` cycle ensures previously asked questions don't repeat until the full pool is visited (with coverage bars and one-click cycle reset).
- **Rich Context & Visuals** — Supports shared prose passages, markdown data tables, and embedded chart/diagram PNGs across quizzes, Study Q&A, and results review (preserved across JSON/CSV import and the API).
- **Study Q&A Mode** — Browse all questions by category/subcategory with instant search, pagination, `Q&A Only` vs `With Options` layout, and `Show/Hide Answers` toggles — no timer or pressure.
- **Daily Quiz & Streak Tracking** — Adds 10 random questions across all topics each local calendar day (cumulative until submitted), includes 2 auto-applied streak freezes, and offers a separate 10-question recovery challenge to restore spent freezes. Stored locally in the browser.
- **Results & Review Dashboard** — Score, accuracy, time taken, full answer review with explanations, retry incorrect questions, and persistent quiz history.
- **Protected Admin Panel** — JWT-authenticated admin workspace (`bcrypt`-hashed password in MongoDB Atlas) for creating, editing, deleting, bulk-deleting, and importing/exporting questions via **JSON** or **CSV** (with sample templates and duplicate detection).
- **Clean URLs & Offline Resilience** — History API routing without `#` (SPA rewrites configured via `frontend/vercel.json`) and automatic local-storage fallback if the backend is temporarily unreachable.

---

## 📚 Question Bank Overview

The repository bundles **`5,546` seed questions** in `backend/data/questions_seed.json` and `frontend/src/data/` (plus chart/diagram assets in `frontend/public/`). Your live MongoDB Atlas bank can hold additional admin-uploaded questions (e.g., **`8,585` total** currently with extra Basic Science & Mathematics sets).

| Category | Bundled Seed | Notes |
| --- | :---: | --- |
| **Data Analysis and Interpretation** | `1,968` | 13 subcategories (`01. Multi-source Data Analysis` – `13. Drawing Inferences from Data`), markdown tables & 3 sets of chart/diagram PNGs |
| **Current Affairs** | `1,139` | RRB 2026 month-wise current affairs & verified PIB/year-end sets |
| **Basic Science and Mathematics** | `1,079` | Quantitative aptitude & basic science *(live Atlas may include additional admin-imported questions)* |
| **Logical Capability** | `800` | 10 subcategories (`01. Binary Logic` – `10. Passage Topics`) with shared Venn, clock, calendar & family-tree diagrams |
| **Mental Reasoning** | `560` | 7 subcategories (`01. Analogy` – `07. Arrangements`) including clue-based Ranking & Arrangement sets |
| **Total Bundled Seed** | **`5,546`** | Idempotent seeding via `backend/seed.py` |

> **Schema note:** All questions use 4 options (`A`, `B`, `C`, `D`) and 1 `correctAnswer`. Optional fields: `explanation`, `context`, `contextImageUrl`, `contextImageAlt`, `category`, `subcategory`, `subtopic`.

---

## 🗂️ Project Structure

```text
MCQ/
├── frontend/                              # React + TypeScript + Vite + Tailwind CSS v4
│   ├── .env                               # Local API base URL (gitignored)
│   ├── .env.example                       # Frontend env template
│   ├── vercel.json                        # SPA rewrite rule for clean History API routes
│   ├── public/
│   │   ├── favicon.svg                    # PrepDesk logo favicon
│   │   ├── rrb-data-analysis/             # Chart & diagram PNGs (Data Analysis Part 1)
│   │   ├── rrb-data-analysis-2026-part2/  # Chart & diagram PNGs (Data Analysis Part 2)
│   │   ├── rrb-data-analysis-2026-part4/  # 56 chart & diagram PNGs (Data Analysis Part 4)
│   │   └── rrb-logical-capability/        # Clock, calendar, Venn & family-tree PNGs
│   └── src/
│       ├── components/                    # Layout (fixed sidebar), modals (portaled), ErrorBoundary
│       ├── context/AppContext.tsx         # Global state, routing, quiz lifecycle & API sync
│       ├── data/                          # Bundled TypeScript question banks & templates
│       ├── pages/                         # Home, Dashboard, DailyQuiz, StudyQA, StartQuiz, QuizScreen, Results, AdminPanel, Settings
│       ├── services/api.ts                # Typed REST client (auto-appends /api if omitted)
│       ├── types/                         # Shared TypeScript interfaces
│       └── utils/                         # Shuffling, CSV/JSON parsing, storage & sorting helpers
├── backend/                               # FastAPI + PyMongo (MongoDB Atlas)
│   ├── .env                               # Local secrets & MongoDB URI (gitignored)
│   ├── .env.example                       # Backend env template
│   ├── requirements.txt                   # Pinned Python dependencies
│   ├── seed.py                            # Idempotent MongoDB Atlas seeder & admin bootstrap
│   ├── data/
│   │   └── questions_seed.json            # 5,546 bundled seed questions
│   └── app/
│       ├── main.py                        # FastAPI entrypoint, CORS, / and /api/health
│       ├── config.py                      # pydantic-settings loader (strips trailing slashes from CORS)
│       ├── database.py                    # MongoDB Atlas client & indexes
│       ├── auth.py                        # bcrypt password hashing & JWT bearer auth
│       ├── schemas.py                     # Pydantic request/response models
│       └── routes/                        # auth, questions, history, progress, settings
├── .gitignore                             # Ignores .env*, venv/, node_modules/, dist/
└── README.md
```

---

## 🚀 Local Setup

### Prerequisites
- **Node.js** 18+ and `npm`
- **Python** 3.10+
- A **MongoDB Atlas** cluster (free M0 tier works)

### 1. Configure Environment Variables

Copy the example templates if `.env` files do not exist yet:

```powershell
# Windows PowerShell (from repo root)
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Edit `backend/.env`:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/?retryWrites=true&w=majority
MONGODB_DB_NAME=prepdesk_mcq
ADMIN_USERNAME=admin
ADMIN_PASSWORD=<choose-a-strong-password>
JWT_SECRET_KEY=<generate-a-long-random-hex-secret>
JWT_ALGORITHM=HS256
JWT_EXPIRE_HOURS=24
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Generate a strong `JWT_SECRET_KEY`:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

In **MongoDB Atlas**:
1. Create a database user with read/write access.
2. Under **Network Access**, allow your current IP (and `0.0.0.0/0` for cloud hosts like Render/Railway).
3. Copy the Python driver connection string into `MONGODB_URI`.

Edit `frontend/.env`:

```env
VITE_API_URL=http://127.0.0.1:8000/api
```

### 2. Start the FastAPI Backend

```powershell
cd backend

# Create & activate virtual environment (Windows PowerShell)
python -m venv venv
.\venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt

# Idempotent seed: inserts missing questions & creates/updates the bcrypt-hashed admin account
python seed.py

# Run development server
uvicorn app.main:app --reload --port 8000
```

> **Note on re-seeding:** `python seed.py` is safe to re-run whenever new bundled questions are added or `ADMIN_PASSWORD` is changed — it skips existing matching IDs/questions without overwriting custom edits.

Useful backend URLs:
- Root status: `http://127.0.0.1:8000/`
- Health check: `http://127.0.0.1:8000/api/health`
- Swagger UI: `http://127.0.0.1:8000/docs`

### 3. Start the React Frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173/`.

### Frontend Scripts

```bash
npm run dev       # Start Vite dev server
npm run build     # Type-check (tsc -b) and build production bundle to dist/
npm run lint      # Run oxlint static analysis
npm run preview   # Preview production dist/ locally
```

---

## 🧭 Application Routes

Clean History API routes (no `#` hash prefix; legacy `#/...` links auto-redirect):

| Route | Page | Purpose |
| --- | --- | --- |
| `/` | Home | Landing overview and quick entry points |
| `/dashboard` | Dashboard | Practice statistics, category breakdown, and seen-cycle progress |
| `/daily-quiz` | Daily Quiz | Cumulative daily 10-question challenge, streak & freezes |
| `/study` | Study Q&A | Distraction-free reading mode with search, filters, and answer toggle |
| `/start-quiz` | Start Quiz | Category/count/timer/explanation configuration |
| `/quiz` | Quiz Screen | One-question-per-screen interactive practice with review palette |
| `/results` | Results | Score breakdown, accuracy, explanations, and retry incorrect |
| `/admin` | Admin Panel | JWT-protected question bank management & JSON/CSV bulk import/export |
| `/settings` | Settings | Default preferences, cycle reset, and bank reset controls |

---

## 🔌 API Reference

| Method | Endpoint | Auth | Purpose |
| --- | --- | :---: | --- |
| `GET` | `/` | Public | API name & status metadata |
| `GET` | `/api/health` | Public | Backend + MongoDB connectivity check |
| `POST` | `/api/auth/login` | Public | Issues signed JWT bearer token |
| `GET` | `/api/auth/me` | Admin | Validates active admin session |
| `GET` | `/api/questions` | Public | Lists all questions (optional `?category=`) |
| `POST` | `/api/questions` | Admin | Creates a new question |
| `POST` | `/api/questions/bulk` | Admin | Bulk imports questions (dedupes duplicates) |
| `PUT` | `/api/questions/{id}` | Admin | Updates an existing question |
| `DELETE` | `/api/questions/{id}` | Admin | Deletes a single question |
| `POST` | `/api/questions/bulk-delete` | Admin | Deletes multiple questions by ID |
| `POST` | `/api/questions/reset` | Admin | Resets DB bank to the bundled `5,546` seed questions |
| `GET` / `POST` / `DELETE` | `/api/history` | Public | Reads, saves, or clears quiz attempts |
| `GET` / `PUT` / `DELETE` | `/api/progress` | Public | Reads, updates, or resets `seenQuestionIds` |
| `GET` / `PUT` | `/api/settings` | Public | Reads or updates default quiz preferences |
| `POST` | `/api/backup/restore` | Admin | Restores a full JSON backup into MongoDB |
| `POST` | `/api/reset-all` | Admin | Resets questions, history, progress, and settings |

---

## ☁️ Deployment Notes

### Backend (Render / Railway / Fly.io)
- Root directory: `backend`
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Set `MONGODB_URI`, `MONGODB_DB_NAME`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `JWT_SECRET_KEY`, and `CORS_ORIGINS` (your deployed frontend URL, e.g., `https://your-app.vercel.app`) as environment variables.

### Frontend (Vercel)
- Root directory: `frontend`
- Build command: `npm run build` · Output directory: `dist`
- Set `VITE_API_URL` to your deployed backend URL (e.g., `https://your-api.onrender.com/api`).
- `frontend/vercel.json` is already included to rewrite all routes to `index.html` for clean URLs.
- Always push `frontend/public/` alongside data updates so embedded chart and diagram PNGs are served properly.

---

## 🛠️ Troubleshooting

- **Admin login says temporarily unavailable:** Verify the backend is awake (free hosting tiers sleep after inactivity), `VITE_API_URL` points to the live backend URL, `CORS_ORIGINS` includes your exact frontend origin, and `ADMIN_PASSWORD` + `JWT_SECRET_KEY` are set on the backend host.
- **Health check shows `disconnected`:** Check `MONGODB_URI` credentials (URL-encode special characters in passwords) and confirm your host/IP is allowed under MongoDB Atlas **Network Access**.
- **Chart images fail to load:** Confirm the matching folder under `frontend/public/` (e.g., `rrb-data-analysis-2026-part4/`) is committed and deployed with the frontend.

---

## 🔒 Security

- Never commit `backend/.env` or `frontend/.env` — both are excluded by `.gitignore` (only `*.env.example` templates are tracked).
- Change the default admin password and generate a unique `JWT_SECRET_KEY` before public deployment.

---

**Designed and developed by MURUGAVEL V**
