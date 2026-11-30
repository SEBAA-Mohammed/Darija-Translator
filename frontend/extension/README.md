# Darija Translator — Chrome extension

A Manifest V3 extension that sends selected or copied webpage text to the Darija Translator REST API and shows Moroccan Arabic results in Chrome's side panel. The extension is vanilla JavaScript, HTML, and CSS: it has no build step and can be loaded unpacked directly from this directory.

## Screenshots

The `docs/screenshots/` directory is reserved for screenshots of the side panel, settings page, and voice-input flow. Screenshots are not included yet; capture them after loading the extension in Chrome and connecting it to a running backend.

## Features

- Right-click selected text and choose **Translate to Darija**, or use `Ctrl+Shift+D` / `Command+Shift+D`; the side panel opens and translates immediately.
- Copy selected text on a supported webpage to place it in the side panel's source field. By default, copying does **not** translate until you click **Translate to Darija**.
- Optional auto-translation of copied text, with a badge for text waiting in the panel and a non-blocking “Use copied text” action when the source field has unsaved edits.
- Arabic-script and Latin-script (Arabizi) output, source-language selection, 5,000-character limit, retryable errors, and cancellation of superseded requests.
- Speech input through the Web Speech API, translation after recognition ends, Arabic speech playback, and source-text playback.
- Local history of the latest 20 translations and a saved-phrases list, with restore and delete actions.
- Settings for backend URL, credentials, script, language, copy capture, clipboard fallback, and automatic speech playback.
- Light and dark appearances that follow the operating system.

## Architecture

```text
Webpage copy event / context-menu selection / keyboard shortcut
                         ↓
       content script or service worker (no in-memory queue)
                         ↓
            chrome.storage.session (timestamped)
                         ↓
               Chrome side panel UI
                         ↓
     Basic-auth REST request → Darija Translator API
                         ↓
    chrome.storage.local (settings, history, saved phrases)
```

The service worker creates the selection context menu, opens the panel from the user-gesture handler, and persists selection/copy payloads in session storage so work survives service-worker suspension. The side panel consumes pending selections and auto-translates those; copied text only fills the editable source field unless the auto-translate setting is enabled. Translation history and saved phrases use local extension storage.

## Requirements

- Google Chrome 116 or later (for `chrome.sidePanel.open`).
- The existing Darija Translator backend. By default, the extension connects to `http://localhost:8080`.
- For non-local deployments, an HTTPS backend is strongly recommended and must permit requests from the installed extension origin.

The API contract is fixed:

- `POST /api/translate` with `{ "text", "sourceLanguage", "script" }` and HTTP Basic authentication.
- `GET /api/me` with HTTP Basic authentication for the connection test.
- Translation scripts are `arabic` or `latin`; text must be at most 5,000 characters.

## Install unpacked in Chrome

1. Start the Darija Translator backend on `http://localhost:8080`, or make a compatible backend URL available.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Select **Load unpacked** and choose the `frontend/extension/` directory (the directory containing `manifest.json`).
4. Open the extension's **Details** page and select **Extension options**, or click the Settings control in the side panel.
5. Enter the backend URL and backend username/password, then choose **Save settings**. Use **Test connection** to verify `GET /api/me`.
6. On a webpage, select text and right-click **Translate to Darija**. For copy capture, select text and press `Ctrl+C` / `Command+C`, then open the Darija Translator side panel from the toolbar.

To create a distributable archive for review, run `npm run zip` from this directory. The ZIP contains the manifest, source, icons, docs, license, and README; no install or build step is required by the extension runtime.

The package contains development tools only. From this directory, run `npm install`, `npm run lint`, and `npm test` to validate changes. `npm run zip` uses the system `zip` command to package the unpacked extension.

## How to use

- **Context menu / shortcut:** select text, then choose **Translate to Darija** or press `Ctrl+Shift+D` (`Command+Shift+D` on macOS). These actions open the side panel, fill the source field, and translate immediately. The shortcut can be customized at `chrome://extensions/shortcuts`.
- **Toolbar:** click the extension icon to open the side panel. Type in the source field, select a source language and output script, and click **Translate to Darija**. `Ctrl+Enter` / `Command+Enter` also translates.
- **Copy capture:** copying selected webpage text queues it for the panel. It appears in the source field and waits for the Translate button by default. If you have edited the field since the last capture, use the **Use copied text** button to replace it intentionally.
- **Voice input:** click the microphone, allow microphone access, and speak. The final transcript is translated automatically. The voice-input language is configurable in Settings. Enable automatic read-aloud for a voice-to-voice flow.
- **Read aloud:** use **Read aloud** for the Darija result, **Read source** for the original text, and **Stop** to cancel speech.
- **History and saved phrases:** expand either list to restore an entry or delete it. Star a translation to add it to saved phrases.

The clipboard fallback is off by default. When enabled, focusing the side panel attempts to read clipboard text on pages where content scripts cannot run; a new value is offered only when it differs from the last captured or translated value.

## Settings and data

The Options page contains:

