import {
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "../types";
import { AuthContext } from "./auth-context";
const storageKey = "seatly-session";

function readSession(): Session | null {
  const value = localStorage.getItem(storageKey);
  if (!value) return null;
  try {
    return JSON.parse(value) as Session;
  } catch {
    localStorage.removeItem(storageKey);
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(readSession);

  const value = useMemo(
    () => ({
      session,
      login(nextSession: Session) {
        localStorage.setItem(storageKey, JSON.stringify(nextSession));
        setSession(nextSession);
      },
      logout() {
        localStorage.removeItem(storageKey);
        setSession(null);
      },
    }),
    [session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

