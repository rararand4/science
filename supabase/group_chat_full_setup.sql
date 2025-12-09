-- ============================================
-- 그룹 채팅 시스템 - 완전 재설치 스크립트
-- (cleanup + 새로 생성을 한 번에 실행)
-- ============================================

-- ============================================
-- STEP 1: 기존 것 완전 삭제
-- ============================================

-- 정책 먼저 삭제
drop policy if exists "Group chat participants can view rooms" on public.group_chat_rooms;
drop policy if exists "Users can view rooms they created or participate in" on public.group_chat_rooms;
drop policy if exists "Authenticated users can create group chat rooms" on public.group_chat_rooms;
drop policy if exists "Authenticated users can create rooms" on public.group_chat_rooms;
drop policy if exists "Room creator can update" on public.group_chat_rooms;
drop policy if exists "Room creator can delete" on public.group_chat_rooms;
drop policy if exists "Allow all authenticated users - rooms" on public.group_chat_rooms;

drop policy if exists "Participants can view other participants" on public.group_chat_participants;
drop policy if exists "Anyone can view participants" on public.group_chat_participants;
drop policy if exists "Authenticated users can view participants" on public.group_chat_participants;
drop policy if exists "Room admins can add participants" on public.group_chat_participants;
drop policy if exists "Room creator can add participants" on public.group_chat_participants;
drop policy if exists "Participants can update their own data" on public.group_chat_participants;
drop policy if exists "Users can update their own participant data" on public.group_chat_participants;
drop policy if exists "Participants can leave or admins can remove" on public.group_chat_participants;
drop policy if exists "Participants can leave" on public.group_chat_participants;
drop policy if exists "Users can leave rooms" on public.group_chat_participants;
drop policy if exists "Allow all authenticated users - participants" on public.group_chat_participants;

drop policy if exists "Participants can view messages" on public.group_chat_messages;
drop policy if exists "Participants can send messages" on public.group_chat_messages;
drop policy if exists "Users can delete own messages" on public.group_chat_messages;
drop policy if exists "Allow all authenticated users - messages" on public.group_chat_messages;

-- 트리거 삭제
drop trigger if exists notify_group_chat_message_trigger on public.group_chat_messages;
drop trigger if exists update_group_chat_room_timestamp_trigger on public.group_chat_messages;

-- 함수 삭제
drop function if exists notify_group_chat_message();
drop function if exists update_group_chat_room_timestamp();
drop function if exists get_unread_group_messages_count(uuid, uuid);
drop function if exists get_user_group_chat_rooms(uuid);

-- 테이블 삭제
drop table if exists public.group_chat_messages cascade;
drop table if exists public.group_chat_participants cascade;
drop table if exists public.group_chat_rooms cascade;

-- ============================================
-- STEP 2: 새로 생성
-- ============================================

-- 1. 그룹 채팅방 테이블
create table public.group_chat_rooms (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  description text,
  avatar_url text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  is_active boolean default true
);

create index group_chat_rooms_created_by_idx on public.group_chat_rooms(created_by);
create index group_chat_rooms_updated_at_idx on public.group_chat_rooms(updated_at);

