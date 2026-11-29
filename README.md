# Darija Translator Backend

## Project Overview
A Spring Boot 3.x backend service that translates text into Moroccan Arabic (Darija) using a large language model (Google Gemini by default, optional Ollama). It provides a REST API with HTTP Basic authentication, user registration, rate limiting, request‑ID logging, and OpenAPI documentation.

## Prerequisites
- Java 21 (JDK 21)
- Maven (wrapper included)
- Docker (optional, for containerised deployment)
- SQLite (embedded, no external DB required)
- `GEMINI_API_KEY` environment variable if using the Gemini provider

## Building & Testing
```bash
# From backend/ (macOS/Linux)
./mvnw clean verify
```

On Windows PowerShell, run `.\mvnw.cmd clean verify` from `backend\`.

## Running locally
```bash
# macOS/Linux, from backend/
SPRING_PROFILES_ACTIVE=dev GEMINI_API_KEY=your_key_here ./mvnw spring-boot:run
```

On Windows PowerShell, set `$env:SPRING_PROFILES_ACTIVE = "dev"` and
`$env:GEMINI_API_KEY = "your_key_here"`, then run `.\mvnw.cmd spring-boot:run`.
The service starts on `http://localhost:8080`. A Gemini API key is required for
real translations; without one, the app still starts but translation requests
return a JSON `502` error. The `dev` profile seeds `student` / `changeme` only
when no `APP_USER` and `APP_PASSWORD` values are provided; use different local
credentials when possible.

## Docker
```bash
cd backend
docker compose up --build
```
Data is persisted in the named volume `data-volume` at `/app/data/app.db`. The
container runs as a non-root user. Compose uses the `dev` profile and local-only
fallback credentials `student` / `changeme`; set `APP_USER`, `APP_PASSWORD`,
and `GEMINI_API_KEY` in the shell or a `backend/.env` file before exposing it
outside your machine.

To use Ollama instead, start its optional service and select the provider:

```bash
APP_LLM_PROVIDER=ollama docker compose --profile ollama up --build -d
docker compose --profile ollama exec ollama ollama pull qwen2.5:3b
```

In Windows PowerShell, use `$env:APP_LLM_PROVIDER = "ollama"` before running
the first command.

## API Endpoints
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/translate` | Basic (USER) | Translate text to Darija |
| `GET`  | `/api/me` | Basic (any) | Return current user info |
| `POST` | `/api/auth/register` | Public | Register a new user |
| `GET`  | `/api/health` | Public | Health check |

### Request/Response examples
```bash
# Register
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"alice","password":"Secret123"}'

# Translate (basic auth)
curl -u alice:Secret123 -X POST http://localhost:8080/api/translate \
  -H "Content-Type: application/json" \
  -d '{"text":"Good morning","sourceLanguage":"en","script":"arabic"}'

# Check credentials
curl -u alice:Secret123 http://localhost:8080/api/me

# Public health check
curl http://localhost:8080/api/health
```

## Configuration
Environment variables or `application.yml` can override defaults:
- `APP_DB_PATH` – path to SQLite DB file
- `APP_SECURITY_REGISTRATION_ENABLED` – enable/disable registration
- `APP_RATE_LIMIT_PER_MINUTE` – requests per minute per user/IP
- `APP_LLM_PROVIDER` – `gemini` (default) or `ollama`
- `APP_LLM_GEMINI_MODEL` – Gemini model name (default `gemini-2.5-flash`)
- `GEMINI_API_KEY` – API key needed for real Gemini translations
- `APP_USER` / `APP_PASSWORD` – optional initial admin credentials
- `APP_CORS_ALLOWED_ORIGINS` – allowed browser origins
- `APP_LIMITS_MAX_TEXT_LENGTH` – maximum translation input length

## Security
The API uses stateless HTTP Basic authentication. Registration is public, but
new accounts receive only the `USER` role; the optional seeded account has
`ADMIN` and `USER`. Passwords are stored as BCrypt hashes in SQLite. CORS is
restricted to configured origins, and Swagger/OpenAPI is public only in the
`dev` profile. The assignment's Jakarta Authentication topic is implemented
with Spring Security, as approved by the professor.

Errors use a JSON object with `timestamp`, `status`, `error`, `message`, and
`path`. Common statuses are `400` (invalid request), `401` (missing or invalid
credentials), `403` (registration disabled), `409` (username already taken),
`413` (text too long), `429` (rate limit), and `502` (LLM unavailable or
invalid response). Request IDs are returned in `X-Request-Id` and included in
application log context.

## Known Limitations
- SQLite allows a single writer; suitable for development and modest load.
- Rate limiter is in‑memory; resets on restart.
- LLM calls are real when a valid API key is provided; tests use a stub client.
