import type {
  Dispatch,
  FormEvent,
  KeyboardEvent,
  ReactNode,
  SetStateAction,
} from "react";
import {
  ArrowDownUp,
  ChevronDown,
  Clock3,
  Copy,
  Languages,
  LogOut,
  Mic,
  Moon,
  RotateCcw,
  Send,
  Sun,
  Trash2,
  Volume2,
  WandSparkles,
  X,
} from "lucide-react";
import type { Script, Translation, User } from "../api";
import type { HistoryEntry } from "../types";

type TranslatorViewProps = {
  autoRead: boolean;
  busy: boolean;
  canRecognize: boolean;
  error: string;
  history: HistoryEntry[];
  language: string;
  languages: [string, string][];
  listening: boolean;
  noticeNode: ReactNode;
  onClear: () => void;
  onCopyResult: () => void;
  onRetry: () => void;
  onSignOut: () => void;
  onSpeakResult: () => void;
  onSpeakSource: () => void;
  onTextKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  onToggleListening: () => void;
  onToggleTheme: () => void;
  onTranslate: (event?: FormEvent<HTMLFormElement>) => void;
  onRestore: (entry: HistoryEntry) => void;
  result: Translation | null;
  script: Script;
  setAutoRead: (value: boolean) => void;
  setHistory: Dispatch<SetStateAction<HistoryEntry[]>>;
  setLanguage: (value: string) => void;
  setScript: Dispatch<SetStateAction<Script>>;
  setText: (value: string) => void;
  text: string;
  theme: string;
  user: User;
};

