# EventPilot

**Three Agents. One Perfectly Planned Event.**

EventPilot is an AI-powered event planning dashboard that orchestrates three specialized Gemini AI agents to turn a simple event brief into a validated schedule, exact INR budget split, and prioritized action checklist.

## Problem Statement
Planning events involves juggling budgets, schedules, guest capacities, and vendor checklists. Single-prompt AI tools often hallucinate totals, miss critical tasks, or produce conflicting timelines.

## Solution
EventPilot uses a **sequential three-agent architecture** with programmatic validation and an automated correction loop (up to 3 attempts) so no plan is approved unless the budget matches the exact INR target and all schedule/checklist checks pass.

## Three AI Agent Architecture
1. **MASTER MIND (Strategist):** Analyzes event type, date, budget, and guest count, then breaks requirements into strategic tasks.
2. **WORKHORSE (Executor):** Generates an event-specific schedule, an 8-category INR budget split, and a prioritized checklist with staggered due dates.
3. **DEVIL'S ADVOCATE (Reviewer):** Audits budget accuracy, guest capacity, schedule conflicts, missing tasks, and contingency. Rejects invalid plans and sends specific corrections back to Workhorse (max 3 attempts).

## Technologies Used
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide React
- **Backend:** Node.js, Express, `@google/genai` (Gemini API), `dotenv`, `cors`

## Features
- Event brief form with client & server validation (no past dates, positive budget & guests)
- Live 3-agent status cards and sequential activity timeline
- Event-specific schedules and interactive checklist
- Recharts budget donut chart with exact INR allocation
- Programmatic JSON & budget validation + 3-attempt correction loop
- One-click JSON export
- Clearly labelled **DEMO MODE** fallback when no API key is configured

## Installation & Setup

1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
3. **Gemini API Configuration:**
   Open `.env` and set your key:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   PORT=3001
   ```
   *(Never commit `.env` or expose your key in frontend code.)*

## DEMO MODE
If `GEMINI_API_KEY` is omitted or empty in `.env`, EventPilot automatically runs in **DEMO MODE** (`isDemo: true`) and displays a `DEMO MODE (No API Key)` badge in the UI. Demo mode never claims to be live AI output.

## Run Locally
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3001`

## Screenshots
*(Add screenshots after running locally:)*
- `docs/dashboard.png` — Main EventPilot dashboard with 3 agent cards
- `docs/budget-schedule.png` — Budget donut chart & event schedule
- `docs/checklist-timeline.png` — Interactive checklist & agent activity timeline
