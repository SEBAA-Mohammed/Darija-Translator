import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ApiError, getMe, type Credentials, type User } from "./api";

type AuthValue = {
  credentials: Credentials | null;
  user: User | null;
  loading: boolean;
  message: string;
  signIn: (credentials: Credentials) => Promise<void>;
  signOut: (message?: string) => void;
};
const AuthContext = createContext<AuthValue | null>(null);
const SESSION_KEY = "darija-session";

function getStoredCredentials(): Credentials | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Credentials) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [credentials, setCredentials] = useState<Credentials | null>(
    getStoredCredentials,
  );
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(getStoredCredentials()));
  const [message, setMessage] = useState("");

  const signOut = useCallback((nextMessage = "") => {
    sessionStorage.removeItem(SESSION_KEY);
    setCredentials(null);
    setUser(null);
    setMessage(nextMessage);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!credentials || user) return;
    const controller = new AbortController();
    getMe(credentials, controller.signal)
      .then(setUser)
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        signOut(
          error instanceof ApiError && error.status === 401
            ? "Your session expired. Please sign in again."
            : "We could not restore your session. Please sign in again.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [credentials, signOut, user]);

  const signIn = useCallback(async (nextCredentials: Credentials) => {
    setLoading(true);
    setMessage("");
    try {
      const verified = await getMe(nextCredentials);
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(nextCredentials));
      setCredentials(nextCredentials);
      setUser(verified);
    } finally {
      setLoading(false);
    }
  }, []);

  const value = useMemo(
    () => ({ credentials, user, loading, message, signIn, signOut }),
    [credentials, user, loading, message, signIn, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// This hook is colocated with its provider so consumers share one auth context.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
