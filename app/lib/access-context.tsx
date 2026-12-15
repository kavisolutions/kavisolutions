"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "@/lib/auth-context";

export type AccessRole = { code: string; name: string };

export type AccessState = {
  loading: boolean;
  isAdmin: boolean;
  roleCodes: string[];
  roles: AccessRole[];
  permissions: string[];
  extras: Array<{ code: string; effect: "grant" | "revoke" }>;
  can: (permission?: string | null) => boolean;
  refresh: () => Promise<void>;
};

const EMPTY: Omit<AccessState, "can" | "refresh"> = {
  loading: true,
  isAdmin: false,
  roleCodes: [],
  roles: [],
  permissions: [],
  extras: [],
};

const AccessContext = createContext<AccessState>({
  ...EMPTY,
  can: () => true,
  refresh: async () => {},
});

export function AccessProvider({ children }: { children: ReactNode }) {
  const { session, loading: authLoading } = useAuth();
  const userId = session?.user.id;
  const [state, setState] = useState(EMPTY);

  const load = useCallback(async () => {
    if (authLoading) return;

    if (!userId) {
      setState({ ...EMPTY, loading: false });
      return;
    }

    try {
      const res = await fetch("/api/access/me", {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) {
        setState({ ...EMPTY, loading: false });
        return;
      }
      const data = (await res.json().catch(() => null)) as {
        isAdmin?: boolean;
        roleCodes?: string[];
        roles?: AccessRole[];
        permissions?: string[];
        extras?: Array<{ code: string; effect: "grant" | "revoke" }>;
      } | null;

      setState({
        loading: false,
        isAdmin: data?.isAdmin === true,
        roleCodes: data?.roleCodes ?? [],
        roles: data?.roles ?? [],
        permissions: data?.permissions ?? [],
        extras: data?.extras ?? [],
      });
    } catch {
      setState({ ...EMPTY, loading: false });
    }
  }, [authLoading, userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const can = useCallback(
    (permission?: string | null) =>
      !permission || state.permissions.includes(permission),
    [state.permissions],
  );

  const value = useMemo<AccessState>(
    () => ({ ...state, can, refresh: load }),
    [state, can, load],
  );

  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>;
}

export function useAccess(): AccessState {
  return useContext(AccessContext);
}
