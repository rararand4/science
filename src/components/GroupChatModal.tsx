import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Send,
  UserPlus,
  Users,
  Settings,
  Trash2,
  LogOut,
} from "lucide-react";
import { supabase } from "../utils/supabase";

interface GroupChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: any;
  roomId: string;
}

interface GroupChatMessage {
  id: string;
  room_id: string;
  sender_id: string;
  content: string;
  message_type: string;
  created_at: string;
  sender?: {
    display_name: string;
    avatar_url?: string;
  };
}

interface Participant {
  id: string;
  user_id: string;
  role: string;
  profile?: {
    display_name: string;
    avatar_url?: string;
    username?: string;
  };
}

interface RoomInfo {
  id: string;
  name: string;
  description?: string;
  avatar_url?: string;
  created_by: string;
}

export function GroupChatModal({
  isOpen,
  onClose,
  currentUser,
  roomId,
}: GroupChatModalProps) {
  const [messages, setMessages] = useState<GroupChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [roomInfo, setRoomInfo] = useState<RoomInfo | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen && currentUser && roomId) {
      loadRoomData();
    }
  }, [isOpen, currentUser, roomId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (!roomId || !currentUser) return;

    console.log("🔌 Setting up realtime subscription for room:", roomId);

    // 실시간 메시지 구독
    const channel = supabase
      .channel(`group_chat_room_${roomId}`, {
        config: {
          broadcast: { self: true },
        },
      })
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "group_chat_messages",
          filter: `room_id=eq.${roomId}`,
        },
        async (payload: any) => {
          console.log("💬 New group message received:", payload);

          // 중복 메시지 방지
          setMessages((prev) => {
            const exists = prev.some((m) => m.id === payload.new.id);
            if (exists) {
              console.log("⚠️ Duplicate message, skipping");
              return prev;
            }

            // 발신자 정보 가져오기
            supabase
              .from("profiles")
              .select("display_name, avatar_url")
              .eq("user_id", payload.new.sender_id)
              .single()
              .then(({ data: senderProfile }: any) => {
                setMessages((current) =>
                  current.map((m) =>
                    m.id === payload.new.id
                      ? { ...m, sender: senderProfile }
                      : m
                  )
                );
              });

            return [...prev, payload.new];
          });

          updateLastReadAt();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "group_chat_participants",
          filter: `room_id=eq.${roomId}`,
        },
        () => {
          console.log("👥 Participants changed, reloading...");
          loadParticipants();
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

  const loadRoomData = async () => {
    try {
      setLoading(true);

      // 채팅방 정보 로드
      const { data: room, error: roomError } = await supabase
        .from("group_chat_rooms")
        .select("*")
        .eq("id", roomId)
        .single();

      if (roomError) {
        console.error("Error loading room:", roomError);
        return;
      }

      setRoomInfo(room);

      // 참가자 로드
      await loadParticipants();

      // 메시지 로드
      const { data: messagesData, error: messagesError } = await supabase
        .from("group_chat_messages")
        .select("*")
        .eq("room_id", roomId)
        .order("created_at", { ascending: true });

      if (messagesError) {
        console.error("Error loading messages:", messagesError);
        return;
      }

      // 각 메시지의 발신자 정보 로드
      const senderIds = [
        ...new Set(messagesData.map((m: any) => m.sender_id).filter(Boolean)),
      ];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, display_name, avatar_url")
        .in("user_id", senderIds);

      const messagesWithSenders = messagesData.map((msg: any) => ({
        ...msg,
        sender: profiles?.find((p: any) => p.user_id === msg.sender_id),
      }));

      setMessages(messagesWithSenders);
      updateLastReadAt();
    } catch (error) {
      console.error("Error loading room data:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadParticipants = async () => {
    const { data: participantsData } = await supabase
      .from("group_chat_participants")
      .select("*")
      .eq("room_id", roomId);

    if (!participantsData) return;

    // 참가자 프로필 정보 로드
    const userIds = participantsData.map((p: any) => p.user_id);
    const { data: profiles } = await supabase
      .from("profiles")
      .select("user_id, display_name, avatar_url, username")
      .in("user_id", userIds);

    const participantsWithProfiles = participantsData.map((p: any) => ({
      ...p,
      profile: profiles?.find((prof: any) => prof.user_id === p.user_id),
    }));

    setParticipants(participantsWithProfiles);
  };

  const updateLastReadAt = async () => {
    await supabase
      .from("group_chat_participants")
      .update({ last_read_at: new Date().toISOString() })
      .eq("room_id", roomId)
      .eq("user_id", currentUser.id);
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !roomId || sending) return;

    const messageContent = newMessage.trim();
    setNewMessage(""); // 즉시 입력창 비우기

    try {
      setSending(true);

      console.log("📤 Sending message:", { roomId, content: messageContent });

      const { data, error } = await supabase
        .from("group_chat_messages")
        .insert({
          room_id: roomId,
          sender_id: currentUser.id,
          content: messageContent,
          message_type: "text",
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

        return [
          ...prev,
          {
            ...data,
            sender: {
              display_name: currentUser.user_metadata?.display_name || "나",
              avatar_url: currentUser.user_metadata?.avatar_url,
            },
          },
        ];
      });
    } catch (error) {
      console.error("❌ Error in sendMessage:", error);
      alert("메시지 전송 중 오류가 발생했습니다");
      setNewMessage(messageContent); // 실패시 메시지 복원
    } finally {
      setSending(false);
    }
  };

  const leaveRoom = async () => {
    if (!confirm("채팅방을 나가시겠습니까?")) return;

    try {
      const { error } = await supabase
        .from("group_chat_participants")
        .delete()
        .eq("room_id", roomId)
        .eq("user_id", currentUser.id);

      if (error) {
        console.error("Error leaving room:", error);
        alert("채팅방 나가기 실패");
        return;
      }

      onClose();
    } catch (error) {
      console.error("Error in leaveRoom:", error);
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString("ko-KR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return "오늘";
    } else if (date.toDateString() === yesterday.toDateString()) {
      return "어제";
    } else {
      return date.toLocaleDateString("ko-KR", {
        month: "long",
        day: "numeric",
      });
    }
  };

  const isNewDay = (
    currentMsg: GroupChatMessage,
    prevMsg?: GroupChatMessage
  ) => {
    if (!prevMsg) return true;
    const currentDate = new Date(currentMsg.created_at).toDateString();
    const prevDate = new Date(prevMsg.created_at).toDateString();
    return currentDate !== prevDate;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl h-[700px] flex flex-col">
        {/* 헤더 */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-purple-500 to-pink-500">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center">
              {roomInfo?.avatar_url ? (
                <img
                  src={roomInfo.avatar_url}
                  alt={roomInfo.name}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <Users className="w-6 h-6 text-purple-600" />
              )}
            </div>
            <div>
              <h3 className="font-bold text-white text-lg">{roomInfo?.name}</h3>
              <p className="text-sm text-purple-100">
                {participants.length}명 참여 중
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors text-white"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* 메시지 영역 */}
          <div className="flex-1 flex flex-col">
            {/* 메시지 리스트 */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                  <Users className="w-16 h-16 mb-4 opacity-50" />
                  <p className="text-lg">첫 메시지를 보내보세요!</p>
                </div>
              ) : (
                messages.map((message, index) => {
                  const isMine = message.sender_id === currentUser.id;
                  const showDate = isNewDay(message, messages[index - 1]);
                  const prevMessage = messages[index - 1];
                  const showSender =
                    !isMine &&
                    (!prevMessage ||
                      prevMessage.sender_id !== message.sender_id);

                  return (
                    <React.Fragment key={message.id}>
                      {showDate && (
                        <div className="flex justify-center my-4">
                          <span className="bg-gray-200 text-gray-600 text-xs px-3 py-1 rounded-full">
                            {formatDate(message.created_at)}
                          </span>
                        </div>
                      )}
                      <div
                        className={`flex gap-2 ${
                          isMine ? "justify-end" : "justify-start"
                        }`}
                      >
                        {!isMine && showSender && (
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                            {message.sender?.avatar_url ? (
                              <img
                                src={message.sender.avatar_url}
                                alt={message.sender.display_name}
                                className="w-full h-full rounded-full object-cover"
                              />
                            ) : (
                              message.sender?.display_name?.[0]?.toUpperCase() ||
                              "?"
                            )}
                          </div>
                        )}
                        {!isMine && !showSender && <div className="w-8" />}
                        <div
                          className={`max-w-[70%] ${isMine ? "" : "flex-1"}`}
                        >
                          {!isMine && showSender && (
                            <p className="text-xs text-gray-600 mb-1 ml-1">
                              {message.sender?.display_name || "Unknown"}
                            </p>
                          )}
                          <div className="flex items-end gap-2">
                            {isMine && (
                              <span className="text-xs text-gray-400">
                                {formatTime(message.created_at)}
                              </span>
                            )}
                            <div
                              className={`rounded-2xl px-4 py-2 ${
                                isMine
                                  ? "bg-purple-600 text-white"
                                  : "bg-gray-200 text-gray-900"
                              }`}
                            >
                              <p className="break-words">{message.content}</p>
                            </div>
                            {!isMine && (
                              <span className="text-xs text-gray-400">
                                {formatTime(message.created_at)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </React.Fragment>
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
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  disabled={sending}
                />
                <button
                  onClick={sendMessage}
                  disabled={!newMessage.trim() || sending}
                  className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  전송
                </button>
              </div>
            </div>
          </div>

          {/* 설정 사이드바 */}
          {showSettings && (
            <div className="w-80 border-l border-gray-200 p-4 overflow-y-auto">
              <h4 className="font-bold text-gray-900 mb-4">
                참가자 ({participants.length})
              </h4>
              <div className="space-y-2 mb-6">
                {participants.map((participant) => (
                  <div
                    key={participant.id}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50"
                  >
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-white font-bold">
                      {participant.profile?.avatar_url ? (
                        <img
                          src={participant.profile.avatar_url}
                          alt={participant.profile.display_name}
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        participant.profile?.display_name?.[0]?.toUpperCase() ||
                        "?"
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-sm">
                        {participant.profile?.display_name || "Unknown"}
                      </p>
                      {participant.role === "admin" && (
                        <span className="text-xs text-purple-600 font-semibold">
                          관리자
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={leaveRoom}
                className="w-full py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                채팅방 나가기
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