-- 2. 그룹 채팅방 참가자 테이블
create table public.group_chat_participants (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references public.group_chat_rooms(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  role text default 'member' check (role in ('admin', 'member')),
  joined_at timestamp with time zone default timezone('utc'::text, now()) not null,
  last_read_at timestamp with time zone default timezone('utc'::text, now()),
  unique(room_id, user_id)
);

create index group_chat_participants_room_idx on public.group_chat_participants(room_id);
create index group_chat_participants_user_idx on public.group_chat_participants(user_id);

-- 3. 그룹 채팅 메시지 테이블
create table public.group_chat_messages (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references public.group_chat_rooms(id) on delete cascade not null,
  sender_id uuid references auth.users(id) on delete set null,
  content text not null,
  message_type text default 'text' check (message_type in ('text', 'system', 'image')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index group_chat_messages_room_idx on public.group_chat_messages(room_id);
create index group_chat_messages_sender_idx on public.group_chat_messages(sender_id);
create index group_chat_messages_created_at_idx on public.group_chat_messages(created_at);

-- ============================================
-- STEP 3: RLS 정책 설정
-- ============================================

-- group_chat_rooms RLS
alter table public.group_chat_rooms enable row level security;

-- SELECT: 생성자 또는 참가자만 조회 가능
create policy "Users can view rooms they created or participate in"
  on public.group_chat_rooms for select
  using (
    auth.uid() = created_by
    or
    exists (
      select 1 from public.group_chat_participants
      where room_id = id and user_id = auth.uid()
    )
  );

-- INSERT: 인증된 사용자는 자기가 생성자인 방만 생성 가능
create policy "Authenticated users can create rooms"
  on public.group_chat_rooms for insert
  with check (auth.uid() = created_by);

-- UPDATE: 생성자만 수정 가능
create policy "Room creator can update"
  on public.group_chat_rooms for update
  using (auth.uid() = created_by);

-- DELETE: 생성자만 삭제 가능
create policy "Room creator can delete"
  on public.group_chat_rooms for delete
  using (auth.uid() = created_by);

-- group_chat_participants RLS
alter table public.group_chat_participants enable row level security;

-- SELECT: 모든 인증된 사용자가 조회 가능 (친구 추가 위해 필요)
create policy "Authenticated users can view participants"
  on public.group_chat_participants for select
  using (auth.role() = 'authenticated');

-- INSERT: 방 생성자만 참가자 추가 가능
create policy "Room creator can add participants"
  on public.group_chat_participants for insert
  with check (
    exists (
      select 1 from public.group_chat_rooms
      where id = room_id and created_by = auth.uid()
    )
  );

-- UPDATE: 본인 데이터만 수정 가능 (last_read_at 업데이트용)
create policy "Users can update their own participant data"
  on public.group_chat_participants for update
  using (auth.uid() = user_id);

-- DELETE: 본인만 나갈 수 있음
create policy "Users can leave rooms"
  on public.group_chat_participants for delete
  using (auth.uid() = user_id);

-- group_chat_messages RLS
alter table public.group_chat_messages enable row level security;

create policy "Participants can view messages"
  on public.group_chat_messages for select
  using (
    exists (
      select 1 from public.group_chat_participants
      where room_id = group_chat_messages.room_id and user_id = auth.uid()
    )
  );

create policy "Participants can send messages"
  on public.group_chat_messages for insert
  with check (
    sender_id = auth.uid()
    and
    exists (
      select 1 from public.group_chat_participants
      where room_id = group_chat_messages.room_id and user_id = auth.uid()
    )
  );

create policy "Users can delete own messages"
  on public.group_chat_messages for delete
  using (auth.uid() = sender_id);

-- ============================================
-- STEP 4: 트리거 함수들
-- ============================================

-- 채팅방 업데이트 시간 갱신
create or replace function update_group_chat_room_timestamp()
returns trigger as $$
begin
  update public.group_chat_rooms
  set updated_at = now()
  where id = new.room_id;
  return new;
end;
$$ language plpgsql;

create trigger update_group_chat_room_timestamp_trigger
  after insert on public.group_chat_messages
  for each row
  execute function update_group_chat_room_timestamp();

-- 그룹 채팅 알림
create or replace function notify_group_chat_message()
returns trigger as $$
declare
  participant_record record;
  sender_name text;
  room_name text;
begin
  select display_name into sender_name
  from public.profiles
  where user_id = new.sender_id;

  select name into room_name
  from public.group_chat_rooms
  where id = new.room_id;

  for participant_record in
    select user_id from public.group_chat_participants
    where room_id = new.room_id and user_id != new.sender_id
  loop
    insert into public.notifications (user_id, type, title, message, from_user_id, link)
    values (
      participant_record.user_id,
      'chat_message',
      '새 그룹 메시지',
      sender_name || '님이 ' || room_name || '에 메시지를 보냈습니다',
      new.sender_id,
      '/community?tab=groups&room=' || new.room_id::text
    );
  end loop;

  return new;
end;
$$ language plpgsql;

create trigger notify_group_chat_message_trigger
  after insert on public.group_chat_messages
  for each row
  execute function notify_group_chat_message();

-- ============================================
-- STEP 5: 유틸리티 함수들
-- ============================================

-- 읽지 않은 그룹 메시지 개수
create or replace function get_unread_group_messages_count(p_user_id uuid, p_room_id uuid)
returns integer as $$
begin
  return (
    select count(*)
    from public.group_chat_messages gcm
    left join public.group_chat_participants gcp on gcp.room_id = gcm.room_id and gcp.user_id = p_user_id
    where gcm.room_id = p_room_id
      and gcm.sender_id != p_user_id
      and gcm.created_at > coalesce(gcp.last_read_at, '1970-01-01'::timestamp)
  )::integer;
end;
$$ language plpgsql;

-- 사용자의 그룹 채팅방 목록
create or replace function get_user_group_chat_rooms(p_user_id uuid)
returns table (
  room_id uuid,
  room_name text,
  room_description text,
  room_avatar_url text,
  participant_count bigint,
  last_message text,
  last_message_at timestamp with time zone,
  unread_count integer
) as $$
begin  return query
  select 
    gcr.id as room_id,
    gcr.name as room_name,
    gcr.description as room_description,
    gcr.avatar_url as room_avatar_url,
    (select count(*) from public.group_chat_participants where group_chat_participants.room_id = gcr.id) as participant_count,
    (select content from public.group_chat_messages where group_chat_messages.room_id = gcr.id order by created_at desc limit 1) as last_message,
    (select created_at from public.group_chat_messages where group_chat_messages.room_id = gcr.id order by created_at desc limit 1) as last_message_at,
    get_unread_group_messages_count(p_user_id, gcr.id) as unread_count
  from public.group_chat_rooms gcr
  inner join public.group_chat_participants gcp on gcp.room_id = gcr.id
  where gcp.user_id = p_user_id and gcr.is_active = true
  order by gcr.updated_at desc;
end;
$$ language plpgsql;
