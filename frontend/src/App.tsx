import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { LoginView } from "./components/LoginView";
import { TranslatorView } from "./components/TranslatorView";
import { ApiError, translateText, type Script, type Translation } from "./api";
import { AuthProvider, useAuth } from "./auth";
import "./App.css";

import type { HistoryEntry } from "./types";

const LANGUAGES: [string, string][] = [
  ["auto", "Detect automatically"],
  ["en", "English"],
  ["fr", "French"],
  ["es", "Spanish"],
  ["ar", "Arabic"],
  ["de", "German"],
  ["it", "Italian"],
  ["pt", "Portuguese"],
  ["nl", "Dutch"],
  ["ja", "Japanese"],
  ["zh", "Chinese"],
];
const HISTORY_KEY = "darija-history";
const SPEECH_LOCALES: Record<string, string> = {
  auto: "en-US",
  en: "en-US",
  fr: "fr-FR",
  es: "es-ES",
  ar: "ar-MA",
  de: "de-DE",
  it: "it-IT",
  pt: "pt-PT",
  nl: "nl-NL",
  ja: "ja-JP",
  zh: "zh-CN",
};

function loadHistory(): HistoryEntry[] {
  try {
    return JSON.parse(
      localStorage.getItem(HISTORY_KEY) || "[]",
    ) as HistoryEntry[];
  } catch {
    return [];
  }
}

