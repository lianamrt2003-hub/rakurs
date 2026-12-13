"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";
import { authErrorMessage } from "@/lib/errors";

export type Role = "viewer" | "organizer";
export type Profile = { id: string; display_name: string; role: Role };

type AuthState = {
  status: "loading" | "guest" | "signed-in";
  session: Session | null;
  profile: Profile | null;
  /** Возвращает текст ошибки на языке интерфейса или null при успехе */
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

// Вход через Supabase Auth. Роль берётся из таблицы profiles (её нельзя изменить через API),
// а не из user_metadata или localStorage, которые пользователь может подменить.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthState["status"]>("loading");
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    let supabase: ReturnType<typeof getSupabase>;
    try {
      supabase = getSupabase();
    } catch {
      setStatus("guest");
      return;
    }
    const sb = supabase;

    async function load(s: Session | null) {
      setSession(s);
      if (!s) {
        setProfile(null);
        setStatus("guest");
        return;
      }
      const { data } = await sb.from("profiles").select("id, display_name, role").eq("id", s.user.id).maybeSingle();
      setProfile((data as Profile | null) ?? null);
      setStatus("signed-in");
    }

    // Запросы к базе нельзя ждать прямо внутри onAuthStateChange — откладываем на следующий тик.
    const { data: sub } = sb.auth.onAuthStateChange((_event, s) => {
      setTimeout(() => void load(s), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function signIn(email: string, password: string) {
    try {
      const { error } = await getSupabase().auth.signInWithPassword({ email, password });
      return error ? authErrorMessage(error) : null;
    } catch (e) {
      return authErrorMessage(e as { message?: string });
    }
  }

  async function signOut() {
    await getSupabase().auth.signOut();
  }

  return (
    <AuthContext.Provider value={{ status, session, profile, signIn, signOut }}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

export function roleLabel(role: Role | undefined): string {
  return role === "organizer" ? "организатор" : "зритель";
}
