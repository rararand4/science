# 소셜 시스템 (팔로우, 친구, 채팅, 알림)

## 📱 시스템 구조

### 1. 팔로우 시스템 (단방향)

- **인스타그램/트위터 스타일**
- 상대방 수락 없이 즉시 팔로우
- 팔로우 취소 가능

### 2. 친구 시스템 (양방향)

- **서로 팔로우 = 친구**
- A가 B를 팔로우하고, B도 A를 팔로우하면 자동으로 친구가 됨
- 친구끼리만 채팅 가능

### 3. 채팅 시스템

- **1:1 개인 채팅**
- 친구끼리만 채팅 가능
- 실시간 메시지 전송
- 읽음/안 읽음 상태

### 4. 알림 시스템

- **인스타그램 스타일 알림**
- 팔로우, 친구 추가, 채팅, 게임 등 모든 활동 알림
- 읽지 않은 알림 배지 표시

---

## 🗄️ 데이터베이스 테이블

### 1. `follows` - 팔로우 관계

```sql
- follower_id: 팔로우하는 사람
- following_id: 팔로우 받는 사람
- created_at: 팔로우 시작 시간
```

### 2. `friendships` (VIEW) - 친구 관계

```sql
- 서로 팔로우한 관계만 표시
- user_id: 사용자 ID
- friend_id: 친구 ID
- friends_since: 친구가 된 시간
```

### 3. `chat_rooms` - 채팅방

```sql
- user1_id: 사용자 1 (더 작은 ID)
- user2_id: 사용자 2 (더 큰 ID)
- created_at: 채팅방 생성 시간
- updated_at: 마지막 메시지 시간
```

### 4. `chat_messages` - 채팅 메시지

```sql
- room_id: 채팅방 ID
- sender_id: 발신자 ID
- content: 메시지 내용 (최대 2000자)
- is_read: 읽음 여부
- created_at: 메시지 전송 시간
```

### 5. `notifications` - 알림

```sql
- user_id: 알림 받는 사용자
- type: 알림 타입 (follow, friend, chat_message 등)
- title: 알림 제목
- message: 알림 내용
- from_user_id: 알림을 발생시킨 사용자
- link: 클릭 시 이동할 링크
- is_read: 읽음 여부
- created_at: 알림 생성 시간
```

---

## 🔄 자동 알림 시스템

### 자동으로 생성되는 알림:

1. **팔로우 알림** (`follow`)

   - A가 B를 팔로우 → B에게 알림
   - "A님이 회원님을 팔로우하기 시작했습니다."

2. **친구 알림** (`friend`)

   - A와 B가 서로 팔로우 → 양쪽 모두에게 알림
   - "A님과 친구가 되었습니다!"

3. **채팅 메시지 알림** (`chat_message`)
   - A가 B에게 메시지 전송 → B에게 알림
   - "A: 메시지 내용..." (50자 제한)

---

## 🎯 주요 기능

### 팔로우/언팔로우

```typescript
// 팔로우
await supabase
  .from("follows")
  .insert({ follower_id: myId, following_id: userId });

// 언팔로우
await supabase
  .from("follows")
  .delete()
  .eq("follower_id", myId)
  .eq("following_id", userId);
```

### 친구 목록 조회

```typescript
const { data: friends } = await supabase
  .from("friendships")
  .select(
    `
    friend_id,
    friends_since,
    profiles!friend_id(display_name, avatar_url)
  `
  )
  .eq("user_id", myId);
```

### 채팅방 가져오기/생성

```typescript
const { data: roomId } = await supabase.rpc("get_or_create_chat_room", {
  other_user_id: friendId,
});
```

### 메시지 전송

```typescript
await supabase.from("chat_messages").insert({
  room_id: roomId,
  sender_id: myId,
  content: message,
});
```

### 알림 조회

```typescript
const { data: notifications } = await supabase
  .from("notifications")
  .select("*")
  .eq("user_id", myId)
  .order("created_at", { ascending: false });
```

### 읽지 않은 알림 개수

```typescript
const { data: count } = await supabase.rpc("get_unread_notification_count", {
  p_user_id: myId,
});
```

---

## 🔔 알림 타입