- Backend URL, username, password, and **Test connection**.
- Default output script and source language.
- Voice input language and auto-read-aloud preference.
- Capture-copied-text, auto-translate-captured-text, and read-clipboard-on-focus toggles.

Settings, translation history (up to 20 entries), and saved phrases are stored in `chrome.storage.local`. Pending selections and unconsumed copied text are stored in `chrome.storage.session` and are cleared as the panel consumes them. No account system, analytics, or page-wide translation is added.

## Permissions

| Permission                              | Why it is needed                                                                                                                                                                                 |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `contextMenus`                          | Adds the translate action for selected text.                                                                                                                                                     |
| `sidePanel`                             | Opens and hosts the translator next to the active webpage.                                                                                                                                       |
| `storage`                               | Stores settings, queued selections, history, and saved phrases.                                                                                                                                  |
| `activeTab`                             | Allows a user-initiated keyboard selection lookup on the active tab.                                                                                                                             |
| `scripting`                             | Reads the current page selection when the keyboard shortcut is used.                                                                                                                             |
| `clipboardRead`                         | Supports the explicitly opt-in clipboard fallback in the side panel.                                                                                                                             |
| Localhost host access                   | Calls the default local backend at port 8080.                                                                                                                                                    |
| Optional `http://*/*` and `https://*/*` | Requests access to remote hosts and non-default localhost origins at runtime from the user gesture that saves settings or tests the connection.                                                  |
| `<all_urls>` content-script match       | Detects copy events on webpages so copied selections can be queued. Chrome restricts content scripts on protected pages such as `chrome://`, the Chrome Web Store, and some PDF viewer contexts. |

Copy capture requires access to webpages so the content script can observe copy events. Chrome does not permit extensions to inject into protected browser pages; use the optional clipboard fallback there if enabled.

## Security notes

- HTTP Basic authentication encodes credentials; it does **not** encrypt them. Never send credentials over public or untrusted plain HTTP. Use HTTPS for a remote backend.
- The username and password are stored in `chrome.storage.local` on this browser profile. Chrome extension storage is not an encrypted credential vault; anyone with access to the browser profile or extension context may be able to inspect them. Do not use a password that protects unrelated accounts.
- The default backend uses loopback HTTP for local development only. The backend must validate credentials and apply its own request protections.
- The backend, including a local backend that uses CORS, must allow requests from the installed extension's `chrome-extension://<extension-id>` origin and allow the `Authorization` and `Content-Type` request headers. Do not use a wildcard origin together with credentialed cookies; this extension sends explicit Basic auth instead.
- The content script reads the current selection on copy; it does not read the page body or perform page-wide translation. Password input fields are excluded.
- No remote scripts, `eval`, analytics, or third-party runtime dependencies are used.

## Troubleshooting

- **Copy capture does not work:** confirm **Capture copied text** is enabled and the extension has site access in `chrome://extensions`. Reload the tab after changing extension site-access settings. Chrome-protected pages, the Web Store, and some PDF views block content scripts. Use the clipboard fallback on those pages if enabled.
- **Copied text replaces nothing:** if the source field was edited after the last capture, select **Use copied text** to explicitly apply the new capture.
- **Backend cannot be reached:** verify the backend is running, check the URL and port in Options, allow the custom host when prompted, and check the backend's CORS configuration for the extension origin.
- **401 / credentials error:** update the username and password in Options, save, and use **Test connection**.
- **Arabic speech is unavailable:** install or enable an Arabic speech voice in the operating system or browser. Playback prefers `ar-MA`, then `ar-SA`, then another Arabic voice. The text result remains available if no voice is installed.
- **Microphone prompt does not appear:** the extension opens a helper page that requests microphone access. Approve it, return to the side panel, and tap the microphone again. Check Chrome's microphone permissions and confirm a device is available.
- **Voice input is missing:** Web Speech recognition availability depends on Chrome version, platform, locale, microphone permission, and browser-managed recognition services.
- **Shortcut conflicts:** change the shortcut at `chrome://extensions/shortcuts`.

## Project structure

```text
frontend/extension/
  manifest.json
  icons/                 16, 32, 48, and 128 pixel extension icons
  src/
    background/          Manifest V3 service worker and selection actions
    content/             Copy-event capture content script
    lib/                 REST API, storage, message, and speech helpers
    options/             Backend and capture preferences
    permission/          Focused microphone permission helper page
    sidepanel/           Translator, capture, history, and saved-phrase UI
  tests/                 API contract and manifest checks
  docs/screenshots/      Reserved for Chrome screenshots
  eslint.config.js
  package.json
```

## Known limitations

- Translation requires the supplied backend; this extension does not provide an offline or mock translator.
- Chrome protected pages and some built-in PDF views cannot run the copy content script.
- Copying text from non-web contexts may require the opt-in clipboard fallback.
- Speech recognition and available voices vary by browser, operating system, and language pack. Browser speech recognition may send audio to a browser-managed recognition service.
- Credentials and local history are device-local extension data and are not synchronized or encrypted by this extension.
