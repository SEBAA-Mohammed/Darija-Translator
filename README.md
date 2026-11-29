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
# From the repository root
cd backend
./mvnw clean verify   # runs unit and integration tests
```
All tests should pass.

## Running locally
```bash
# Set required env vars (example)
export GEMINI_API_KEY=your_key_here
export APP_DB_PATH=./data/app.db   # optional, defaults to ./data/app.db
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```
The service starts on `http://localhost:8080`.

## Docker
```bash
cd backend
docker compose build
docker compose up -d   # starts the container, exposing port 8080
```
Data is persisted in a Docker volume `data-volume` at `/app/data/app.db`.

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
```

## Configuration
Environment variables or `application.yml` can override defaults:
- `APP_DB_PATH` – path to SQLite DB file
- `APP_SECURITY_REGISTRATION_ENABLED` – enable/disable registration
- `APP_RATE_LIMIT_PER_MINUTE` – requests per minute per user/IP
- `APP_LLM_PROVIDER` – `gemini` (default) or `ollama`
- `APP_LLM_GEMINI_MODEL` – Gemini model name (default `gemini-2.5-flash`)

## Known Limitations
- SQLite allows a single writer; suitable for development and modest load.
- Rate limiter is in‑memory; resets on restart.
- LLM calls are real when a valid API key is provided; tests use a stub client.

## License
MIT – see `LICENSE` file.
