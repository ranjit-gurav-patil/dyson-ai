# MindBloom AI 🌿

**Tagline:** *A healthier mind. A better you.*

MindBloom AI is a complete, zero-paid-software-cost, SEO-ready AI-powered Mental Wellness & Personal Growth web application built with **React + Vite + Tailwind CSS**, **Python + FastAPI**, **MongoDB Atlas + PyMongo**, and **open-source/local AI**.

> **Important:** MindBloom AI is a supportive wellness companion and never replaces licensed mental-health treatment, diagnosis, or emergency services. Built-in multilingual safety detection immediately surfaces crisis helplines (Tele-MANAS `14416`, KIRAN `1800-599-0019`, iCall `9152987821`, Emergency `112`, US/Canada `988`, `findahelpline.com`).

---

## ✨ Features Implemented

1. **Authentication & Security** — Registration, login, logout (with server-side token revocation), forgot/reset password, bcrypt password hashing, JWT authentication, protected routes, input validation, rate limiting, security headers, and one-click account/data deletion.
2. **Onboarding & Wellness Profile** — Multi-step onboarding questionnaire (goals, challenges, stress, sleep, daily time, support style, language, explicit consent).
3. **AI Emotional Companion** — Conversation history, streaming-ready chat UX, **user-approved memory** (add/approve/revoke/delete), multilingual replies (English, Hindi, Marathi), and automatic priority fallback:
   - **Local Ollama** (`OLLAMA_BASE_URL` / `OLLAMA_MODEL`)
   - **Free Hugging Face Inference API** (optional `HF_API_TOKEN`)
   - **Built-in MindBloom Empathetic Local Engine** (zero external cost, always available)
4. **Safety Detection** — Runs *before* any AI provider call across English, Hindi (Devanagari & transliterated), and Marathi.
5. **Mood Tracking & Emotional Journal** — Daily check-ins, emotion tags, sleep/activity/screen-time logging, gratitude notes.
6. **Personalized 7 & 30-Day Wellness Programs** — Guided journeys with progress tracking and daily reflections.
7. **Habits & Daily Motivation** — Custom habits with streak counters and localized daily reflections.
8. **Games & Calming Activities** — Interactive Box & 4-7-8 Breathing Pacer, Botanical Memory Match puzzle, Focus Sequence game, and Gratitude Jar.
9. **Wellness Dashboard & Insights** — Interactive Recharts graphs for mood, stress, sleep, activity, and screen-time (strictly grounded in real user logs — never fabricated).
10. **Device Integration-Ready Architecture** — Consent-gated REST sync API (`/api/devices/connect`, `/api/devices/sync`) designed for Android Health Connect and Apple HealthKit native bridges, plus manual entry today.
11. **Mentor Directory** — Browse mentors, register your own peer mentor profile, send/manage mentoring requests.
12. **Notifications & Daily Reminders** — Notification center and custom daily reminder scheduler.
13. **SEO & Legal Pages** — Unique titles/descriptions, canonical URLs, Open Graph, Twitter cards, JSON-LD Schema.org, `robots.txt`, `sitemap.xml`, `manifest.webmanifest`, public pages indexable, private app/auth pages `noindex, nofollow`, plus Privacy, Terms, Disclaimer, and Contact pages.

---

## 🚀 Local Development Setup

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt
copy .env.example .env  # or cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

- API docs: `http://127.0.0.1:8000/api/docs`
- Health check: `http://127.0.0.1:8000/api/health`
- **Database:** Leave `MONGODB_URI` empty during local dev to use the built-in persistent JSON store (`backend/data/local_store.json`). Set your free **MongoDB Atlas M0** connection string in `backend/.env` to switch directly to Atlas.

### 2. Frontend (React + Vite + Tailwind CSS)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests straight to `http://127.0.0.1:8000`.

### 3. Optional Local AI with Ollama (Free)

```bash
ollama pull llama3.2:3b
ollama serve
```

MindBloom AI automatically detects Ollama at `http://localhost:11434` and uses it for conversations! If Ollama isn't running, it seamlessly uses the built-in empathetic local engine.

### 4. Run Automated Backend Tests

```bash
cd backend
pytest -v
```

---

## ☁️ Zero-Cost Deployment on Render

This repository includes a ready-to-use [`render.yaml`](./render.yaml) Blueprint:

1. Create a free **MongoDB Atlas M0** cluster and copy the connection string (`mongodb+srv://...`).
2. Push this repo to GitHub (`.env` is gitignored — never commit secrets).
3. In **Render Dashboard → Blueprints → New Blueprint Instance**, connect this GitHub repo.
4. Set the required environment variables:
   - `mindbloom-ai-api`: `MONGODB_URI`, `ALLOWED_ORIGINS`, `FRONTEND_URL`
   - `mindbloom-ai` (static site): `VITE_API_URL`, `VITE_SITE_URL`
5. Deploy! Both services run on Render's free tier.

---

## 🔒 Security Checklist

- Passwords hashed with `bcrypt` (12 rounds).
- Signed JWTs with token revocation list on logout.
- Strict Pydantic validation & rate limiting middleware.
- Explicit user consent toggles for wellness data and AI memory.
- One-click account & data deletion.
- Zero paid API keys or secrets committed to Git.
