# PrepDesk

**PrepDesk** is a clean, distraction-free multiple-choice practice app built to help you prepare for competitive exams, aptitude tests, interviews, and general assessments at your own pace.

---

## Why PrepDesk?

- **One question at a time** — Focus completely on the current question without clutter or distractions.
- **Instant feedback** — Submit your answer to immediately see whether you got it right (green) or wrong (red), along with the correct answer and explanation when available.
- **Fresh practice every session** — Both the order of questions and answer choices are shuffled each time you start a quiz. Previously answered questions stay out of new quizzes until you have worked through the full set.
- **Learn before testing** — Prefer reading instead of taking a timed test? Open **Study Q&A** to browse by topic, search, filter, and reveal or hide answers whenever you like.
- **Visual & table support** — Questions that rely on tables, passages, charts, or diagrams display everything clearly right alongside the prompt.
- **Works across devices** — Clean, responsive layout designed for desktop, tablet, and mobile screens.

---

## What You Can Do

### 🏠 Home
A quick starting point to jump straight into a practice quiz, daily challenge, or reading session.

### 📊 Dashboard
Keep track of your overall practice progress, completed attempts, accuracy, and how much of each topic you have already covered.

### 🔥 Daily Quiz & Streaks
Build a steady study habit with a fresh set of 10 random questions added every day. Missed a day? You start with two streak freezes that protect your streak automatically. Complete a quick 10-question recovery challenge to earn a spent freeze back. *(Daily quiz and streak progress is saved in your browser.)*

### 📖 Study Q&A
Review material calmly with no timer or score pressure:
- Filter by category and subcategory
- Search by keyword
- Switch between **Q&A Only** and **With Options**
- Show or hide answers anytime

### ▶️ Start Quiz & Quiz Screen
Customize each practice session before you begin:
- Pick a topic or practice across everything
- Choose how many questions you want
- Turn the timer on or off and set your duration
- Decide whether to show explanations after answering

During a quiz, you can move back and forth between questions, jump directly to any question number, mark tricky ones for review, and pick up where you left off even if you refresh the page.

### 🏆 Results & Review
After submitting a quiz, see your score, accuracy percentage, correct/incorrect/unanswered counts, and time taken. You can also:
- Review every question with its correct answer and explanation
- Retry only the questions you missed
- Restart the quiz anytime

### ⚙️ Settings
Adjust your default quiz preferences, reset your seen-question cycle when you want to start fresh, or clear your saved quiz history.

### 🔐 Admin Panel
A protected workspace where site administrators can add new questions, edit or remove existing ones, and import or export question sets easily using spreadsheets or structured files.

---

## Simple Tips for Best Results

- Start in **Study Q&A** when learning a brand-new topic, then switch to **Start Quiz** to test yourself.
- Use **Mark for Review** on questions you're unsure about before finishing a quiz.
- Check **Results → Retry Incorrect** right after a session to lock in weak areas.
- Visit **Daily Quiz** each day to stay consistent without burning out.

---

## Project Structure

```text
MCQ/
├── frontend/                   # Web interface
│   ├── public/                 # Favicon, charts, and diagrams
│   └── src/
│       ├── components/         # Reusable layout and UI components
│       ├── context/            # App state, navigation, and quiz flow
│       ├── data/               # Built-in practice sets and templates
│       ├── pages/              # Home, Dashboard, Daily Quiz, Study Q&A, Start Quiz, Quiz Screen, Results, Admin Panel, Settings
│       ├── services/           # Communication with the backend
│       ├── types/              # Shared data types
│       └── utils/              # Shuffling, import/export, and helper functions
├── backend/                    # Server & database layer
│   ├── data/                   # Seed data files
│   ├── app/
│   │   ├── routes/             # Feature handlers
│   │   ├── main.py             # Server entry point
│   │   ├── config.py           # Configuration loader
│   │   ├── database.py         # Database connection
│   │   ├── auth.py             # Admin sign-in protection
│   │   └── schemas.py          # Data validation rules
│   ├── seed.py                 # Initial database loader
│   └── requirements.txt        # Backend dependencies
└── README.md
```

---

**Designed and developed by MURUGAVEL V**
