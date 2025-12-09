-- Q&A System Tables (콴다 스타일)

-- 1. Questions table (질문)
CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  subject TEXT, -- 과목 (화학, 물리 등)
  is_solved BOOLEAN DEFAULT false, -- 해결 여부
  accepted_answer_id UUID, -- 채택된 답변 ID
  view_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Question Images table (질문 이미지)
CREATE TABLE IF NOT EXISTS public.question_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID REFERENCES public.questions(id) ON DELETE CASCADE NOT NULL,
  image_url TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Answers table (답변)
CREATE TABLE IF NOT EXISTS public.answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID REFERENCES public.questions(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  is_accepted BOOLEAN DEFAULT false, -- 채택 여부
  like_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Answer Likes table (답변 좋아요)
CREATE TABLE IF NOT EXISTS public.answer_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  answer_id UUID REFERENCES public.answers(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(answer_id, user_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_questions_user_id ON public.questions(user_id);
CREATE INDEX IF NOT EXISTS idx_questions_created_at ON public.questions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_questions_is_solved ON public.questions(is_solved);
CREATE INDEX IF NOT EXISTS idx_question_images_question_id ON public.question_images(question_id);
CREATE INDEX IF NOT EXISTS idx_answers_question_id ON public.answers(question_id);
CREATE INDEX IF NOT EXISTS idx_answers_user_id ON public.answers(user_id);
CREATE INDEX IF NOT EXISTS idx_answer_likes_answer_id ON public.answer_likes(answer_id);
CREATE INDEX IF NOT EXISTS idx_answer_likes_user_id ON public.answer_likes(user_id);

-- Enable RLS
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answer_likes ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Anyone can view questions" ON public.questions;
DROP POLICY IF EXISTS "Authenticated users can create questions" ON public.questions;
DROP POLICY IF EXISTS "Users can update own questions" ON public.questions;
DROP POLICY IF EXISTS "Users can delete own questions" ON public.questions;

DROP POLICY IF EXISTS "Anyone can view question images" ON public.question_images;
DROP POLICY IF EXISTS "Users can insert question images" ON public.question_images;
DROP POLICY IF EXISTS "Users can delete own question images" ON public.question_images;

DROP POLICY IF EXISTS "Anyone can view answers" ON public.answers;
DROP POLICY IF EXISTS "Authenticated users can create answers" ON public.answers;
DROP POLICY IF EXISTS "Users can update own answers" ON public.answers;
DROP POLICY IF EXISTS "Users can delete own answers" ON public.answers;

DROP POLICY IF EXISTS "Authenticated users can like answers" ON public.answer_likes;
DROP POLICY IF EXISTS "Users can unlike answers" ON public.answer_likes;
DROP POLICY IF EXISTS "Anyone can view likes" ON public.answer_likes;

-- Questions policies
CREATE POLICY "Anyone can view questions" ON public.questions
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create questions" ON public.questions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own questions" ON public.questions
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Question owner can mark as solved" ON public.questions
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own questions" ON public.questions
  FOR DELETE USING (auth.uid() = user_id);

-- Question Images policies
CREATE POLICY "Anyone can view question images" ON public.question_images
  FOR SELECT USING (true);

CREATE POLICY "Users can insert question images" ON public.question_images
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.questions
      WHERE questions.id = question_images.question_id
      AND questions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own question images" ON public.question_images
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.questions
      WHERE questions.id = question_images.question_id
      AND questions.user_id = auth.uid()
    )
  );

-- Answers policies
CREATE POLICY "Anyone can view answers" ON public.answers
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create answers" ON public.answers
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own answers" ON public.answers
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own answers" ON public.answers
  FOR DELETE USING (auth.uid() = user_id);

-- Answer Likes policies
CREATE POLICY "Authenticated users can like answers" ON public.answer_likes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unlike answers" ON public.answer_likes
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Anyone can view likes" ON public.answer_likes
  FOR SELECT USING (true);

-- Trigger to update answer like_count
CREATE OR REPLACE FUNCTION update_answer_like_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.answers
    SET like_count = like_count + 1
    WHERE id = NEW.answer_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.answers
    SET like_count = like_count - 1
    WHERE id = OLD.answer_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS answer_likes_count_trigger ON public.answer_likes;
CREATE TRIGGER answer_likes_count_trigger
  AFTER INSERT OR DELETE ON public.answer_likes
  FOR EACH ROW
  EXECUTE FUNCTION update_answer_like_count();

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION update_qna_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS questions_updated_at_trigger ON public.questions;
CREATE TRIGGER questions_updated_at_trigger
  BEFORE UPDATE ON public.questions
  FOR EACH ROW
  EXECUTE FUNCTION update_qna_updated_at();

DROP TRIGGER IF EXISTS answers_updated_at_trigger ON public.answers;
CREATE TRIGGER answers_updated_at_trigger
  BEFORE UPDATE ON public.answers
  FOR EACH ROW
  EXECUTE FUNCTION update_qna_updated_at();

-- Function to increment view count
CREATE OR REPLACE FUNCTION increment_question_view(question_uuid UUID)
RETURNS void AS $$
BEGIN
  UPDATE public.questions
  SET view_count = view_count + 1
  WHERE id = question_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to accept answer (mark as solved)
CREATE OR REPLACE FUNCTION accept_answer(p_question_id UUID, p_answer_id UUID)
RETURNS void AS $$
DECLARE
  v_question_owner UUID;
BEGIN
  -- Get question owner
  SELECT user_id INTO v_question_owner
  FROM public.questions
  WHERE id = p_question_id;
  
  -- Check if caller is question owner
  IF v_question_owner = auth.uid() THEN
    -- Unmark previous accepted answer if exists
    UPDATE public.answers
    SET is_accepted = false
    WHERE question_id = p_question_id AND is_accepted = true;
    
    -- Mark new answer as accepted
    UPDATE public.answers
    SET is_accepted = true
    WHERE id = p_answer_id;
    
    -- Update question
    UPDATE public.questions
    SET is_solved = true, accepted_answer_id = p_answer_id
    WHERE id = p_question_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