export function TranslatorView({
  autoRead,
  busy,
  canRecognize,
  error,
  history,
  language,
  languages,
  listening,
  noticeNode,
  onClear,
  onCopyResult,
  onRetry,
  onSignOut,
  onSpeakResult,
  onSpeakSource,
  onTextKeyDown,
  onToggleListening,
  onToggleTheme,
  onTranslate,
  onRestore,
  result,
  script,
  setAutoRead,
  setHistory,
  setLanguage,
  setScript,
  setText,
  text,
  theme,
  user,
}: TranslatorViewProps) {
  return (
    <div className="app-shell">
      {noticeNode}
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Darija home">
          <span className="brand-icon">
            <Languages size={18} />
          </span>
          <span>
            darija<span className="brand-dot">.</span>
          </span>
        </a>
        <div className="topbar-right">
          <span className="user-chip">
            <span className="user-avatar">
              {user.username.slice(0, 1).toUpperCase()}
            </span>
            <span>{user.username}</span>
          </span>
          <button
            className="icon-button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          >
            {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
          </button>
          <button
            className="icon-button logout"
            onClick={onSignOut}
            aria-label="Sign out"
          >
            <LogOut size={17} />
          </button>
        </div>
      </header>
      <main id="top" className="main-content">
        <section className="page-heading">
          <div>
            <span className="eyebrow">
              <span className="live-dot" /> YOUR MOROCCAN ARABIC COMPANION
            </span>
            <h1>
              Find your <em>words.</em>
            </h1>
            <p>Translate naturally into the rhythm of Darija.</p>
          </div>
          <div className="heading-note">
            <span className="note-ornament">✳</span>
            <span>
              From your words
              <br />
              to their world.
            </span>
          </div>
        </section>
        <form className="translator" onSubmit={onTranslate}>
          <section className="panel source-panel">
            <div className="panel-head">
              <label htmlFor="source-text" className="panel-label">
                YOUR TEXT <span className="step-number">01</span>
              </label>
              <label className="select-wrap">
                <span className="sr-only">Source language</span>
                <select
                  aria-label="Source language"
                  value={language}
                  onChange={(event) => setLanguage(event.target.value)}
                >
                  {languages.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} />
              </label>
            </div>
            <textarea
              id="source-text"
              value={text}
              onChange={(event) => setText(event.target.value.slice(0, 5000))}
              onKeyDown={onTextKeyDown}
              maxLength={5000}
              placeholder="Type something to translate..."
              aria-label="Text to translate"
            />
            <div className="source-tools">
              <div className="input-actions">
                <button
                  type="button"
                  className={`tool-button ${listening ? "recording" : ""}`}
                  onClick={onToggleListening}
                  aria-label={
                    listening
                      ? "Stop voice input"
                      : canRecognize
                        ? "Start voice input"
                        : "Voice input is not supported"
                  }
                  title={
                    canRecognize
                      ? "Speak your text"
                      : "Voice input is not supported in this browser"
                  }
                  disabled={!canRecognize}
                >
                  <Mic size={15} />
                  {listening ? "Listening…" : "Speak"}
                </button>
                <button
                  type="button"
                  className="tool-button"
                  onClick={onSpeakSource}
                  disabled={!text.trim()}
                >
                  <Volume2 size={15} />
                  Listen
                </button>
              </div>
              <span
                className={`char-count ${text.length >= 4800 ? "near-limit" : ""}`}
              >
                {text.length.toLocaleString()} <span>/ 5,000</span>
              </span>
            </div>
            <div className="panel-foot">
              <span>Source language</span>
              <span>
                ⌘ ↵ <span>to translate</span>
              </span>
            </div>
          </section>
          <div className="swap-column">
            <button
              type="button"
              className="swap-button"
              aria-label="Clear source text and result"
              title="Clear text and result"
              onClick={onClear}
            >
              <ArrowDownUp size={17} />
            </button>
          </div>
          <section className="panel result-panel">
            <div className="panel-head">
              <span className="panel-label">
                DARIJA <span className="step-number">02</span>
              </span>
              <div
                className="script-toggle"
                role="group"
                aria-label="Output script"
              >
                <button
                  type="button"
                  className={script === "arabic" ? "selected" : ""}
                  onClick={() => setScript("arabic")}
                >
                  العربية
                </button>
                <button
                  type="button"
                  className={script === "latin" ? "selected" : ""}
                  onClick={() => setScript("latin")}
                >
                  Latin
                </button>
              </div>
            </div>
            {busy ? (
              <div className="loading-result" aria-live="polite">
                <span className="spinner" />
                <div>
                  <strong>Finding the right words</strong>
                  <span>Darija has its own rhythm. Just a moment.</span>
                </div>
              </div>
            ) : result ? (
              <div className="result-content" aria-live="polite">
                <div className="result-meta">
                  <span className="detected">
                    <span className="live-dot" />{" "}
                    {result.detectedSourceLanguage}
                  </span>
                  <span className="result-time">
                    {(result.latencyMs / 1000).toFixed(1)}s
                  </span>
                </div>
                <p
                  className={`translation-text ${result.script === "arabic" ? "arabic-text" : ""}`}
                  lang={result.script === "arabic" ? "ar-MA" : "ary"}
                  dir={result.script === "arabic" ? "rtl" : "ltr"}
                >
                  {result.translation}
                </p>
                <p className="original-echo">“{result.originalText}”</p>
                <div className="result-bottom">
                  <span className="model-tag">
                    <WandSparkles size={12} />
                    {result.model}
                  </span>
                  <div className="result-actions">
                    <button
                      type="button"
                      className="tool-button"
                      onClick={onCopyResult}
                    >
                      <Copy size={14} />
                      Copy
                    </button>
                    <button
                      type="button"
                      className="tool-button"
                      onClick={onSpeakResult}
                    >
                      <Volume2 size={14} />
                      Listen
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="result-empty" aria-live="polite">
                <div className="empty-flower">✳</div>
                <p>
                  Your translation
                  <br />
                  will find a home here.
                </p>
                <span>Written in Darija, made for connection.</span>
              </div>
            )}
            {error && (
              <div className="error-banner result-error" role="alert">
                <span>{error}</span>
                <button type="button" className="tool-button" onClick={onRetry}>
                  <RotateCcw size={14} />
                  Retry
                </button>
              </div>
            )}
            <div className="panel-foot result-panel-foot">
              <label className="auto-read">
                <input
                  type="checkbox"
                  checked={autoRead}
                  onChange={(event) => setAutoRead(event.target.checked)}
                />
                <span className="switch" />
                Read aloud automatically
              </label>
              <button
                type="submit"
                className="translate-button"
                aria-label={busy ? "Translate again" : "Translate"}
                disabled={!text.trim()}
              >
                {busy ? (
                  <span className="spinner small" />
                ) : (
                  <>
                    <span>Translate</span>
                    <Send size={15} />
                  </>
                )}
              </button>
            </div>
          </section>
        </form>
        <section className="history-section">
          <div className="history-heading">
            <div>
              <span className="eyebrow">YOUR RECENT WORDS</span>
              <h2>
                Translation history{" "}
                <span className="history-count">{history.length}</span>
              </h2>
            </div>
            {history.length > 0 && (
              <button className="clear-button" onClick={() => setHistory([])}>
                <Trash2 size={14} />
                Clear all
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <div className="history-empty">
              <Clock3 size={16} />
              <span>
                Your translations will appear here when you start exploring.
              </span>
            </div>
          ) : (
            <div className="history-list">
              {history.map((entry) => (
                <article className="history-item" key={entry.id}>
                  <button
                    type="button"
                    className="history-restore"
                    onClick={() => onRestore(entry)}
                  >
                    <span className="history-original">
                      {entry.originalText}
                    </span>
                    <ArrowDownUp size={13} />
                    <span
                      className={`history-translation ${entry.script === "arabic" ? "arabic-text" : ""}`}
                      dir={entry.script === "arabic" ? "rtl" : "ltr"}
                    >
                      {entry.translation}
                    </span>
                  </button>
                  <time>
                    {new Intl.DateTimeFormat(undefined, {
                      hour: "numeric",
                      minute: "2-digit",
                    }).format(entry.createdAt)}
                  </time>
                  <button
                    type="button"
                    className="delete-entry"
                    aria-label="Remove translation"
                    onClick={() =>
                      setHistory((items) =>
                        items.filter((item) => item.id !== entry.id),
                      )
                    }
                  >
                    <X size={15} />
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
        <footer className="page-footer">
          <span>Made with care, in the spirit of Morocco.</span>
          <span>من القلب للقلب</span>
        </footer>
      </main>
    </div>
  );
}
