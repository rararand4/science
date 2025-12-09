-- 카드 게임 레이팅 테이블 생성
create table if not exists public.card_game_ratings (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null unique,
  rating integer not null default 1000,
  wins integer not null default 0,
  losses integer not null default 0,
  draws integer not null default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS 활성화
alter table public.card_game_ratings enable row level security;

-- 정책: 모든 사용자가 자신의 레이팅을 조회할 수 있음
create policy "Users can view their own ratings"
  on public.card_game_ratings for select
  using (auth.uid() = user_id);

-- 정책: 모든 사용자가 자신의 레이팅을 업데이트할 수 있음
create policy "Users can update their own ratings"
  on public.card_game_ratings for update
  using (auth.uid() = user_id);

-- 정책: 모든 사용자가 자신의 레이팅을 삽입할 수 있음
create policy "Users can insert their own ratings"
  on public.card_game_ratings for insert
  with check (auth.uid() = user_id);

-- 정책: 모든 인증된 사용자가 다른 사용자의 레이팅을 조회할 수 있음 (리더보드용)
create policy "Authenticated users can view all ratings"
  on public.card_game_ratings for select
  using (auth.role() = 'authenticated');

-- 인덱스 생성
create index if not exists card_game_ratings_user_id_idx on public.card_game_ratings(user_id);
create index if not exists card_game_ratings_rating_idx on public.card_game_ratings(rating desc);

-- 온라인 매칭 테이블
create table if not exists public.card_game_matches (
  id uuid default gen_random_uuid() primary key,
  player1_id uuid references auth.users(id) on delete cascade not null,
  player2_id uuid references auth.users(id) on delete cascade,
  status text not null check (status in ('waiting', 'playing', 'finished')),
  winner_id uuid references auth.users(id) on delete set null,
  player1_score integer not null default 0,
  player2_score integer not null default 0,
  board_state jsonb,
  current_turn uuid references auth.users(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS 활성화
alter table public.card_game_matches enable row level security;

-- 정책: 매치 참가자가 자신의 매치를 조회할 수 있음
create policy "Match participants can view their matches"
  on public.card_game_matches for select
  using (auth.uid() = player1_id or auth.uid() = player2_id or status = 'waiting');

-- 정책: 사용자가 새 매치를 생성할 수 있음
create policy "Users can create matches"
  on public.card_game_matches for insert
  with check (auth.uid() = player1_id);

-- 정책: 매치 참가자가 매치를 업데이트할 수 있음
create policy "Match participants can update matches"
  on public.card_game_matches for update
  using (auth.uid() = player1_id or auth.uid() = player2_id);

-- 인덱스 생성
create index if not exists card_game_matches_status_idx on public.card_game_matches(status);
create index if not exists card_game_matches_player1_idx on public.card_game_matches(player1_id);
create index if not exists card_game_matches_player2_idx on public.card_game_matches(player2_id);

-- 레이팅 업데이트 함수 (Elo 레이팅 시스템)
create or replace function update_card_game_rating(
  winner_id uuid,
  loser_id uuid
) returns void as $$
declare
  winner_rating integer;
  loser_rating integer;
  k_factor integer := 32;
  expected_winner float;
  expected_loser float;
  new_winner_rating integer;
  new_loser_rating integer;
begin
  -- 현재 레이팅 가져오기
  select rating into winner_rating from public.card_game_ratings where user_id = winner_id;
  select rating into loser_rating from public.card_game_ratings where user_id = loser_id;

  -- Elo 레이팅 계산
  expected_winner := 1.0 / (1.0 + power(10.0, (loser_rating - winner_rating) / 400.0));
  expected_loser := 1.0 / (1.0 + power(10.0, (winner_rating - loser_rating) / 400.0));

  new_winner_rating := winner_rating + round(k_factor * (1.0 - expected_winner));
  new_loser_rating := loser_rating + round(k_factor * (0.0 - expected_loser));

  -- 레이팅 업데이트
  update public.card_game_ratings 
  set rating = new_winner_rating, 
      wins = wins + 1,
      updated_at = now()
  where user_id = winner_id;

  update public.card_game_ratings 
  set rating = new_loser_rating, 
      losses = losses + 1,
      updated_at = now()
  where user_id = loser_id;
end;
$$ language plpgsql security definer;
