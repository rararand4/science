-- ============================================
-- 소셜 시스템 테이블/뷰/함수 완전 삭제
-- ============================================

-- 트리거 삭제 (먼저)
drop trigger if exists on_follow_created on public.follows;
drop trigger if exists on_chat_message_created on public.chat_messages;
drop trigger if exists on_message_update_room on public.chat_messages;

-- 함수 삭제
drop function if exists notify_on_follow();
drop function if exists notify_on_chat_message();
drop function if exists update_chat_room_timestamp();
drop function if exists get_or_create_chat_room(uuid);
drop function if exists get_unread_notification_count(uuid);
drop function if exists get_unread_message_count(uuid);
drop function if exists get_follower_count(uuid);
drop function if exists get_following_count(uuid);
drop function if exists get_friend_count(uuid);

-- 테이블 삭제 (CASCADE로 의존성 함께 삭제)
drop table if exists public.chat_messages cascade;
drop table if exists public.chat_rooms cascade;
drop table if exists public.notifications cascade;
drop table if exists public.follows cascade;

-- 뷰 삭제 (CASCADE로 의존성 함께 삭제)
drop view if exists public.friendships cascade;
