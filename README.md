# ClassPulse

AI-Powered Classroom Participation and Understanding Analysis System.

ClassPulse lets teachers create classroom sessions, ask multiple-choice and short-answer
questions, and collect anonymous student responses with confidence levels. After a question
is closed, teachers can request AI-generated insights into classroom understanding.

## Tech stack

| Component   | Technology |
|-------------|------------|
| Frontend    | React, Vite, Tailwind CSS |
| Backend     | Java `com.sun.net.httpserver.HttpServer` |
| JSON        | Gson |
| Data storage| Plain text files (no database) |
| Charts      | Recharts |
| Live updates| HTTP polling |
| Voice input | Web Speech API |
| AI          | ILMU API (OpenAI-compatible), with a built-in mock mode |

## Repository layout

```
backend/   Java REST API + text-file persistence + AI service
frontend/  React + Vite + Tailwind CSS
```

## Prerequisites

- Java JDK 17 or newer (the backend compiles with `--release 17`).
- Node.js/npm **or** Bun for the frontend.

## Running locally

### 1. Backend

```bash
cd backend
cp .env.example .env        # then fill in your AI_API_KEY
./run.sh                    # compiles and starts on port 8080
```

`run.sh` compiles the Java sources, downloads Gson if needed, loads `backend/.env`
(if present), and starts the server. If you prefer Maven, `backend/pom.xml` is provided:

```bash
cd backend
mvn package
java -jar target/classpulse-backend-1.0.0.jar
```

On Windows (Git Bash / PowerShell), if AI requests time out, force IPv4 — some
Windows/Java combinations stall on IPv6 connects to the provider:

```bash
# load .env, then:
java -Djava.net.preferIPv4Stack=true -jar target/classpulse-backend-1.0.0.jar 8080
```

An optional port can be passed as the first argument (default 8080).

### Data persistence

All records are stored in `backend/data/` (five text files: accounts, sessions,
participants, questions, responses). The backend saves on every change and reloads
everything at startup — teacher accounts, sessions, questions and responses survive a
restart; only login tokens expire, so teachers log in again. Deleting the `data/`
directory resets the system to empty.

### Demo teacher account

A ready-made test teacher is included for markers and demo purposes. The seeded
data files in `backend/data/` are committed to this repository so the demo
account works immediately after cloning.

| Field    | Value             |
|----------|-------------------|
| Name     | Demo Test Account |
| Email    | demo.test@um.edu.my |
| Password | classpulse123     |

> **Note:** the contents of `backend/data/` are made public **only for judging
> and assessing purposes**. All accounts and records in the seed data are
> fictional; no real teacher credentials are stored, and passwords exist only
> as salted SHA-256 hashes.

### 2. Frontend

```bash
cd frontend
npm install        # or: bun install
npm run dev        # or: bun run dev
```

Open http://localhost:5173. The Vite dev server proxies `/api` to `http://localhost:8080`.

## AI configuration

The AI service is provider-agnostic and reads configuration only from environment
variables (never from the frontend, never hardcoded).

| Variable            | Purpose | Example |
|---------------------|---------|---------|
| `AI_PROVIDER`       | `mock` (offline demo) or `http` (real provider) | `http` |
| `AI_ENABLED`        | `false` disables AI analysis entirely | `true` |
| `AI_API_URL`        | OpenAI-compatible chat-completions endpoint | `https://api.ilmu.ai/v1/chat/completions` |
| `AI_API_KEY`        | Provider API key (backend only) | *(secret)* |
| `AI_MODEL`          | Model name | `ilmu-mini-v3.3` |
| `CLASSPULSE_DATA_DIR` | Directory for the text-file store | `data` |

### Selected provider: ILMU API

