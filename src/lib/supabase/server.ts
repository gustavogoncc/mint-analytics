import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export function getSupabaseCredentials() {
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };
}

export function isSupabaseConfigured() {
  const { url, key } = getSupabaseCredentials();
  return Boolean(url && key);
}

export async function createServerSupabaseClient() {
  const { url, key } = getSupabaseCredentials();
  if (!url || !key) throw new Error("Configure as variáveis públicas do Supabase antes de usar autenticação.");
  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll() { return cookieStore.getAll(); },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components cannot write cookies. The Proxy refreshes sessions.
        }
      },
    },
  });
}
