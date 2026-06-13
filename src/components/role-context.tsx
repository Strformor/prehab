"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Role } from "@/lib/roles";

interface RoleCtx {
  role: Role;
  setRole: (r: Role) => void;
}

const Ctx = createContext<RoleCtx | null>(null);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<Role>("doctor");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("prehab.role") as Role | null;
      if (saved) setRoleState(saved);
    } catch {
      /* ignore */
    }
  }, []);

  const setRole = (r: Role) => {
    setRoleState(r);
    try {
      window.localStorage.setItem("prehab.role", r);
    } catch {
      /* ignore */
    }
  };

  return <Ctx.Provider value={{ role, setRole }}>{children}</Ctx.Provider>;
}

export function useRole(): RoleCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useRole must be used within RoleProvider");
  return c;
}
