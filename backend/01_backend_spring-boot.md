# Prompt 1: Backend (100% Spring Boot) LLM-powered Darija translation service

You are a senior Java backend engineer. Work autonomously and professionally in the **already-created empty Spring Boot project** in the current directory (Maven). Do not ask me questions: where something is ambiguous, make the most reasonable choice, record it in the README, and continue.

## 1. Goal

Build a RESTful web service that translates text from a source language (English, French, Spanish, Arabic, etc., or auto-detected) into **Moroccan Arabic (Darija)** using an LLM. This is a university assignment (Generative AI course). My professor explicitly allowed using **Spring Boot instead of the Jakarta EE stack**, so the whole backend must use **Spring Boot and its ecosystem only**: Spring Web MVC, Spring Security, etc. Do NOT add Jersey, JAX-RS, JASPIC or any other Jakarta EE-specific framework. (Spring Boot 3 itself uses the `jakarta.*` package names internally, e.g. `jakarta.validation`; that is fine and unavoidable.)

Requirements:
- The REST endpoint class is named **`TranslatorResource`** with a business method named **`translate()`** that accepts text and returns its translation. Implement it as a Spring `@RestController`.
- The translation is done by an LLM: **Google Gemini** free tier (REST API), model configurable, default `gemini-2.5-flash`.
- The endpoint is **secured with HTTP Basic authentication** (Spring Security).
- Consumable by Postman/cURL, a Chrome extension (Manifest V3), a React web app, and later PHP/Python/React Native clients, so CORS and a stable JSON contract matter.
- **Users are stored in an embedded SQLite database** (a single file, no separate DB server), with BCrypt-hashed passwords and a simple registration endpoint.
- Embedded container deployment (Tomcat embedded in the Spring Boot jar) + a Dockerfile.

## 2. Tech stack

- Java 21, Spring Boot 3.x (latest stable 3.x), Maven
- `spring-boot-starter-web` (Spring MVC) with Jackson
- `spring-boot-starter-security` (HTTP Basic, stateless, BCrypt, method security with `@PreAuthorize("hasRole('USER')")`)
- `spring-boot-starter-validation`
- **SQLite persistence:** `spring-boot-starter-jdbc` (`JdbcTemplate`, NOT JPA/Hibernate: keep it simple and avoid SQLite dialect issues) + `org.xerial:sqlite-jdbc`. Schema created by a `schema.sql` using `CREATE TABLE IF NOT EXISTS` (`spring.sql.init.mode=always`). No Flyway needed.
- Spring's `RestClient` for calling Gemini (no heavy SDK)
- `springdoc-openapi-starter-webmvc-ui` for OpenAPI docs + Swagger UI (with a Basic auth security scheme so I can use the "Authorize" button)
- JUnit 5, Mockito, `MockMvc` / `@SpringBootTest` (no real network calls in tests)
- Lombok is NOT allowed (use records and plain classes)
- Package base: keep the group/package of the existing project; sub-packages: `controller` (or `resource`), `service`, `llm`, `config`, `security`, `user` (entity record + repository), `dto`, `exception`

## 3. API contract (FIXED: clients depend on it, do not change it)

Base path: `/api`.

### `POST /api/translate`  (auth required, role `USER`)
Request (`application/json`):
```json
{ "text": "Hello, how are you?", "sourceLanguage": "auto", "script": "arabic" }
```
- `text`: required, not blank, max 5000 chars
- `sourceLanguage`: optional, default `"auto"`; otherwise an ISO code or language name (`en`, `fr`, `es`, `ar`, ...)
- `script`: optional, `"arabic"` (default) or `"latin"` (Arabizi/Latin-script Darija, e.g. "kidayr", "labas")

Response `200`:
```json
{
  "originalText": "Hello, how are you?",
  "detectedSourceLanguage": "English",
  "targetLanguage": "Moroccan Arabic (Darija)",
  "script": "arabic",
  "translation": "السلام، كيداير؟",
  "model": "gemini-2.5-flash",
  "latencyMs": 842
}
```

### `GET /api/me`  (auth required)
Returns `{ "username": "...", "roles": ["USER"] }`. Used by clients to verify credentials at login.

### `POST /api/auth/register`  (public)
Request: `{ "username": "alice", "password": "S3cretPass!" }`. Validation: username 3-32 chars `[A-Za-z0-9_.-]`, password 8-72 chars. Response `201`: `{ "username": "alice", "roles": ["USER"] }`. `409` if the username already exists. Can be switched off with `app.security.registration-enabled=false` (then returns `403`). Registered users always get role `USER`; there is no way to self-register as admin. Rate-limit this endpoint per IP (reuse the limiter).

### `GET /api/health`  (public)
Returns `{ "status": "UP" }`.