function AppContent() {
  const {
    credentials,
    user,
    loading: authLoading,
    message,
    signIn,
    signOut,
  } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{
    message: string;
    kind: "success" | "error";
  } | null>(null);
  const [text, setText] = useState("");
  const [language, setLanguage] = useState("auto");
  const [script, setScript] = useState<Script>("arabic");
  const [result, setResult] = useState<Translation | null>(null);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);
  const [theme, setTheme] = useState(
    () =>
      localStorage.getItem("darija-theme") ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"),
  );
  const [autoRead, setAutoRead] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const noticeTimer = useRef<number | null>(null);
  function announce(message: string, kind: "success" | "error" = "success") {
    setNotice({ message, kind });
    if (noticeTimer.current !== null) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 2800);
  }
  const recognition = useRef<{
    start: () => void;
    stop: () => void;
    lang: string;
    onresult: ((event: SpeechRecognitionEvent) => void) | null;
    onerror: (() => void) | null;
    onend: (() => void) | null;
  } | null>(null);
  const [listening, setListening] = useState(false);
  const canRecognize =
    typeof window !== "undefined" &&
    ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("darija-theme", theme);
  }, [theme]);
  useEffect(() => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 30)));
  }, [history]);
  useEffect(
    () => () => {
      controller.current?.abort();
      if (noticeTimer.current !== null)
        window.clearTimeout(noticeTimer.current);
    },
    [],
  );

  async function onLogin(event: FormEvent) {
    event.preventDefault();
    setLoginError("");
    setBusy(true);
    try {
      await signIn({ username: username.trim(), password });
      announce("Welcome back");
    } catch (cause) {
      setLoginError(
        cause instanceof ApiError
          ? cause.status === 401
            ? "That username and password didn’t match."
            : cause.message
          : "Unable to sign in. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function onTranslate(event?: FormEvent) {
    event?.preventDefault();
    if (!credentials || !text.trim()) return;
    controller.current?.abort();
    const next = new AbortController();
    controller.current = next;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const response = await translateText(
        credentials,
        { text: text.trim(), sourceLanguage: language, script },
        next.signal,
      );
      if (next.signal.aborted) return;
      setResult(response);
      setHistory((items) =>
        [
          { ...response, id: crypto.randomUUID(), createdAt: Date.now() },
          ...items,
        ].slice(0, 30),
      );
      announce("Translation ready");
      if (autoRead) speak(response.translation, "ar-MA");
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === "AbortError") return;
      if (cause instanceof ApiError && cause.status === 401) {
        signOut("Your session expired. Please sign in again.");
        return;
      }
      setError(
        cause instanceof ApiError
          ? cause.message
          : "Something went wrong. Please try again.",
      );
      announce("Translation failed", "error");
    } finally {
      if (controller.current === next) setBusy(false);
    }
  }

  function speak(value: string, locale: string) {
    if (!("speechSynthesis" in window)) {
      announce("Speech playback is not supported in this browser.", "error");
      return;
    }
    const voices = window.speechSynthesis.getVoices();
    const normalizedLocale = locale.toLowerCase();
    const languagePrefix = normalizedLocale.split("-")[0];
    const voice =
      voices.find((item) => item.lang.toLowerCase() === normalizedLocale) ||
      voices.find((item) =>
        item.lang.toLowerCase().startsWith(`${languagePrefix}-`),
      );
    if (languagePrefix === "ar" && !voice) {
      announce("No Arabic voice is available on this device.", "error");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(value);
    utterance.lang = voice?.lang || locale;
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  }

  function startVoice() {
    if (!canRecognize) {
      announce("Voice input is not supported in this browser.", "error");
      return;
    }
    const SpeechRecognitionConstructor =
      (
        window as Window & {
          SpeechRecognition?: new () => typeof recognition.current;
          webkitSpeechRecognition?: new () => typeof recognition.current;
        }
      ).SpeechRecognition ||
      (
        window as Window & {
          webkitSpeechRecognition?: new () => typeof recognition.current;
        }
      ).webkitSpeechRecognition;
    if (!SpeechRecognitionConstructor) return;
    const speech = new SpeechRecognitionConstructor();
    if (!speech) return;
    speech.lang =
      language === "fr"
        ? "fr-FR"
        : language === "es"
          ? "es-ES"
          : language === "ar"
            ? "ar-MA"
            : "en-US";
    speech.onresult = (event) => {
      const recognized = event.results[0]?.[0]?.transcript || "";
      setText((current) =>
        `${current}${current ? " " : ""}${recognized}`.slice(0, 5000),
      );
      setListening(false);
    };
    speech.onerror = () => {
      setListening(false);
      announce("Could not hear that. Please try again.", "error");
    };
    speech.onend = () => setListening(false);
    recognition.current = speech;
    speech.start();
    setListening(true);
  }

  function onTextKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      (event.metaKey || event.ctrlKey) &&
      event.key === "Enter" &&
      !event.nativeEvent.isComposing &&
      event.keyCode !== 229
    )
      onTranslate();
  }

  async function copyResult() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.translation);
      announce("Copied to clipboard");
    } catch {
      announce("Clipboard access is unavailable", "error");
    }
  }

  function restore(entry: HistoryEntry) {
    setText(entry.originalText);
    setResult(entry);
    setLanguage("auto");
    setScript(entry.script);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const noticeNode = notice && (
    <div
      className="app-notice fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-full border px-4 py-2 text-sm shadow-lg"
      role={notice.kind === "error" ? "alert" : "status"}
      aria-live="polite"
      aria-atomic="true"
      style={{
        background: "var(--surface)",
        color: notice.kind === "error" ? "var(--clay)" : "var(--ink)",
        borderColor: "var(--line)",
      }}
    >
      {notice.message}
    </div>
  );
  if (authLoading) {
    return (
      <main className="auth-loading">
        <span className="spinner" aria-label="Loading session" />
      </main>
    );
  }

  if (!credentials || !user) {
    return (
      <LoginView
        busy={busy}
        loginError={loginError}
        message={message}
        noticeNode={noticeNode}
        onSubmit={onLogin}
        password={password}
        setPassword={setPassword}
        setUsername={setUsername}
        username={username}
      />
    );
  }

  return (
    <TranslatorView
      autoRead={autoRead}
      busy={busy}
      canRecognize={canRecognize}
      error={error}
      history={history}
      language={language}
      languages={LANGUAGES}
      listening={listening}
      noticeNode={noticeNode}
      onClear={() => {
        controller.current?.abort();
        setText("");
        setResult(null);
        setError("");
      }}
      onCopyResult={copyResult}
      onRetry={() => onTranslate()}
      onSignOut={() => signOut()}
      onSpeakResult={() => {
        if (result) speak(result.translation, "ar-MA");
      }}
      onSpeakSource={() => speak(text, SPEECH_LOCALES[language] || "en-US")}
      onTextKeyDown={onTextKeyDown}
      onToggleListening={() => {
        if (listening) recognition.current?.stop();
        else startVoice();
      }}
      onToggleTheme={() => setTheme(theme === "light" ? "dark" : "light")}
      onTranslate={onTranslate}
      onRestore={restore}
      result={result}
      script={script}
      setAutoRead={setAutoRead}
      setHistory={setHistory}
      setLanguage={setLanguage}
      setScript={setScript}
      setText={setText}
      text={text}
      theme={theme}
      user={user}
    />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
