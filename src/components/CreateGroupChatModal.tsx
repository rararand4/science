import React, { useState, useEffect } from "react";
import { X, UserPlus, Check } from "lucide-react";
import { supabase } from "../utils/supabase";

interface CreateGroupChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: any;
  onCreated: (roomId: string) => void;
}

interface Friend {
  user_id: string;
  display_name: string;
  avatar_url?: string;
  username?: string;
}

export function CreateGroupChatModal({
  isOpen,
  onClose,
  currentUser,
  onCreated,
}: CreateGroupChatModalProps) {
  const [roomName, setRoomName] = useState("");
  const [roomDescription, setRoomDescription] = useState("");
  const [friends, setFriends] = useState<Friend[]>([]);
  const [selectedFriends, setSelectedFriends] = useState<Set<string>>(
    new Set()
  );
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (isOpen) {
      loadFriends();
    }
  }, [isOpen]);

  const loadFriends = async () => {
    try {
      // 친구 목록 가져오기 (서로 팔로우한 관계)
      const { data: friendships } = await supabase
        .from("friendships")
        .select("friend_id")
        .eq("user_id", currentUser.id);

      if (!friendships || friendships.length === 0) {
        setFriends([]);
        return;
      }

      const friendIds = friendships.map((f: any) => f.friend_id);

      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, display_name, avatar_url, username")
        .in("user_id", friendIds);

      setFriends(profiles || []);
    } catch (error) {
      console.error("Error loading friends:", error);
    }
  };

  const toggleFriend = (userId: string) => {
    const newSelected = new Set(selectedFriends);
    if (newSelected.has(userId)) {
      newSelected.delete(userId);
    } else {
      newSelected.add(userId);
    }
    setSelectedFriends(newSelected);
  };

  const createGroupChat = async () => {
    if (!roomName.trim()) {
      alert("채팅방 이름을 입력하세요");
      return;
    }

    if (selectedFriends.size === 0) {
      alert("최소 1명 이상의 친구를 선택하세요");
      return;
    }

    try {
      setLoading(true);

      // 채팅방 생성
      const { data: newRoom, error: roomError } = await supabase
        .from("group_chat_rooms")
        .insert({
          name: roomName.trim(),
          description: roomDescription.trim() || null,
          created_by: currentUser.id,
        })
        .select()
        .single();

      if (roomError || !newRoom) {
        console.error("Error creating room:", roomError);
        alert("채팅방 생성 실패");
        return;
      }

      // 참가자 추가 (생성자 + 선택한 친구들)
      const participants = [
        {
          room_id: newRoom.id,
          user_id: currentUser.id,
          role: "admin",
        },
        ...Array.from(selectedFriends).map((userId) => ({
          room_id: newRoom.id,
          user_id: userId,
          role: "member",
        })),
      ];

      const { error: participantsError } = await supabase
        .from("group_chat_participants")
        .insert(participants);

      if (participantsError) {
        console.error("Error adding participants:", participantsError);
        alert("참가자 추가 실패");
        return;
      }

      // 시스템 메시지 추가
      await supabase.from("group_chat_messages").insert({
        room_id: newRoom.id,
        sender_id: currentUser.id,
        content: `${
          currentUser.display_name || currentUser.email
        }님이 채팅방을 만들었습니다.`,
        message_type: "system",
      });

      onCreated(newRoom.id);
      onClose();

      // 초기화
      setRoomName("");
      setRoomDescription("");
      setSelectedFriends(new Set());
    } catch (error) {
      console.error("Error in createGroupChat:", error);
      alert("채팅방 생성 중 오류가 발생했습니다");
    } finally {
      setLoading(false);
    }
  };

  const filteredFriends = friends.filter(
    (friend) =>
      friend.display_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      friend.username?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col">
        {/* 헤더 */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">
            그룹 채팅방 만들기
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {/* 내용 */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* 채팅방 이름 */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              채팅방 이름 *
            </label>
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="예: 화학 스터디 그룹"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              maxLength={50}
            />
          </div>

          {/* 채팅방 설명 */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              설명 (선택)
            </label>
            <textarea
              value={roomDescription}
              onChange={(e) => setRoomDescription(e.target.value)}
              placeholder="채팅방에 대한 간단한 설명을 입력하세요"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
              rows={3}
              maxLength={200}
            />
          </div>

          {/* 친구 검색 */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              친구 초대 ({selectedFriends.size}명 선택)
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="친구 검색..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 mb-3"
            />

            {/* 친구 목록 */}
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {filteredFriends.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <UserPlus className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>친구가 없습니다</p>
                  <p className="text-sm mt-1">서로 팔로우하면 친구가 됩니다!</p>
                </div>
              ) : (
                filteredFriends.map((friend) => (
                  <button
                    key={friend.user_id}
                    onClick={() => toggleFriend(friend.user_id)}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${
                      selectedFriends.has(friend.user_id)
                        ? "border-purple-500 bg-purple-50"
                        : "border-gray-200 hover:border-purple-300"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-white font-bold">
                      {friend.avatar_url ? (
                        <img
                          src={friend.avatar_url}
                          alt={friend.display_name}
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        friend.display_name[0].toUpperCase()
                      )}
                    </div>
                    <div className="flex-1 text-left">
                      <p className="font-semibold text-gray-900">
                        {friend.display_name}
                      </p>
                      {friend.username && (
                        <p className="text-sm text-gray-500">
                          @{friend.username}
                        </p>
                      )}
                    </div>
                    {selectedFriends.has(friend.user_id) && (
                      <Check className="w-5 h-5 text-purple-600" />
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        {/* 푸터 */}
        <div className="p-6 border-t border-gray-200 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-semibold"
          >
            취소
          </button>
          <button
            onClick={createGroupChat}
            disabled={loading || !roomName.trim() || selectedFriends.size === 0}
            className="flex-1 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-semibold"
          >
            {loading ? "생성 중..." : "채팅방 만들기"}
          </button>
        </div>
      </div>
    </div>
  );
}
