import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Один клиент Supabase на всё приложение (в браузере).
// В браузер попадают только адрес проекта и publishable key — это публичные значения;
// доступ к данным ограничивают политики RLS в базе (supabase/migrations).
let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_ENV_MISSING");
  client = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } });
  return client;
}
