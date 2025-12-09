-- ============================================
-- 소셜 시스템 (팔로우, 친구, 채팅, 알림)
-- ============================================

-- 1. 팔로우 테이블 (단방향)
create table if not exists public.follows (
  id uuid default gen_random_uuid() primary key,
  follower_id uuid references auth.users(id) on delete cascade not null,
  following_id uuid references auth.users(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  
  -- 같은 사람을 중복으로 팔로우할 수 없음
  unique(follower_id, following_id),
  -- 자기 자신은 팔로우할 수 없음
  check (follower_id != following_id)
);

-- RLS 활성화
alter table public.follows enable row level security;

-- 정책: 모든 인증된 사용자가 팔로우 관계를 조회할 수 있음
create policy "Anyone can view follows"
  on public.follows for select
  using (auth.role() = 'authenticated');

-- 정책: 사용자가 다른 사람을 팔로우할 수 있음
create policy "Users can follow others"
  on public.follows for insert
  with check (auth.uid() = follower_id);

-- 정책: 사용자가 자신의 팔로우를 취소할 수 있음
create policy "Users can unfollow"
  on public.follows for delete
  using (auth.uid() = follower_id);

-- 인덱스 생성
create index if not exists follows_follower_idx on public.follows(follower_id);
create index if not exists follows_following_idx on public.follows(following_id);

-- ============================================
-- 2. 친구 관계 뷰 (서로 팔로우하면 친구)
-- ============================================
create or replace view public.friendships as
select 
  f1.follower_id as user_id,
  f1.following_id as friend_id,
  least(f1.created_at, f2.created_at) as friends_since
from public.follows f1
inner join public.follows f2 
  on f1.follower_id = f2.following_id 
  and f1.following_id = f2.follower_id;

-- ============================================
-- 3. 채팅 대화방 테이블
-- ============================================
create table if not exists public.chat_rooms (
  id uuid default gen_random_uuid() primary key,
  user1_id uuid references auth.users(id) on delete cascade not null,
  user2_id uuid references auth.users(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  
  -- 두 사용자 간 하나의 채팅방만 존재
  unique(user1_id, user2_id),
  -- user1_id가 항상 더 작도록 (정렬)
  check (user1_id < user2_id)
);

-- RLS 활성화
alter table public.chat_rooms enable row level security;

-- 정책: 채팅방 참가자만 조회 가능
create policy "Chat room participants can view"
  on public.chat_rooms for select
  using (auth.uid() = user1_id or auth.uid() = user2_id);

-- 정책: 친구끼리만 채팅방 생성 가능
create policy "Friends can create chat rooms"
  on public.chat_rooms for insert
  with check (
    exists (
      select 1 from public.friendships
      where (user_id = auth.uid() and friend_id = least(user1_id, user2_id))
         or (user_id = auth.uid() and friend_id = greatest(user1_id, user2_id))
    )
  );

-- 인덱스 생성
create index if not exists chat_rooms_user1_idx on public.chat_rooms(user1_id);
create index if not exists chat_rooms_user2_idx on public.chat_rooms(user2_id);

-- ============================================
-- 4. 채팅 메시지 테이블
-- ============================================
create table if not exists public.chat_messages (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references public.chat_rooms(id) on delete cascade not null,
  sender_id uuid references auth.users(id) on delete cascade not null,
  content text not null,
  is_read boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  
  check (length(content) > 0 and length(content) <= 2000)
);

-- RLS 활성화
alter table public.chat_messages enable row level security;

-- 정책: 채팅방 참가자만 메시지 조회 가능
create policy "Chat participants can view messages"
  on public.chat_messages for select
  using (
    exists (
      select 1 from public.chat_rooms
      where id = room_id 
        and (user1_id = auth.uid() or user2_id = auth.uid())
    )
  );

-- 정책: 채팅방 참가자만 메시지 전송 가능
create policy "Chat participants can send messages"
  on public.chat_messages for insert
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.chat_rooms
      where id = room_id 
        and (user1_id = auth.uid() or user2_id = auth.uid())
    )
  );

-- 정책: 메시지 읽음 상태 업데이트 (수신자만)
create policy "Recipients can mark messages as read"
  on public.chat_messages for update
  using (
    exists (
      select 1 from public.chat_rooms
      where id = room_id 
        and (user1_id = auth.uid() or user2_id = auth.uid())
        and sender_id != auth.uid()
    )
  );

