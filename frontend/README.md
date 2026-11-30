# Darija Translator

A responsive English-to-Moroccan-Arabic companion for exploring natural Darija, with Arabic and Latin-script output. Sign in with the backend account provided for your course; the interface makes requests to the existing API and does not implement translation on the client.

## Screenshots

Capture these after the backend is running and add the image files under `docs/screenshots/`:

- `docs/screenshots/login.png` — desktop sign-in view
- `docs/screenshots/translator.png` — signed-in translation workspace
- `docs/screenshots/mobile.png` — responsive phone layout

## Features

- HTTP Basic sign-in verified by `GET /api/me`
- Explicit translation requests, source-language selection, Arabic/Latin output, and a 5,000-character limit
- Arabic-aware right-to-left rendering, clipboard copy, and speech playback
- Optional speech input and auto-read voice-to-voice flow where browser speech recognition is available
- Last 30 translations with restore, individual delete, and clear-all actions
- Light and dark themes, responsive layout, and loading, empty, and error states

## Stack

React 19, TypeScript, Vite, Tailwind CSS v4, Lucide, Noto Sans Arabic, Vitest, and React Testing Library, with accessible in-app status feedback.

## Requirements

Node.js 22.12+ (Vite 8 requirement), npm, and the Darija Translator API. The Vite development proxy expects the API at `http://localhost:8080`.

## Getting started

```sh
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_BASE_URL` in `.env` if your API uses a different base URL. The default `/api` uses the Vite proxy, which forwards `/api/*` to `http://localhost:8080`. The backend is expected to expose `GET /api/me`, `GET /api/health`, and `POST /api/translate` as defined in the course API contract.

For a production build and local preview:

```sh
npm run build
npm run preview
```

## Scripts

| Command                | Purpose                                    |
| ---------------------- | ------------------------------------------ |
| `npm run dev`          | Start Vite development server              |
| `npm run lint`         | Check source with ESLint                   |
| `npm run format`       | Format source files with Prettier          |
| `npm run format:check` | Check formatting without editing files     |
| `npm run test`         | Run Vitest and React Testing Library tests |
| `npm run build`        | Type-check and create a production bundle  |
| `npm run preview`      | Preview the production bundle locally      |

## Credentials and transport

Credentials are held in React memory and `sessionStorage` so a tab can restore its session after reload without persisting credentials across browser sessions. HTTP Basic authentication encodes credentials but does not encrypt them. Use HTTPS outside localhost; do not send credentials over an untrusted or plain-HTTP network. Sign out clears the saved session credentials. Translation history and theme preference are saved locally in `localStorage`; history is limited to the most recent 30 items.

## Speech support

Playback uses the browser's speech synthesis voices. Arabic playback prefers an `ar-MA` voice, falls back to another Arabic voice, and explains when no Arabic voice is installed. Voice input uses `SpeechRecognition` or `webkitSpeechRecognition` and is only enabled on supporting browsers; browser and operating-system language packs, permissions, and microphone access affect availability. Unsupported browsers can still use text input and translation.

## Project structure

```text
src/
  api.ts                 Typed API client, Basic authorization, and error handling
  auth.tsx               Authentication context and tab-scoped session restore
  App.tsx                Session, translation, speech, and theme orchestration
  components/
    LoginView.tsx        Accessible sign-in screen
    TranslatorView.tsx   Translator workspace and history presentation
  types.ts               Shared translation-history type
  App.css                Responsive component and layout styles
  index.css              Theme tokens, Tailwind, and local Arabic font
  api.test.ts            API client success and error tests
  App.test.tsx           Sign-in and translation flow test
  test/setup.ts          Testing Library matchers
```

## Limitations

- Translation requires the provided API and valid backend credentials; this frontend does not include a mock translation fallback.
- `localStorage` history is tied to the current browser and is not encrypted or synchronized.
- Microphone recognition and available speech voices vary by browser, device, and locale. Browser speech recognition may use a browser-managed service.
- The default development proxy targets localhost only; configure an appropriate HTTPS API base URL for deployment.
