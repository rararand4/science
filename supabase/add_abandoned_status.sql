-- ============================================
-- 카드 게임 매치 테이블에 abandoned 상태 추가
-- ============================================

-- status 제약 조건 제거 후 재생성
alter table public.card_game_matches 
drop constraint if exists card_game_matches_status_check;

alter table public.card_game_matches 
add constraint card_game_matches_status_check 
check (status in ('waiting', 'playing', 'finished', 'abandoned'));
