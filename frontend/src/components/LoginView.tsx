import type { FormEvent, ReactNode } from "react";
import { ArrowLeft, Languages } from "lucide-react";

type LoginViewProps = {
  busy: boolean;
  loginError: string;
  message: string;
  noticeNode: ReactNode;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  password: string;
  setPassword: (value: string) => void;
  setUsername: (value: string) => void;
  username: string;
};

export function LoginView({
  busy,
  loginError,
  message,
  noticeNode,
  onSubmit,
  password,
  setPassword,
  setUsername,
  username,
}: LoginViewProps) {
  return (
    <main className="login-page">
      {noticeNode}
      <div className="login-art">
        <div className="art-mark">
          <Languages size={24} strokeWidth={1.7} aria-hidden="true" />
        </div>
        <p className="eyebrow">A little closer to home</p>
        <h1>
          Say it in
          <br />
          <em>Darija.</em>
        </h1>
        <p className="art-copy">
          Thoughtful translations for the language of Morocco.
        </p>
        <div className="art-bottom">
          <span>اللهجة المغربية</span>
          <span>EST. 2025 · MOROCCO</span>
        </div>
      </div>
      <form className="login-card" onSubmit={onSubmit}>
        <div className="brand-mini">
          <span className="brand-icon">
            <Languages size={18} />
          </span>
          <span>
            darija<span className="brand-dot">.</span>
          </span>
        </div>
        <span className="eyebrow">YOUR PERSONAL TRANSLATOR</span>
        <h2>Welcome back</h2>
        <p className="muted">Sign in to start translating.</p>
        {message && (
          <div className="notice" role="status">
            {message}
          </div>
        )}
        {loginError && (
          <div className="error-banner" role="alert">
            {loginError}
          </div>
        )}
        <label className="field-label" htmlFor="username">
          Username
        </label>
        <input
          id="username"
          autoComplete="username"
          required
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          placeholder="Your username"
        />
        <label className="field-label" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Your password"
        />
        <button className="primary-button login-submit" disabled={busy}>
          {busy ? (
            <span className="spinner small" />
          ) : (
            <>
              Sign in <ArrowLeft size={16} />
            </>
          )}
        </button>
        <p className="login-foot">
          Your credentials stay in this browser session only.
        </p>
      </form>
    </main>
  );
}
