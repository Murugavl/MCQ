# PrepDesk — Interactive MCQ Practice Application

Full-stack MCQ practice and preparation studio built with **React + TypeScript + Vite + Tailwind CSS** (`frontend/`) and **FastAPI + MongoDB Atlas** (`backend/`).

## Project Structure

```text
MCQ/
├── frontend/                  # React + TypeScript + Vite + Tailwind CSS
│   ├── .env                   # Local frontend environment variables (gitignored)
│   ├── .env.example           # Example frontend env template
│   ├── public/rrb-data-analysis/ # Bundled charts and diagrams for data questions
│   ├── public/rrb-logical-capability/ # Shared diagrams for logical-reasoning questions
│   └── src/
│       ├── services/api.ts    # Typed API client for FastAPI backend
│       └── ...                # Pages, components, context, utils, seed data
├── backend/                   # FastAPI + PyMongo (MongoDB Atlas)
│   ├── .env                   # Local secrets & MongoDB URI (gitignored)
│   ├── .env.example           # Example backend env template
│   ├── requirements.txt       # Python dependencies
│   ├── seed.py                # One-time idempotent MongoDB Atlas seeder
│   ├── data/
│   │   └── questions_seed.json # 3,938 Current Affairs, Basic Science, Data Analysis, Logical Capability, and Mental Reasoning questions
│   └── app/
│       ├── main.py            # FastAPI entrypoint, CORS, /api/health
│       ├── config.py          # Loads backend/.env via pydantic-settings
│       ├── database.py        # MongoDB Atlas client + indexes
│       ├── auth.py            # bcrypt password hashing + JWT bearer auth
│       ├── schemas.py         # Pydantic request/response models
│       └── routes/            # auth, questions, history, progress, settings
└── .gitignore                 # Ignores .env, venv/, node_modules/, dist/
```

Questions can include shared table or passage context and a chart or diagram image. These fields are displayed in quizzes, Study Q&A, and answer review, and are preserved by JSON/CSV imports and the API.

## 1. Configure MongoDB Atlas & Environment Files

Open `backend/.env` and replace the placeholder `MONGODB_URI` with your MongoDB Atlas connection string:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/?retryWrites=true&w=majority
MONGODB_DB_NAME=prepdesk_mcq
ADMIN_USERNAME=admin
ADMIN_PASSWORD=<your-strong-admin-password>
JWT_SECRET_KEY=<generate-a-long-random-hex-secret>
JWT_ALGORITHM=HS256
JWT_EXPIRE_HOURS=24
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

In MongoDB Atlas:
1. Create a free M0 cluster and a database user.
2. Under **Network Access**, allow your IP (or `0.0.0.0/0` when deploying to Render/Railway).
3. Copy the Python **Drivers** connection string into `MONGODB_URI` in `backend/.env`.

`frontend/.env` is already set to:
```env
VITE_API_URL=http://127.0.0.1:8000/api
```

## 2. Start the FastAPI Backend (`backend/`)

```bash
cd backend

# Create and activate virtual environment (Windows PowerShell)
python -m venv venv
.\venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt

# One-time seed: uploads all 3,938 questions + bcrypt-hashed admin account
python seed.py

# Run FastAPI server
uvicorn app.main:app --reload --port 8000
```

When the bundled question bank changes, rerun `python seed.py` from `backend/`; it inserts missing questions without changing existing question content, skips matching IDs or complete question content, and migrates the former `RRB Station Master` category label to `Data Analysis and Interpretation`. Chart and diagram crops for the second data-analysis set are stored in `frontend/public/rrb-data-analysis-2026-part2/`.

- Health check: `http://127.0.0.1:8000/api/health`
- Interactive API docs (Swagger): `http://127.0.0.1:8000/docs`

## 3. Start the React Frontend (`frontend/`)

In a second terminal:

```bash
cd frontend
npm install   # already installed
npm run dev
```

Open `http://localhost:5173/`.

- When `backend/.env` has a valid MongoDB Atlas URI and FastAPI is running, the sidebar footer shows **MongoDB Atlas connected**, and all questions, quiz history, settings, non-repeating `seenQuestionIds` pool, and JWT admin auth run through MongoDB Atlas.
- Until MongoDB Atlas is configured, the app stays usable in **Local storage fallback** mode so your practice data still persists locally in the browser.

## Daily Quiz & Streak

The Daily Quiz adds 10 random questions from all topics each local calendar day. Its quiz grows cumulatively, so the complete accumulated set must be submitted to extend the streak. Users start with two streak freezes; a missed day automatically spends one when available. Completing a separate 10-question random challenge restores one spent freeze, up to the two-freeze limit. Daily quiz and streak progress is stored in the browser because the app has no user account identity for safely syncing personal streaks.

## Admin Credentials

- Admin login credentials are read from `ADMIN_USERNAME` and `ADMIN_PASSWORD` in `backend/.env`.
- After updating `ADMIN_PASSWORD` in `backend/.env`, run `python seed.py` to update the bcrypt-hashed admin account in MongoDB Atlas.

## Key API Endpoints

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Backend + MongoDB Atlas status |
| `POST` | `/api/auth/login` | Public | Returns signed JWT access token |
| `GET` | `/api/auth/me` | Admin | Verifies active admin JWT |
| `GET` | `/api/questions` | Public | Lists all questions (optional `?category=`) |
| `POST` | `/api/questions` | Admin | Creates a new question |
| `POST` | `/api/questions/bulk` | Admin | Bulk imports questions (with dedupe) |
| `PUT` | `/api/questions/{id}` | Admin | Updates an existing question |
| `DELETE` | `/api/questions/{id}` | Admin | Deletes a question |
| `POST` | `/api/questions/bulk-delete` | Admin | Deletes multiple questions |
| `POST` | `/api/questions/reset` | Admin | Resets DB bank to all 3,938 seed questions |
| `GET/POST/DELETE` | `/api/history` | Public | Reads, saves, or clears quiz history |
| `GET/PUT/DELETE` | `/api/progress` | Public | Reads, updates, or resets `seenQuestionIds` |
| `GET/PUT` | `/api/settings` | Public | Reads or updates default quiz settings |
| `POST` | `/api/backup/restore` | Admin | Restores full JSON backup into MongoDB |
| `POST` | `/api/reset-all` | Admin | Resets questions, history, progress, settings |
