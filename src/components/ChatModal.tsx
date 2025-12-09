import React, { useState, useEffect, useRef } from "react";
import { X, Send, MoreVertical, Trash2, MessageCircle } from "lucide-react";
import { supabase } from "../utils/supabase";

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: any;
  otherUser: {
    user_id: string;
    display_name: string;
    avatar_url?: string;
    username?: string;
  };
}

interface ChatMessage {
  id: string;
  room_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

interface ChatRoom {
  id: string;
  user1_id: string;
  user2_id: string;
  created_at: string;
  updated_at: string;
}

export function ChatModal({
  isOpen,
  onClose,
  currentUser,
  otherUser,
}: ChatModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [roomId, setRoomId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [showMenu, setShowMenu] = useState(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen && currentUser && otherUser) {
      initializeChat();
    }
  }, [isOpen, currentUser, otherUser]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (!roomId || !currentUser) return;

    console.log("🔌 Setting up realtime subscription for room:", roomId);

    // 실시간 메시지 구독
    const channel = supabase
      .channel(`chat_room_${roomId}`, {
        config: {
          broadcast: { self: true },
        },
      })
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "chat_messages",
          filter: `room_id=eq.${roomId}`,
        },
        (payload: any) => {
          console.log("💬 New message received:", payload);

          // 중복 메시지 방지
          setMessages((prev) => {
            const exists = prev.some((m) => m.id === payload.new.id);
            if (exists) {
              console.log("⚠️ Duplicate message, skipping");
              return prev;
            }
            return [...prev, payload.new as ChatMessage];
          });

          // 상대방이 보낸 메시지면 읽음 처리
          if (payload.new.sender_id !== currentUser.id) {
            markMessageAsRead(payload.new.id);
          }
        }
      )
      .subscribe((status: any) => {
        console.log("📡 Subscription status:", status);
      });

    return () => {
      console.log("🔌 Cleaning up subscription for room:", roomId);
      supabase.removeChannel(channel);
    };
  }, [roomId, currentUser]);

  const initializeChat = async () => {
    try {
      setLoading(true);

      // 채팅방 찾기 또는 생성
      const room = await findOrCreateChatRoom();
      if (!room) {
        console.error("Failed to create or find chat room");
        return;
      }

      setRoomId(room.id);

      // 기존 메시지 불러오기
      const { data: messagesData, error } = await supabase
        .from("chat_messages")
        .select("*")
        .eq("room_id", room.id)
        .order("created_at", { ascending: true });

      if (error) {
        console.error("Error loading messages:", error);
        return;
      }

      setMessages(messagesData || []);

      // 읽지 않은 메시지 읽음 처리
      const unreadMessages = messagesData?.filter(
        (msg: any) => msg.sender_id !== currentUser.id && !msg.is_read
      );

      if (unreadMessages && unreadMessages.length > 0) {
        await supabase
          .from("chat_messages")
          .update({ is_read: true })
          .in(
            "id",
            unreadMessages.map((msg: any) => msg.id)
          );
      }
    } catch (error) {
      console.error("Error initializing chat:", error);
    } finally {
      setLoading(false);
    }
  };

  const findOrCreateChatRoom = async (): Promise<ChatRoom | null> => {
    try {
      // user1_id < user2_id 순서로 정렬
      const [user1, user2] =
        currentUser.id < otherUser.user_id
          ? [currentUser.id, otherUser.user_id]
          : [otherUser.user_id, currentUser.id];

      // 기존 채팅방 찾기
      const { data: existingRoom } = await supabase
        .from("chat_rooms")
        .select("*")
        .eq("user1_id", user1)
        .eq("user2_id", user2)
        .single();

      if (existingRoom) {
        return existingRoom;
      }

      // 새 채팅방 생성
      const { data: newRoom, error } = await supabase
        .from("chat_rooms")
        .insert({
          user1_id: user1,
          user2_id: user2,
        })
        .select()
        .single();

      if (error) {
        console.error("Error creating chat room:", error);
        return null;
      }

      return newRoom;
    } catch (error) {
      console.error("Error in findOrCreateChatRoom:", error);
      return null;
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !roomId || sending) return;

    const messageContent = newMessage.trim();
    setNewMessage(""); // 즉시 입력창 비우기

    try {
      setSending(true);

      console.log("📤 Sending message:", { roomId, content: messageContent });

      const { data, error } = await supabase
        .from("chat_messages")
        .insert({
          room_id: roomId,
          sender_id: currentUser.id,
          content: messageContent,
        })
        .select()
        .single();

      if (error) {
        console.error("❌ Error sending message:", error);
        alert(`메시지 전송 실패: ${error.message}`);
        setNewMessage(messageContent); // 실패시 메시지 복원
        return;
      }

      console.log("✅ Message sent successfully:", data);

      // 낙관적 업데이트: 즉시 로컬 상태에 메시지 추가
      setMessages((prev) => {
        const exists = prev.some((m) => m.id === data.id);
        if (exists) return prev;
        return [...prev, data];
      });
    } catch (error) {
      console.error("❌ Error in sendMessage:", error);
      alert("메시지 전송 중 오류가 발생했습니다");
      setNewMessage(messageContent); // 실패시 메시지 복원
    } finally {
      setSending(false);
    }
  };

  const markMessageAsRead = async (messageId: string) => {
    await supabase
      .from("chat_messages")
      .update({ is_read: true })
      .eq("id", messageId);
  };

  const deleteAllMessages = async () => {
    if (!roomId) return;

    if (!confirm("모든 메시지를 삭제하시겠습니까?")) return;

    try {
      const { error } = await supabase
        .from("chat_messages")
        .delete()
        .eq("room_id", roomId);

      if (error) {
        console.error("Error deleting messages:", error);
        alert("메시지 삭제 실패");
        return;
      }

      setMessages([]);
      setShowMenu(false);
    } catch (error) {
      console.error("Error in deleteAllMessages:", error);
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "방금 전";
    if (minutes < 60) return `${minutes}분 전`;
    if (hours < 24) return `${hours}시간 전`;
    if (days < 7) return `${days}일 전`;

    return date.toLocaleDateString("ko-KR", {
      month: "short",
      day: "numeric",
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl h-[600px] flex flex-col">
        {/* 헤더 */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold">
              {otherUser.avatar_url ? (
                <img
                  src={otherUser.avatar_url}
                  alt={otherUser.display_name}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                otherUser.display_name[0].toUpperCase()
              )}
            </div>
            <div>
              <h3 className="font-bold text-gray-900">
                {otherUser.display_name}
              </h3>
              {otherUser.username && (
                <p className="text-sm text-gray-500">@{otherUser.username}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <MoreVertical className="w-5 h-5 text-gray-600" />
              </button>

              {showMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-10">
                  <button
                    onClick={deleteAllMessages}
                    className="w-full px-4 py-2 text-left text-red-600 hover:bg-red-50 flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    대화 내용 삭제
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* 메시지 리스트 */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400">
              <MessageCircle className="w-16 h-16 mb-4 opacity-50" />
              <p className="text-lg">메시지를 보내보세요!</p>
            </div>
          ) : (
            messages.map((message) => {
              const isMine = message.sender_id === currentUser.id;
              return (
                <div
                  key={message.id}
                  className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                      isMine
                        ? "bg-blue-600 text-white"
                        : "bg-gray-200 text-gray-900"
                    }`}
                  >
                    <p className="break-words">{message.content}</p>
                    <p
                      className={`text-xs mt-1 ${
                        isMine ? "text-blue-200" : "text-gray-500"
                      }`}
                    >
                      {formatTime(message.created_at)}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* 입력창 */}
        <div className="p-4 border-t border-gray-200">
          <div className="flex gap-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="메시지를 입력하세요..."
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={sending}
            />
            <button
              onClick={sendMessage}
              disabled={!newMessage.trim() || sending}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              전송
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