| 타입           | 설명        | 예시                                      |
| -------------- | ----------- | ----------------------------------------- |
| `follow`       | 팔로우      | "A님이 회원님을 팔로우하기 시작했습니다." |
| `friend`       | 친구 추가   | "A님과 친구가 되었습니다!"                |
| `chat_message` | 채팅 메시지 | "A: 안녕하세요!"                          |
| `game_invite`  | 게임 초대   | "A님이 게임에 초대했습니다."              |
| `game_result`  | 게임 결과   | "A님과의 게임에서 승리했습니다!"          |
| `mention`      | 멘션        | "A님이 댓글에서 회원님을 언급했습니다."   |
| `like`         | 좋아요      | "A님이 회원님의 게시글을 좋아합니다."     |
| `comment`      | 댓글        | "A님이 댓글을 남겼습니다."                |

---

## 🚀 실시간 기능 (Supabase Realtime)

### 실시간 메시지 수신

```typescript
const channel = supabase
  .channel(`chat:${roomId}`)
  .on(
    "postgres_changes",
    {
      event: "INSERT",
      schema: "public",
      table: "chat_messages",
      filter: `room_id=eq.${roomId}`,
    },
    (payload) => {
      // 새 메시지 처리
      console.log("New message:", payload.new);
    }
  )
  .subscribe();
```

### 실시간 알림 수신

```typescript
const channel = supabase
  .channel(`notifications:${userId}`)
  .on(
    "postgres_changes",
    {
      event: "INSERT",
      schema: "public",
      table: "notifications",
      filter: `user_id=eq.${userId}`,
    },
    (payload) => {
      // 새 알림 처리
      console.log("New notification:", payload.new);
    }
  )
  .subscribe();
```

---

## 📊 통계 함수

### 팔로워 수

```typescript
const { data } = await supabase.rpc("get_follower_count", {
  p_user_id: userId,
});
```

### 팔로잉 수

```typescript
const { data } = await supabase.rpc("get_following_count", {
  p_user_id: userId,
});
```

### 친구 수

```typescript
const { data } = await supabase.rpc("get_friend_count", { p_user_id: userId });
```

### 읽지 않은 메시지 수

```typescript
const { data } = await supabase.rpc("get_unread_message_count", {
  p_user_id: userId,
});
```

---

## 🔐 보안 (RLS 정책)

### 팔로우

- ✅ 모든 인증된 사용자가 팔로우 관계 조회 가능
- ✅ 자신이 다른 사람을 팔로우 가능
- ✅ 자신의 팔로우만 취소 가능

### 채팅

- ✅ 친구끼리만 채팅방 생성 가능
- ✅ 채팅방 참가자만 메시지 조회/전송 가능
- ✅ 수신자만 메시지 읽음 처리 가능

### 알림

- ✅ 자신의 알림만 조회 가능
- ✅ 자신의 알림만 읽음 처리/삭제 가능

---

## 💡 UI 컴포넌트 제안

### 1. 프로필 페이지

- 팔로워/팔로잉 수 표시
- 팔로우/언팔로우 버튼
- 친구면 "메시지 보내기" 버튼 표시

### 2. 알림 페이지

- 읽지 않은 알림 배지
- 알림 목록 (최신순)
- 알림 클릭 시 해당 페이지로 이동

### 3. 채팅 목록 페이지

- 친구 목록
- 각 채팅방의 마지막 메시지 미리보기
- 읽지 않은 메시지 개수 배지

### 4. 채팅 페이지

- 실시간 메시지 송수신
- 읽음 표시
- 상대방 프로필 링크

---

## 🎨 예상 워크플로우

### 팔로우 → 친구 → 채팅

1. A가 B의 프로필 방문 → "팔로우" 버튼 클릭
2. B에게 알림: "A님이 회원님을 팔로우하기 시작했습니다."
3. B가 A의 프로필 방문 → "팔로우" 버튼 클릭
4. A와 B 양쪽에게 알림: "친구가 되었습니다!"
5. 이제 채팅 가능 - "메시지 보내기" 버튼 활성화
6. A가 B에게 메시지 전송
7. B에게 알림: "A: 안녕하세요!"
8. 실시간으로 채팅 가능

---

## ⚙️ Supabase 설정

### Realtime 활성화 필요 테이블:

- ✅ `follows` (팔로우 실시간 업데이트)
- ✅ `chat_messages` (실시간 채팅)
- ✅ `notifications` (실시간 알림)

### Database → Replication에서 활성화:

- `INSERT`, `UPDATE`, `DELETE` 모두 체크