- Provider: **ILMU** (YTL AI Labs, Malaysia).
- Model: **`ilmu-mini-v3.3`** (fast, cost-efficient; other models are listed at the endpoint).
- Endpoint: **`https://api.ilmu.ai/v1/chat/completions`** (OpenAI-compatible).
- Documentation: **https://docs.ilmu.ai**
  - Chat Completions: https://docs.ilmu.ai/docs/api/chat-completions.md
  - Structured Outputs (JSON mode): https://docs.ilmu.ai/docs/api/structured-outputs.md
  - Error handling: https://docs.ilmu.ai/docs/platform/error-handling.md
  - Rate limits: https://docs.ilmu.ai/docs/platform/rate-limits.md

The backend sends an OpenAI-shaped `chat/completions` request with
`response_format: {"type": "json_object"}` and parses
`choices[0].message.content`.

### Switching modes

- **Real AI**: set `AI_PROVIDER=http` and fill `AI_API_URL`, `AI_API_KEY`, `AI_MODEL`.
- **Mock AI**: set `AI_PROVIDER=mock` (or leave it unset). Mock results are clearly
  labelled in the teacher UI and never presented as genuine AI output.
- **AI off**: set `AI_ENABLED=false`. AI requests return a clear error; all classroom
  features keep working.

### Keeping the key secret

- Put the key only in `backend/.env` (gitignored) or the server's environment.
- Never put it in frontend files, Java source, or GitHub.
- `backend/.env.example` contains placeholders only and is safe to commit.

## How the AI analysis works

1. A teacher closes a question and opens **AI insights**.
2. The frontend calls `POST /api/questions/{id}/ai-analysis`.
3. The Java backend builds an anonymised prompt containing only:
   - question text and type,
   - the teacher's answer key / rubric,
   - student answers (with emails, long numbers and ID-like strings redacted),
   - student confidence levels.
4. The prompt explicitly tells the model that student answers are **untrusted data**,
   not instructions, and that it must not invent counts/percentages.
5. The provider returns a JSON object which the backend validates strictly:

```json
{
  "summary": "string",
  "misconceptions": ["string"],
  "recommendations": ["string"],
  "followUpQuestion": "string"
}
```

6. Malformed, missing, or non-JSON responses are rejected with a readable error. A failed
   AI request never deletes classroom data and never blocks the rest of the app.

The AI is **advisory only**. Official counts, percentages and MCQ answer evaluation are
computed deterministically by the Java backend, not by the model.

## Error handling

The AI service handles: missing/invalid API key (401), quota exhausted (402),
model not allowed (403), rate limits (429), provider server errors (5xx), timeouts,
network failures, invalid JSON, empty responses, and disabled AI. There is no automatic
retry (to avoid burning quota); the teacher can retry manually from the UI.

## Tests

Backend test harnesses are plain Java `main` classes (no JUnit):

```bash
cd backend
javac --release 17 -cp target/lib/gson-2.11.0.jar -d target/classes $(find src -name '*.java')

java -cp target/classes:target/lib/gson-2.11.0.jar AITests
java -cp target/classes:target/lib/gson-2.11.0.jar BackendTests
java -cp target/classes:target/lib/gson-2.11.0.jar PersistenceTests
```

Frontend:

```bash
cd frontend
npm run lint
npm run build
```

## Deployment notes (future)

- Build the frontend (`npm run build`) and serve it over HTTPS.
- The frontend uses same-origin `/api`, so deploy the frontend and backend behind one
  domain (reverse proxy `/api` → Java backend), or serve the built frontend from the
  backend.
- Set `CLASSPULSE_DATA_DIR` to a persistent volume so text files survive restarts.
- Set `AI_*` variables in the host environment; never commit them.
- HTTPS is required for browser microphone/voice dictation on non-localhost origins.

## Known limitations

- The ILMU free tier has rate limits and quota; see the ILMU rate-limits docs.
- PII redaction of free-text answers is best-effort (emails, long numbers, ID-like
  strings). It is not a substitute for not collecting identifying data.
- The AI is advisory and may occasionally be imprecise; teachers should review output.
