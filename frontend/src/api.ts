export type Script = "arabic" | "latin";
export type Translation = {
  originalText: string;
  detectedSourceLanguage: string;
  targetLanguage: string;
  script: Script;
  translation: string;
  model: string;
  latencyMs: number;
};
export type User = { username: string; roles: string[] };
export type Credentials = { username: string; password: string };

const baseUrl = (import.meta.env.VITE_API_BASE_URL || "/api").replace(
  /\/$/,
  "",
);

export function basicAuth(credentials: Credentials) {
  return `Basic ${btoa(`${credentials.username}:${credentials.password}`)}`;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const friendly: Record<number, string> = {
  400: "Please check your text and try again.",
  401: "Your session has expired. Please sign in again.",
  413: "This text is too long. Please keep it under 5,000 characters.",
  429: "The translator is receiving too many requests. Please wait a moment and try again.",
  502: "The translation service is temporarily unavailable. Please try again.",
};

async function request<T>(
  path: string,
  credentials: Credentials,
  init: RequestInit = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: { Authorization: basicAuth(credentials), ...init.headers },
    });
  } catch {
    throw new ApiError(
      0,
      "Could not reach the server. Check your connection and try again.",
    );
  }
  if (!response.ok) {
    let message =
      friendly[response.status] || "Something went wrong. Please try again.";
    try {
      const body = (await response.json()) as { message?: string };
      if (![400, 401, 413, 429, 502].includes(response.status) && body.message)
        message = body.message;
    } catch {
      /* The API may return an empty error body. */
    }
    throw new ApiError(response.status, message);
  }
  return response.json() as Promise<T>;
}

export function getMe(credentials: Credentials, signal?: AbortSignal) {
  return request<User>("/me", credentials, { signal });
}

export function translateText(
  credentials: Credentials,
  input: { text: string; sourceLanguage: string; script: Script },
  signal?: AbortSignal,
) {
  return request<Translation>("/translate", credentials, {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}