-- 인덱스 생성
create index if not exists chat_messages_room_idx on public.chat_messages(room_id);
create index if not exists chat_messages_sender_idx on public.chat_messages(sender_id);
create index if not exists chat_messages_created_idx on public.chat_messages(created_at desc);

-- ============================================
-- 5. 알림 테이블
-- ============================================
create table if not exists public.notifications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  type text not null check (type in (
    'follow',           -- 누군가 나를 팔로우함
    'friend',           -- 친구가 됨 (서로 팔로우)
    'chat_message',     -- 새 채팅 메시지
    'game_invite',      -- 게임 초대
    'game_result',      -- 게임 결과
    'mention',          -- 댓글/게시글에서 멘션
    'like',             -- 좋아요
    'comment'           -- 댓글
  )),
  title text not null,
  message text not null,
  link text,            -- 클릭 시 이동할 링크
  from_user_id uuid references auth.users(id) on delete cascade,
  is_read boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS 활성화
alter table public.notifications enable row level security;

-- 정책: 사용자는 자신의 알림만 조회 가능
create policy "Users can view own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

-- 정책: 시스템이 알림 생성 가능
create policy "Authenticated users can create notifications"
  on public.notifications for insert
  with check (auth.role() = 'authenticated');

-- 정책: 사용자는 자신의 알림을 업데이트 가능 (읽음 처리)
create policy "Users can update own notifications"
  on public.notifications for update
  using (auth.uid() = user_id);

-- 정책: 사용자는 자신의 알림을 삭제 가능
create policy "Users can delete own notifications"
  on public.notifications for delete
  using (auth.uid() = user_id);

-- 인덱스 생성
create index if not exists notifications_user_idx on public.notifications(user_id);
create index if not exists notifications_is_read_idx on public.notifications(is_read);
create index if not exists notifications_created_idx on public.notifications(created_at desc);

-- ============================================
-- 6. 트리거: 팔로우 시 알림 생성
-- ============================================
create or replace function notify_on_follow()
returns trigger as $$
declare
  follower_name text;
begin
  -- 팔로워 이름 가져오기
  select display_name into follower_name
  from public.profiles
  where user_id = NEW.follower_id;

  -- 알림 생성
  insert into public.notifications (user_id, type, title, message, from_user_id, link)
  values (
    NEW.following_id,
    'follow',
    '새 팔로워',
    follower_name || '님이 회원님을 팔로우하기 시작했습니다.',
    NEW.follower_id,
    '/profile/' || NEW.follower_id
  );

  -- 서로 팔로우 확인 (친구 됨)
  if exists (
    select 1 from public.follows
    where follower_id = NEW.following_id 
      and following_id = NEW.follower_id
  ) then
    -- 친구 알림 생성 (양쪽 모두에게)
    insert into public.notifications (user_id, type, title, message, from_user_id, link)
    values 
      (NEW.follower_id, 'friend', '친구 추가', 
       follower_name || '님과 친구가 되었습니다!', 
       NEW.following_id, '/profile/' || NEW.following_id),
      (NEW.following_id, 'friend', '친구 추가',
       (select display_name from public.profiles where user_id = NEW.follower_id) || '님과 친구가 되었습니다!',
       NEW.follower_id, '/profile/' || NEW.follower_id);
  end if;

  return NEW;
end;
$$ language plpgsql security definer;

-- 트리거 생성
drop trigger if exists on_follow_created on public.follows;
create trigger on_follow_created
  after insert on public.follows
  for each row
  execute function notify_on_follow();

-- ============================================
-- 7. 트리거: 채팅 메시지 시 알림 생성
-- ============================================
create or replace function notify_on_chat_message()
returns trigger as $$
declare
  sender_name text;
  recipient_id uuid;
