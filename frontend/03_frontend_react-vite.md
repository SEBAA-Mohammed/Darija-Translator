# Prompt 3: Web frontend (React + Vite) Darija translator

You are a senior frontend engineer with strong UI/UX taste. Work autonomously and professionally in the **already-created empty Vite project** in the current directory (React + TypeScript, Vite). Do not ask me questions: where something is ambiguous, make a reasonable choice, document it in the README, and continue.

## 1. Goal

Build a polished single-page web client for my REST backend that translates text into **Moroccan Arabic (Darija)** with an LLM. It is one of several clients in a university assignment (Generative AI course), so it must be clean, working and easy to demo.

Features:
1. **Login screen** (HTTP Basic credentials), verified against `GET /api/me`.
2. **Translator page**: source text area, source language select, script toggle (Arabic letters / Latin letters), Translate button, result panel (RTL for Arabic script), copy button, swap/clear, character counter (max 5000).
3. **Read aloud** (text-to-speech) for the translation and the original.
4. **Voice input** (speech-to-text) then translate, with an optional "auto read aloud" toggle to give a voice-to-voice flow.
5. **History** of the last 30 translations (localStorage), restore / delete / clear all.
6. Responsive (mobile-first), dark/light theme with toggle, accessible, good empty/loading/error states.

## 2. Backend API contract (FIXED, already implemented, do not change)

Base URL from `VITE_API_BASE_URL` (default `/api` using the Vite dev proxy to `http://localhost:8080`). Every request sends `Authorization: Basic base64(username:password)`.

`POST /api/translate`  `Content-Type: application/json`
```json
// request
{ "text": "Hello, how are you?", "sourceLanguage": "auto", "script": "arabic" }
// 200 response
{ "originalText": "...", "detectedSourceLanguage": "English", "targetLanguage": "Moroccan Arabic (Darija)",
  "script": "arabic", "translation": "السلام، كيداير؟", "model": "gemini-2.5-flash", "latencyMs": 842 }
```
- `script`: `"arabic"` (default) | `"latin"`. `text`: required, max 5000 chars.
- `GET /api/me` (auth) returns `{ "username": "...", "roles": ["USER"] }`.
- `GET /api/health` public.
- Errors are JSON `{ "timestamp", "status", "error", "message", "path" }`. Map `400, 401, 413, 429, 502` and network errors to friendly messages. On `401` during a session, log the user out and show the login screen with a message.

## 3. Tech stack

- React 18+ with TypeScript (strict), Vite
- Tailwind CSS (v4 or latest stable) + shadcn/ui-style accessible components (Radix primitives or hand-written), `lucide-react` icons, `sonner` or similar for toasts
- State: React hooks + a small context for auth; `@tanstack/react-query` for the translate mutation is welcome but optional
- No Redux. Keep dependencies lean.
- Tooling: ESLint, Prettier, **Vitest + React Testing Library** (tests for the API client, auth flow, and the translator component with a mocked `fetch`)
- Configure `vite.config.ts` dev proxy: `/api` → `http://localhost:8080`, so no CORS issues in development
- `.env.example` with `VITE_API_BASE_URL=/api`

### Suggested structure
```
src/
  api/client.ts        (fetch wrapper, Basic auth header, typed errors, AbortController)
  api/types.ts
  auth/AuthContext.tsx (credentials kept in memory + sessionStorage, NOT localStorage)
  components/          (LoginForm, TranslatorForm, ResultCard, HistoryList, ThemeToggle, VoiceButton, SpeakButton, ...)
  hooks/               (useSpeechRecognition, useSpeechSynthesis, useHistory, useTheme)
  pages/               (LoginPage, TranslatorPage)
  lib/                 (utils, languages list)
  test/
```

## 4. UX / design requirements