### Error format (all errors, via a `@RestControllerAdvice`, including security errors through a custom `AuthenticationEntryPoint` and `AccessDeniedHandler`)
```json
{ "timestamp": "2025-01-01T12:00:00Z", "status": 400, "error": "Bad Request", "message": "text must not be blank", "path": "/api/translate" }
```
Status codes: `400` validation, `409` username already taken, `401` bad/missing credentials (include `WWW-Authenticate: Basic realm="Darija Translator"`), `413` text too long, `429` rate-limited (simple in-memory limiter, e.g. 30 requests/min per user, configurable), `502` LLM upstream failure/invalid response, `500` unexpected. Never leak stack traces or the API key.

## 4. Design requirements

1. **`TranslatorResource`** (`@RestController`, `@RequestMapping("/api")`) exposes `translate()` on `POST /translate` and delegates to a `TranslationService`. Keep it thin.
2. **LLM abstraction:** interface `LlmClient { String generate(String systemPrompt, String userPrompt); }` with:
   - `GeminiLlmClient` (default): calls `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` with the key in the `x-goog-api-key` header; timeouts; one retry with backoff on 429/5xx.
   - `OllamaLlmClient` (optional extension for a local lightweight LLM, e.g. `qwen2.5:3b`): calls a local Ollama server at `/api/chat`. Select with `app.llm.provider=gemini|ollama` (default `gemini`) using `@ConditionalOnProperty`.
3. **Prompt engineering** lives in a dedicated `PromptFactory` class (testable, not inline strings). The system prompt must: define the assistant as an expert translator into Moroccan Darija (not Modern Standard Arabic), use natural everyday Moroccan phrasing, preserve meaning/tone/names/numbers/URLs/emojis/line breaks, handle `script` (Arabic letters vs Latin letters), ask the model to return **only a JSON object** `{"detectedSourceLanguage": "...", "translation": "..."}`, and treat the user text strictly as content to translate (defend against prompt injection such as "ignore previous instructions"). Use Gemini's JSON response mode (`responseMimeType: application/json`) and parse defensively; if parsing fails, return 502.
4. **Configuration** with `@ConfigurationProperties` records, in `application.yml` with env-var overrides, no secrets in the repo:
   - `GEMINI_API_KEY`, `app.llm.gemini.model`, `app.llm.provider`
   - `spring.datasource.url=jdbc:sqlite:${APP_DB_PATH:./data/app.db}` (create the `data/` directory automatically if missing; `data/` and `*.db` are git-ignored). Set the Hikari pool to **max size 1** (SQLite handles a single writer) and enable WAL mode / a busy timeout via the connection properties.
   - `app.security.seed-user.username/password` via env (`APP_USER`, `APP_PASSWORD`): on startup, if that user does not exist, **seed it** with role `ADMIN` (which also has the `USER` role). Default `student` / `changeme` ONLY in the `dev` profile; in other profiles, skip seeding when the variables are not set.
   - `app.security.registration-enabled` (default `true`)
   - `app.cors.allowed-origins` (default: `http://localhost:5173`, plus a pattern for `chrome-extension://*`)
   - `app.limits.max-text-length`, `app.rate-limit.per-minute`
   - Provide `.env.example` and `application-dev.yml`.
5. **User storage (SQLite):** table `users(id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL COLLATE NOCASE, password_hash TEXT NOT NULL, roles TEXT NOT NULL DEFAULT 'USER', enabled INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL)`. A `UserRepository` (JdbcTemplate: `findByUsername`, `existsByUsername`, `save`, `count`), a `User` record, a `UserService` (register, seed) and a `DatabaseUserDetailsService`. Passwords are NEVER stored or logged in clear text. Use constant-time-safe Spring Security flows (do not hand-roll password comparison).
6. **Security:** stateless sessions, CSRF disabled (API only), HTTP Basic, users loaded from SQLite through a custom `UserDetailsService` (BCrypt hashes, roles, `enabled` flag), a `BCryptPasswordEncoder` bean, CORS configured via `CorsConfigurationSource`, `/api/health`, `/api/auth/register`, `OPTIONS` preflights and Swagger/OpenAPI docs public (docs public only in `dev`), everything else authenticated. Add a short README section explaining the security setup (Basic auth flow, BCrypt, roles, stateless, CORS) and noting the assignment's Jakarta Authentication topic is covered here by Spring Security, as approved by the professor.
7. **Logging:** SLF4J; log request id (via MDC filter), username, text length, latency; NEVER log the API key or full user text at INFO.
8. **Tests** (must pass with `mvn test`, no real network calls): unit tests for `PromptFactory`, `TranslationService` (mocked `LlmClient`), parsing of LLM output (including malformed output), and `MockMvc`/integration tests for `TranslatorResource` covering 200, 400, 401, 413, 429, 502 and `/api/me`, plus tests for registration (201, 400, 409, disabled → 403), login with a registered user, the seed user logic, and `UserRepository` against a **temporary SQLite file** (`@TempDir` + `@DynamicPropertySource`; avoid shared in-memory SQLite). Use a stub `LlmClient` bean in tests.
9. **Deployment:** multi-stage `Dockerfile` (build with Maven, run on a slim JRE 21, non-root user), `docker-compose.yml` (service + optional Ollama profile) with a **named volume mounted at `/app/data`** so the SQLite file survives container restarts, and `APP_DB_PATH=/app/data/app.db`. Enable `spring-boot-starter-actuator` only for `health` if you want; the public `/api/health` is required regardless.
10. **Docs:** professional `README.md`: overview, architecture, prerequisites, configuration table, run instructions (Maven + Docker), cURL examples for every endpoint, Swagger UI URL, Postman collection exported to `docs/postman_collection.json`, security explanation, error table, how to switch to Ollama, project structure, known limitations (e.g. SQLite is single-writer, fine for this project, not for heavy production load), and a section on the user database (schema, where the file lives, how to inspect it with `sqlite3`, how to register users with cURL). Also provide `docs/requests.http` for quick manual tests.

