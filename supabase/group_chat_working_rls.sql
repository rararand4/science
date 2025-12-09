-- ============================================
-- 그룹 채팅 시스템 - 작동하는 RLS 정책
-- (보안 유지 + 실제 작동 보장)
-- ============================================

-- 기존 정책 삭제
drop policy if exists "Group chat participants can view rooms" on public.group_chat_rooms;
drop policy if exists "Users can view rooms they created or participate in" on public.group_chat_rooms;
drop policy if exists "Authenticated users can create group chat rooms" on public.group_chat_rooms;
drop policy if exists "Room creator can update" on public.group_chat_rooms;
drop policy if exists "Allow all authenticated users - rooms" on public.group_chat_rooms;

drop policy if exists "Participants can view other participants" on public.group_chat_participants;
drop policy if exists "Anyone can view participants" on public.group_chat_participants;
drop policy if exists "Room admins can add participants" on public.group_chat_participants;
drop policy if exists "Participants can update their own data" on public.group_chat_participants;
drop policy if exists "Participants can leave" on public.group_chat_participants;
drop policy if exists "Allow all authenticated users - participants" on public.group_chat_participants;

drop policy if exists "Participants can view messages" on public.group_chat_messages;
drop policy if exists "Participants can send messages" on public.group_chat_messages;
drop policy if exists "Users can delete own messages" on public.group_chat_messages;
drop policy if exists "Allow all authenticated users - messages" on public.group_chat_messages;

-- ============================================
-- group_chat_rooms 정책
-- ============================================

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

-- ============================================
-- group_chat_participants 정책
-- ============================================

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

-- ============================================
-- group_chat_messages 정책
-- ============================================

-- SELECT: 참가자만 메시지 조회 가능
create policy "Participants can view messages"
  on public.group_chat_messages for select
  using (
    exists (
      select 1 from public.group_chat_participants
      where room_id = group_chat_messages.room_id and user_id = auth.uid()
    )
  );

-- INSERT: 참가자만 메시지 전송 가능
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

-- DELETE: 본인 메시지만 삭제 가능
create policy "Users can delete own messages"
  on public.group_chat_messages for delete
  using (auth.uid() = sender_id);