begin
  -- 발신자 이름 가져오기
  select display_name into sender_name
  from public.profiles
  where user_id = NEW.sender_id;

  -- 수신자 ID 찾기
  select case
    when user1_id = NEW.sender_id then user2_id
    else user1_id
  end into recipient_id
  from public.chat_rooms
  where id = NEW.room_id;

  -- 알림 생성
  insert into public.notifications (user_id, type, title, message, from_user_id, link)
  values (
    recipient_id,
    'chat_message',
    '새 메시지',
    sender_name || ': ' || 
    case 
      when length(NEW.content) > 50 then substring(NEW.content, 1, 50) || '...'
      else NEW.content
    end,
    NEW.sender_id,
    '/chat/' || NEW.room_id
  );

  return NEW;
end;
$$ language plpgsql security definer;

-- 트리거 생성
drop trigger if exists on_chat_message_created on public.chat_messages;
create trigger on_chat_message_created
  after insert on public.chat_messages
  for each row
  execute function notify_on_chat_message();

-- ============================================
-- 8. 트리거: 채팅방 updated_at 자동 업데이트
-- ============================================
create or replace function update_chat_room_timestamp()
returns trigger as $$
begin
  update public.chat_rooms
  set updated_at = now()
  where id = NEW.room_id;
  return NEW;
end;
$$ language plpgsql;

-- 트리거 생성
drop trigger if exists on_message_update_room on public.chat_messages;
create trigger on_message_update_room
  after insert on public.chat_messages
  for each row
  execute function update_chat_room_timestamp();

-- ============================================
-- 9. 유용한 함수들
-- ============================================

-- 채팅방 가져오기 또는 생성하기
create or replace function get_or_create_chat_room(
  other_user_id uuid
)
returns uuid as $$
declare
  room_id uuid;
  uid1 uuid;
  uid2 uuid;
begin
  -- user_id 정렬 (작은 것이 user1)
  uid1 := least(auth.uid(), other_user_id);
  uid2 := greatest(auth.uid(), other_user_id);

  -- 기존 채팅방 찾기
  select id into room_id
  from public.chat_rooms
  where user1_id = uid1 and user2_id = uid2;

  -- 없으면 생성
  if room_id is null then
    insert into public.chat_rooms (user1_id, user2_id)
    values (uid1, uid2)
    returning id into room_id;
  end if;

  return room_id;
end;
$$ language plpgsql security definer;

-- 읽지 않은 알림 개수
create or replace function get_unread_notification_count(
  p_user_id uuid
)
returns integer as $$
begin
  return (
    select count(*)::integer
    from public.notifications
    where user_id = p_user_id and is_read = false
  );
end;
$$ language plpgsql security definer;

-- 읽지 않은 메시지 개수
create or replace function get_unread_message_count(
  p_user_id uuid
)
returns integer as $$
begin
  return (
    select count(*)::integer
    from public.chat_messages cm
    inner join public.chat_rooms cr on cm.room_id = cr.id
    where (cr.user1_id = p_user_id or cr.user2_id = p_user_id)
      and cm.sender_id != p_user_id
      and cm.is_read = false
  );
end;
$$ language plpgsql security definer;

-- 팔로워 수 가져오기
create or replace function get_follower_count(p_user_id uuid)
returns integer as $$
begin
  return (
    select count(*)::integer
    from public.follows
    where following_id = p_user_id
  );
end;
$$ language plpgsql security invoker;

-- 팔로잉 수 가져오기
create or replace function get_following_count(p_user_id uuid)
returns integer as $$
begin
  return (
    select count(*)::integer
    from public.follows
    where follower_id = p_user_id
  );
end;
$$ language plpgsql security invoker;

-- 친구 수 가져오기
create or replace function get_friend_count(p_user_id uuid)
returns integer as $$
begin
  return (
    select count(*)::integer
    from public.friendships
    where user_id = p_user_id
  );
end;
$$ language plpgsql security invoker;

-- ============================================
-- 10. 알림 자동 삭제 (1주일 지난 알림)
-- ============================================
create or replace function delete_old_notifications()
returns void as $$
begin
  delete from public.notifications
  where created_at < now() - interval '7 days';
end;
$$ language plpgsql security definer;

-- 매일 자동 실행을 위한 pg_cron 설정 (Supabase에서 수동 설정 필요)
-- Dashboard > Database > Extensions > pg_cron 활성화 후
-- SQL Editor에서 실행:
-- select cron.schedule('delete-old-notifications', '0 2 * * *', 'select delete_old_notifications()');

-- 또는 수동으로 호출 가능:
-- select delete_old_notifications();
