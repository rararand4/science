-- SQL to create a `scores` table for global leaderboard

CREATE TABLE IF NOT EXISTS public.scores (
  id text PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id),
  username text,
  score integer NOT NULL,
  wpm numeric,
  accuracy numeric,
  duration_ms integer,
  game_version text,
  metadata jsonb,
  created_at timestamptz DEFAULT now()
);

-- Index for fast leaderboard queries (score desc, recent first)
CREATE INDEX IF NOT EXISTS idx_scores_score_created_at ON public.scores (score DESC, created_at ASC);

-- Enable RLS
ALTER TABLE public.scores ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can view scores (for leaderboard)
CREATE POLICY "Anyone can view scores" ON public.scores
  FOR SELECT
  USING (true);

-- Policy: Authenticated users can insert their own scores
CREATE POLICY "Authenticated users can insert scores" ON public.scores
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');
