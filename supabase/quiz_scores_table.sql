-- 퀴즈 점수 테이블 생성
create table if not exists public.quiz_scores (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  score integer not null,
  total_questions integer not null,
  quiz_type text not null check (quiz_type in ('practice', 'mock-exam')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS (Row Level Security) 활성화
alter table public.quiz_scores enable row level security;

-- 정책: 모든 사용자가 자신의 점수를 조회할 수 있음
create policy "Users can view their own quiz scores"
  on public.quiz_scores for select
  using (auth.uid() = user_id);

-- 정책: 모든 사용자가 점수를 삽입할 수 있음
create policy "Users can insert their own quiz scores"
  on public.quiz_scores for insert
  with check (auth.uid() = user_id);

-- 정책: 모든 인증된 사용자가 다른 사용자의 점수를 조회할 수 있음 (리더보드용)
create policy "Authenticated users can view all quiz scores"
  on public.quiz_scores for select
  using (auth.role() = 'authenticated');

-- 인덱스 생성 (성능 향상)
create index if not exists quiz_scores_user_id_idx on public.quiz_scores(user_id);
create index if not exists quiz_scores_created_at_idx on public.quiz_scores(created_at desc);
create index if not exists quiz_scores_score_idx on public.quiz_scores(score desc);
create index if not exists quiz_scores_quiz_type_idx on public.quiz_scores(quiz_type);

-- 뷰 생성: 사용자별 최고 점수
create or replace view public.quiz_leaderboard as
select 
  qs.user_id,
  p.display_name,
  p.username,
  p.avatar_url,
  max(qs.score) as best_score,
  qs.total_questions,
  qs.quiz_type,
  max(qs.created_at) as last_played
from public.quiz_scores qs
left join public.profiles p on qs.user_id = p.user_id
group by qs.user_id, p.display_name, p.username, p.avatar_url, qs.total_questions, qs.quiz_type
order by best_score desc;