- Modern, clean, distinctive look (not a generic template): Moroccan-inspired but tasteful accent colour (e.g. deep teal/terracotta) with strong typography. Use a good Arabic font (Noto Naskh Arabic or Cairo via `@fontsource`, self-hosted, no CDN) for the result.
- Two-column translator layout on desktop (source | result), stacked on mobile. Header with app name, logged-in user, theme toggle, logout.
- Ctrl/Cmd+Enter translates. Debounce nothing: translation only on explicit action (LLM calls cost quota). Cancel in-flight request on a new one.
- Loading skeleton, disabled states, error banner with retry, "copied" feedback, toast for success/failure, show latency and model badge, detected-language badge.
- Read aloud: `speechSynthesis`, prefer an `ar-MA` voice, fall back to other `ar-*`, else explain that no Arabic voice is available on this device. Voice input: `SpeechRecognition`/`webkitSpeechRecognition` with a language select (en-US, fr-FR, es-ES, ar-MA/ar-SA); feature-detect and hide/disable with a helpful tooltip on unsupported browsers (e.g. Firefox).
- Accessibility: labels, focus rings, ARIA live region for the result/errors, keyboard navigation, sufficient contrast, `lang`/`dir` attributes set correctly on Arabic output.
- Document title and a favicon (simple SVG).

## 5. Docs

Professional `README.md`: overview, screenshot placeholders, features, tech stack, prerequisites, setup (`npm install`, `.env`, `npm run dev`), how it talks to the backend (proxy vs `VITE_API_BASE_URL`), how to build/preview (`npm run build`), scripts table, credential-handling note (why `sessionStorage`, why HTTPS is needed outside localhost), browser support for speech features, project structure, known limitations.

## 6. Git workflow (MANDATORY, this is graded)

Work like a professional team member. The commit history will be reviewed.

- Check `git status` / `git remote -v` first. `main` is the stable branch.
- **Atomic commits:** one logical change per commit, each one building (`npm run build`) and passing lint/tests. Target **25-35 commits**. NEVER dump everything into a few commits and never use `git add .` blindly: stage deliberately and review `git diff --staged` before each commit.
- **Conventional Commits**: `type(scope): imperative summary` with optional body explaining *why*. Types: `feat`, `fix`, `refactor`, `style`, `test`, `docs`, `chore`, `build`. Example: `feat(translator): add script toggle for Arabic/Latin output`.
- **Short-lived feature branches** per milestone (`chore/tooling`, `feat/api-client`, `feat/auth`, `feat/translator`, `feat/speech`, `feat/history`, `feat/theme`, `test/components`, `docs/readme`), merged into `main` with `git merge --no-ff`; delete merged branches.
- Make sure `.gitignore` covers `node_modules`, `dist`, `.env`, logs. Never commit `.env`.
- If a remote `origin` exists, push after each milestone; otherwise tell me at the end.
- No "wip"/"fix"/"update" messages, no tool-attribution lines.

### Suggested commit plan (adapt as needed)
1. `chore: clean Vite template boilerplate`
2. `chore(tooling): add eslint, prettier and vitest`
3. `build: add tailwind and ui dependencies`
4. `chore: configure dev proxy and env example`
5. `feat(api): add typed API client with Basic auth`
6. `feat(api): map backend errors to friendly messages`
7. `test(api): cover client success and error cases`
8. `feat(auth): add AuthContext with sessionStorage persistence`
9. `feat(auth): add login page validated against /api/me`
10. `feat(layout): add app shell with header and logout`
11. `feat(translator): add translator form and result card`
12. `feat(translator): add script toggle and source language select`
13. `feat(translator): add loading, error and cancel handling`
14. `feat(translator): add copy and swap/clear actions`
15. `feat(speech): add read aloud with Arabic voice fallback`
16. `feat(speech): add voice input hook and mic button`
17. `feat(history): add localStorage history list`
18. `feat(theme): add dark mode toggle`
19. `style: responsive layout and Arabic typography`
20. `test(translator): cover main user flow`
21. `docs: add README`

## 7. Definition of done

- `npm run dev` works; with the backend on `localhost:8080` and user `student` / `changeme`, I can log in, translate, copy, listen, dictate, and see history.
- `npm run lint`, `npm run test`, and `npm run build` all pass with no warnings.
- Looks good on a phone-width viewport and in dark mode.
- `git log --oneline --graph` shows a clean, atomic history on `main`.
- Final message: summary, assumptions, how to run, anything left for me.

Start now: inspect the project, then begin with commit 1.