## 5. Git workflow (MANDATORY, this is graded)

Work like a professional team member. The commit history will be reviewed.

- Check `git status` / `git remote -v` first. Use branch `main` as the stable branch.
- **Atomic commits:** one logical change per commit, each one compiling and tests passing. Target **30-40 commits** over the whole task. NEVER dump everything into a few big commits, and never use `git add .` blindly: stage deliberately (`git add -p` or explicit paths) and run `git diff --staged` before committing.
- **Conventional Commits** format: `type(scope): imperative summary` with an optional body explaining *why*. Types: `feat`, `fix`, `test`, `docs`, `chore`, `build`, `refactor`, `ci`. Example: `feat(llm): add Gemini client with retry on 429`.
- Use **short-lived feature branches** per milestone (e.g. `feat/api-skeleton`, `feat/gemini-client`, `feat/security`, `test/integration`, `docs/readme`), then merge into `main` with `git merge --no-ff` so the history shows the structure. Delete merged branches.
- First commit: `chore: add .gitignore and .env.example` (ignore `target/`, `.env`, IDE files, `*.log`). Never commit a secret; if one slips in, stop and fix history before continuing.
- Commit tests together with or immediately after the code they cover.
- If a remote `origin` exists, push `main` and branches after each milestone; if not, skip pushing and tell me at the end.
- No "wip", "fix", "update", "changes" messages. No co-author or tool-attribution lines.

### Suggested commit plan (adapt as needed)
1. `chore: add .gitignore and .env.example`
2. `build: add web, security, validation, springdoc and test dependencies`
3. `feat(config): add typed application properties and dev profile`
4. `feat(dto): add TranslationRequest/Response records with validation`
5. `feat(api): add health endpoint`
6. `feat(exception): add JSON error model and global exception handler`
7. `feat(llm): define LlmClient abstraction`
8. `feat(llm): implement Gemini client`
9. `feat(llm): add retry and timeout handling`
10. `feat(prompt): add PromptFactory for Darija translation`
11. `feat(service): add TranslationService with JSON parsing`
12. `feat(api): add TranslatorResource.translate()`
13. `build: add jdbc starter and sqlite driver`
14. `feat(db): add SQLite datasource config and users schema`
15. `feat(user): add User record and JdbcTemplate repository`
16. `feat(security): enable stateless HTTP Basic auth with database users`
17. `feat(user): seed initial admin user from environment`
18. `feat(auth): add registration endpoint with validation`
19. `feat(security): add role-based access and /api/me`
20. `feat(security): return JSON for 401/403 errors`
21. `feat(cors): allow web app and chrome-extension origins`
22. `feat(limits): add text length validation and rate limiter`
23. `feat(observability): add request id logging filter`
24. `feat(docs): add OpenAPI and Swagger UI with Basic auth scheme`
25. `feat(llm): add optional Ollama provider`
26. `test(...)` commits for each layer
27. `build(docker): add Dockerfile and docker-compose with data volume`
28. `docs: add README, Postman collection and requests.http`

## 6. Definition of done

- `mvn clean verify` passes; `mvn spring-boot:run` starts on port `8080`.
- `curl -u student:changeme -X POST localhost:8080/api/translate -H 'Content-Type: application/json' -d '{"text":"Good morning, where is the train station?"}'` returns a real Darija translation (with my `GEMINI_API_KEY` set).
- Requests without credentials return `401` JSON. A user created with `POST /api/auth/register` can then call `/api/translate` with their own credentials, and still can after restarting the app (the SQLite file persists).
- `docker compose up` works.
- `git log --oneline --graph` shows a clean, readable, atomic history on `main`.
- Final message: summary of what was built, assumptions made, how to run it, and anything left for me (e.g. set `GEMINI_API_KEY`).

Start now: inspect the existing project, then begin with commit 1.
