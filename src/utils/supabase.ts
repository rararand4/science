import { createClient } from "@supabase/supabase-js";

// Requires environment variables in your .env:
// VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as
  | string
  | undefined;

export const SUPABASE_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

if (!SUPABASE_CONFIGURED) {
  // Warn developer in dev console but don't throw — provide a safe stub so the app can run without crashing.
  console.warn(
    "Supabase keys not found in environment (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY). Supabase features will be disabled until configured."
  );
}

let _supabase: any = null;
if (SUPABASE_CONFIGURED) {
  _supabase = createClient(SUPABASE_URL as string, SUPABASE_ANON_KEY as string);
} else {
  // Minimal stub that won't crash calls — methods return empty results or no-ops.
  _supabase = {
    auth: {
      getUser: async () => ({ data: { user: null } }),
      onAuthStateChange: (_cb: any) => ({
        subscription: { unsubscribe: () => {} },
      }),
      signInWithOtp: async () => ({
        error: new Error("Supabase not configured"),
      }),
      signInWithOAuth: async () => ({
        error: new Error("Supabase not configured"),
      }),
      signOut: async () => ({ error: new Error("Supabase not configured") }),
    },
    from: () => ({
      select: async () => ({
        data: null,
        error: new Error("Supabase not configured"),
      }),
      upsert: async () => ({
        data: null,
        error: new Error("Supabase not configured"),
      }),
      delete: async () => ({
        data: null,
        error: new Error("Supabase not configured"),
      }),
    }),
  };
}

export const supabase = _supabase;

/*
SQL for the `notes` table (run in Supabase SQL editor):

CREATE TABLE public.notes (
  id text primary key,
  user_id uuid references auth.users(id),
  element_symbol text,
  title text,
  content text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Recommended RLS policy examples:
-- Enable RLS
-- ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to insert rows with their own user_id
-- CREATE POLICY "Insert own notes" ON public.notes FOR INSERT USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Allow authenticated users to select/update/delete only their rows
-- CREATE POLICY "Select own notes" ON public.notes FOR SELECT USING (auth.uid() = user_id);
-- CREATE POLICY "Update own notes" ON public.notes FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
-- CREATE POLICY "Delete own notes" ON public.notes FOR DELETE USING (auth.uid() = user_id);

*/
