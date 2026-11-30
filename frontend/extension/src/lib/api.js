/** Build a safe URL object from the configured backend base. */
export function normalizeBackendUrl(value) {
  const url = new URL(value.trim());
  if (!["http:", "https:"].includes(url.protocol))
    throw new Error("Use an HTTP or HTTPS backend URL.");
  if (url.username || url.password || url.search || url.hash) {
    throw new Error("The backend URL must not include credentials, a query, or a fragment.");
  }
  return url.href.replace(/\/+$/, "");
}

function hasManifestBackendAccess(url) {
  return url.origin === "http://localhost:8080" || url.origin === "http://127.0.0.1:8080";
}

/** Check whether a custom backend origin is already permitted. */
export async function ensureBackendPermission(baseUrl) {
  const url = new URL(normalizeBackendUrl(baseUrl));
  if (hasManifestBackendAccess(url)) return true;
  return chrome.permissions.contains({ origins: [`${url.origin}/*`] });
}

/** Request optional network permission during an explicit user action. */
export function requestBackendPermission(baseUrl) {
  const url = new URL(normalizeBackendUrl(baseUrl));
  if (hasManifestBackendAccess(url)) return Promise.resolve(true);
  return chrome.permissions.request({ origins: [`${url.origin}/*`] });
}

/** Convert UTF-8 credentials into the Basic authorization token expected by the API. */
function encodeBasic(username, password) {
  const bytes = new TextEncoder().encode(`${username}:${password}`);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/** Map backend and network errors to actionable user-facing messages. */
function errorMessage(status, detail) {
  if (status === 400) return detail || "Check the text and translation options, then try again.";
  if (status === 401)
    return "Wrong username or password. Open Settings to update your credentials.";
  if (status === 413) return "This text is too long. The limit is 5,000 characters.";
  if (status === 429) return "Too many requests. Wait a moment and try again.";
  if (status === 502)
    return "The translation service is temporarily unavailable. Try again shortly.";
  return detail || `The server returned an error (${status}).`;
}

/** Call a backend endpoint with Basic auth, a timeout, and JSON error mapping. */
export async function apiRequest(
  path,
  settings,
  { method = "GET", body, signal, timeoutMs = 20000 } = {},
) {
  const baseUrl = normalizeBackendUrl(settings.backendUrl);
  if (!settings.username || !settings.password) {
    const error = new Error(
      "Add your backend username and password in Settings before translating.",
    );
    error.code = "MISSING_CREDENTIALS";
    throw error;
  }
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(new DOMException("Request timed out", "TimeoutError")),
    timeoutMs,
  );
  const abortFromCaller = () => controller.abort(signal.reason);
  signal?.addEventListener("abort", abortFromCaller, { once: true });
  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        Authorization: `Basic ${encodeBasic(settings.username, settings.password)}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(errorMessage(response.status, data.message));
    return data;
  } catch (error) {
    if (error.name === "AbortError" || error.name === "TimeoutError") throw error;
    if (error instanceof TypeError)
      throw new Error(
        `Cannot reach the server at ${baseUrl}. Check that it is running and accessible.`,
      );
    throw error;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abortFromCaller);
  }
}

/** Translate text using the fixed backend contract. */
export function translateText(text, settings, options = {}) {
  return apiRequest("/api/translate", settings, {
    method: "POST",
    body: { text, sourceLanguage: settings.sourceLanguage, script: settings.script },
    ...options,
  });
}

/** Verify credentials against the authenticated identity endpoint. */
export function testConnection(settings, options = {}) {
  return apiRequest("/api/me", settings, options);
}
