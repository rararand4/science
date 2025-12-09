-- Run this in Supabase SQL Editor to create the notes table and secure it with RLS
-- 1) Create table
CREATE TABLE IF NOT EXISTS public.notes (
  id text primary key,
  user_id uuid references auth.users(id),
  element_symbol text,
  title text,
  content text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2) Enable RLS
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;

-- 3) Drop existing policies if they exist
DROP POLICY IF EXISTS "Insert own notes" ON public.notes;
DROP POLICY IF EXISTS "Select own notes" ON public.notes;
DROP POLICY IF EXISTS "Update own notes" ON public.notes;
DROP POLICY IF EXISTS "Delete own notes" ON public.notes;

-- 4) Create policies: allow authenticated users to manage only their rows
CREATE POLICY "Insert own notes" ON public.notes
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Select own notes" ON public.notes
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Update own notes" ON public.notes
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Delete own notes" ON public.notes
  FOR DELETE
  USING (auth.uid() = user_id);

-- Optional: index for faster lookups by user
CREATE INDEX IF NOT EXISTS idx_notes_user_id ON public.notes (user_id);
