import { createContext } from "react";
import type { Session } from "../types";

export interface AuthContextValue {
  session: Session | null;
  login(session: Session): void;
  logout(): void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
