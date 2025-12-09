-- ============================================
-- 그룹 채팅 시스템
-- ============================================

-- 1. 그룹 채팅방 테이블
create table if not exists public.group_chat_rooms (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  description text,
  avatar_url text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  is_active boolean default true
);

-- 인덱스
create index if not exists group_chat_rooms_created_by_idx on public.group_chat_rooms(created_by);
create index if not exists group_chat_rooms_updated_at_idx on public.group_chat_rooms(updated_at);

-- ============================================
-- 2. 그룹 채팅방 참가자 테이블
-- ============================================
create table if not exists public.group_chat_participants (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references public.group_chat_rooms(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  role text default 'member' check (role in ('admin', 'member')),
  joined_at timestamp with time zone default timezone('utc'::text, now()) not null,
  last_read_at timestamp with time zone default timezone('utc'::text, now()),
  
  -- 한 사용자는 같은 방에 한 번만 참가 가능
  unique(room_id, user_id)
);

-- 인덱스
create index if not exists group_chat_participants_room_idx on public.group_chat_participants(room_id);
create index if not exists group_chat_participants_user_idx on public.group_chat_participants(user_id);

-- ============================================
-- 3. 그룹 채팅 메시지 테이블
-- ============================================
create table if not exists public.group_chat_messages (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references public.group_chat_rooms(id) on delete cascade not null,
  sender_id uuid references auth.users(id) on delete set null,
  content text not null,
  message_type text default 'text' check (message_type in ('text', 'system', 'image')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 인덱스
create index if not exists group_chat_messages_room_idx on public.group_chat_messages(room_id);
create index if not exists group_chat_messages_sender_idx on public.group_chat_messages(sender_id);
create index if not exists group_chat_messages_created_at_idx on public.group_chat_messages(created_at);

-- ============================================
-- 4. RLS 정책 설정 (테이블 생성 후)
-- ============================================

-- group_chat_rooms RLS
alter table public.group_chat_rooms enable row level security;

-- 정책: 참가자만 채팅방 조회 가능
create policy "Group chat participants can view rooms"
  on public.group_chat_rooms for select
  using (
    exists (
      select 1 from public.group_chat_participants
      where room_id = id and user_id = auth.uid()
    )
  );

-- 정책: 인증된 사용자는 채팅방 생성 가능
create policy "Authenticated users can create group chat rooms"
  on public.group_chat_rooms for insert
  with check (auth.role() = 'authenticated');

-- 정책: 생성자만 채팅방 수정 가능
create policy "Room creator can update"
  on public.group_chat_rooms for update
  using (auth.uid() = created_by);

-- group_chat_participants RLS
alter table public.group_chat_participants enable row level security;

-- 정책: 참가자 목록은 같은 방 참가자만 조회 가능
create policy "Participants can view other participants"
  on public.group_chat_participants for select
  using (true);  -- 일단 모든 인증된 사용자가 볼 수 있도록

-- 정책: 방 생성자 또는 관리자는 참가자 추가 가능
create policy "Room admins can add participants"
  on public.group_chat_participants for insert
  with check (
    exists (
      select 1 from public.group_chat_rooms
      where id = room_id and created_by = auth.uid()
    )
  );

-- 정책: 참가자 본인만 나갈 수 있음
create policy "Participants can leave"
  on public.group_chat_participants for delete
  using (auth.uid() = user_id);

-- group_chat_messages RLS
alter table public.group_chat_messages enable row level security;

-- 정책: 참가자만 메시지 조회 가능
create policy "Participants can view messages"
  on public.group_chat_messages for select
  using (
    exists (
      select 1 from public.group_chat_participants
      where room_id = group_chat_messages.room_id and user_id = auth.uid()
    )
  );

-- 정책: 참가자만 메시지 전송 가능
create policy "Participants can send messages"
  on public.group_chat_messages for insert
  with check (
    auth.uid() = sender_id
    and
    exists (
      select 1 from public.group_chat_participants
      where room_id = group_chat_messages.room_id and user_id = auth.uid()
    )
  );

-- 정책: 본인 메시지만 삭제 가능
create policy "Users can delete own messages"
  on public.group_chat_messages for delete
  using (auth.uid() = sender_id);

-- ============================================
-- 5. 트리거: 채팅방 업데이트 시간 갱신
-- ============================================
create or replace function update_group_chat_room_timestamp()
returns trigger as $$
begin
  update public.group_chat_rooms
  set updated_at = now()
  where id = new.room_id;
  return new;
end;
$$ language plpgsql;

drop trigger if exists update_group_chat_room_timestamp_trigger on public.group_chat_messages;
create trigger update_group_chat_room_timestamp_trigger
  after insert on public.group_chat_messages
  for each row
  execute function update_group_chat_room_timestamp();

-- ============================================
-- 6. 트리거: 그룹 채팅 알림
-- ============================================
create or replace function notify_group_chat_message()
returns trigger as $$
declare
  participant_record record;
  sender_name text;
  room_name text;
begin
  -- 발신자 이름 가져오기
  select display_name into sender_name
  from public.profiles
  where user_id = new.sender_id;

  -- 채팅방 이름 가져오기
  select name into room_name
  from public.group_chat_rooms
  where id = new.room_id;

  -- 같은 방의 다른 참가자들에게 알림
  for participant_record in
    select user_id from public.group_chat_participants
    where room_id = new.room_id and user_id != new.sender_id
  loop
    insert into public.notifications (user_id, type, title, message, from_user_id, related_id)
    values (
      participant_record.user_id,
      'group_chat_message',
      '새 그룹 메시지',
      sender_name || '님이 ' || room_name || '에 메시지를 보냈습니다',
      new.sender_id,
      new.room_id::text
    );
  end loop;

  return new;
end;
$$ language plpgsql;

drop trigger if exists notify_group_chat_message_trigger on public.group_chat_messages;
create trigger notify_group_chat_message_trigger
  after insert on public.group_chat_messages
  for each row
  execute function notify_group_chat_message();

-- ============================================
-- 7. 유틸리티 함수들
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

-- 사용자의 그룹 채팅방 목록 (마지막 메시지 포함)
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
begin
  return query
  select 
    gcr.id as room_id,
    gcr.name as room_name,
    gcr.description as room_description,
    gcr.avatar_url as room_avatar_url,
    (select count(*) from public.group_chat_participants where room_id = gcr.id) as participant_count,
    (select content from public.group_chat_messages where room_id = gcr.id order by created_at desc limit 1) as last_message,
    (select created_at from public.group_chat_messages where room_id = gcr.id order by created_at desc limit 1) as last_message_at,
    get_unread_group_messages_count(p_user_id, gcr.id) as unread_count
  from public.group_chat_rooms gcr
  inner join public.group_chat_participants gcp on gcp.room_id = gcr.id
  where gcp.user_id = p_user_id and gcr.is_active = true
  order by gcr.updated_at desc;
end;
$$ language plpgsql;
