-- ============================================
-- 그룹 채팅 시스템 정리 (기존 것 삭제)
-- ============================================

-- 정책 먼저 삭제
drop policy if exists "Group chat participants can view rooms" on public.group_chat_rooms;
drop policy if exists "Authenticated users can create group chat rooms" on public.group_chat_rooms;
drop policy if exists "Room creator can update" on public.group_chat_rooms;

drop policy if exists "Participants can view other participants" on public.group_chat_participants;
drop policy if exists "Room admins can add participants" on public.group_chat_participants;
drop policy if exists "Participants can leave or admins can remove" on public.group_chat_participants;
drop policy if exists "Participants can leave" on public.group_chat_participants;

drop policy if exists "Participants can view messages" on public.group_chat_messages;
drop policy if exists "Participants can send messages" on public.group_chat_messages;
drop policy if exists "Users can delete own messages" on public.group_chat_messages;

-- 트리거 삭제
drop trigger if exists notify_group_chat_message_trigger on public.group_chat_messages;
drop trigger if exists update_group_chat_room_timestamp_trigger on public.group_chat_messages;

-- 함수 삭제
drop function if exists notify_group_chat_message();
drop function if exists update_group_chat_room_timestamp();
drop function if exists get_unread_group_messages_count(uuid, uuid);
drop function if exists get_user_group_chat_rooms(uuid);

-- 테이블 삭제 (CASCADE로 모든 종속 객체도 삭제)
drop table if exists public.group_chat_messages cascade;
drop table if exists public.group_chat_participants cascade;
drop table if exists public.group_chat_rooms cascade;
