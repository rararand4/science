-- SQL to create a `typing_game_scores` table for typing game leaderboard
-- This table stores the best score per user for the element typing game

CREATE TABLE IF NOT EXISTS public.typing_game_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id),
  username text NOT NULL,
  score integer NOT NULL,
  level integer NOT NULL,
  max_combo integer NOT NULL,
  correct_answers integer NOT NULL,
  total_spawned integer NOT NULL,
  accuracy numeric NOT NULL,
  duration_ms integer NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  -- Ensure one record per user (best score)
  UNIQUE(user_id)
);

-- Index for fast leaderboard queries (score desc)
CREATE INDEX IF NOT EXISTS idx_typing_game_scores_score ON public.typing_game_scores (score DESC, created_at DESC);

-- Index for user lookup
CREATE INDEX IF NOT EXISTS idx_typing_game_scores_user_id ON public.typing_game_scores (user_id);

-- RLS policies
ALTER TABLE public.typing_game_scores ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read the leaderboard
CREATE POLICY "Anyone can view typing game scores" ON public.typing_game_scores
  FOR SELECT USING (true);

-- Allow authenticated users to insert their own score
CREATE POLICY "Users can insert own typing game score" ON public.typing_game_scores
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Allow users to update only their own score (if new score is better)
CREATE POLICY "Users can update own typing game score" ON public.typing_game_scores
  FOR UPDATE USING (auth.uid() = user_id);

-- Function to update or insert best score
CREATE OR REPLACE FUNCTION upsert_typing_game_score(
  p_user_id uuid,
  p_username text,
  p_score integer,
  p_level integer,
  p_max_combo integer,
  p_correct_answers integer,
  p_total_spawned integer,
  p_accuracy numeric,
  p_duration_ms integer
)
RETURNS void AS $$
BEGIN
  INSERT INTO public.typing_game_scores (
    user_id, username, score, level, max_combo, 
    correct_answers, total_spawned, accuracy, duration_ms
  )
  VALUES (
    p_user_id, p_username, p_score, p_level, p_max_combo,
    p_correct_answers, p_total_spawned, p_accuracy, p_duration_ms
  )
  ON CONFLICT (user_id) 
  DO UPDATE SET
    score = GREATEST(typing_game_scores.score, p_score),
    level = CASE WHEN p_score > typing_game_scores.score THEN p_level ELSE typing_game_scores.level END,
    max_combo = CASE WHEN p_score > typing_game_scores.score THEN p_max_combo ELSE typing_game_scores.max_combo END,
    correct_answers = CASE WHEN p_score > typing_game_scores.score THEN p_correct_answers ELSE typing_game_scores.correct_answers END,
    total_spawned = CASE WHEN p_score > typing_game_scores.score THEN p_total_spawned ELSE typing_game_scores.total_spawned END,
    accuracy = CASE WHEN p_score > typing_game_scores.score THEN p_accuracy ELSE typing_game_scores.accuracy END,
    duration_ms = CASE WHEN p_score > typing_game_scores.score THEN p_duration_ms ELSE typing_game_scores.duration_ms END,
    username = p_username,
    updated_at = now()
  WHERE p_score > typing_game_scores.score;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
