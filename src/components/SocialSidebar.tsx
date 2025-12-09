import React, { useState, useEffect } from "react";
import {
  X,
  Users,
  UserPlus,
  MessageCircle,
  Bell,
  Search,
  User,
  Heart,
  MessageSquare,
  Trophy,
  Plus,
} from "lucide-react";
import { supabase } from "../utils/supabase";
import { ChatModal } from "./ChatModal";
import { GroupChatModal } from "./GroupChatModal";
import { CreateGroupChatModal } from "./CreateGroupChatModal";

interface SocialSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  user: any | null;
}

interface Follow {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: string;
  profile?: {
    display_name: string;
    avatar_url: string;
  };
}

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  from_user_id: string;
  profile?: {
    display_name: string;
    avatar_url: string;
  };
}

type Tab =
  | "friends"
  | "followers"
  | "following"
  | "notifications"
  | "search"
  | "groups";

export function SocialSidebar({ isOpen, onClose, user }: SocialSidebarProps) {
  const [activeTab, setActiveTab] = useState<Tab>("friends");
  const [friends, setFriends] = useState<any[]>([]);
  const [followers, setFollowers] = useState<Follow[]>([]);
  const [following, setFollowing] = useState<Follow[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [stats, setStats] = useState({
    friendCount: 0,
    followerCount: 0,
    followingCount: 0,
    unreadCount: 0,
  });
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [selectedChatUser, setSelectedChatUser] = useState<any>(null);
  const [groupChatModalOpen, setGroupChatModalOpen] = useState(false);
  const [selectedGroupRoomId, setSelectedGroupRoomId] = useState<string | null>(
    null
  );
  const [createGroupModalOpen, setCreateGroupModalOpen] = useState(false);
  const [groupRooms, setGroupRooms] = useState<any[]>([]);

  console.log("SocialSidebar state:", {
    activeTab,
    friendsCount: friends.length,
    followersCount: followers.length,
    followingCount: following.length,
    notificationsCount: notifications.length,
  });

  useEffect(() => {
    if (isOpen && user) {
      loadData();
      subscribeToNotifications();
    }
  }, [isOpen, user, activeTab]);

  const loadData = async () => {
    if (!user) return;

    console.log("🔵 loadData called, activeTab:", activeTab);

    // 통계 로드
    const [friendCount, followerCount, followingCount, unreadCount] =
      await Promise.all([
        supabase.rpc("get_friend_count", { p_user_id: user.id }),
        supabase.rpc("get_follower_count", { p_user_id: user.id }),
        supabase.rpc("get_following_count", { p_user_id: user.id }),
        supabase.rpc("get_unread_notification_count", { p_user_id: user.id }),
      ]);

    console.log("📊 Stats loaded:", {
      friendCount: friendCount.data,
      followerCount: followerCount.data,
      followingCount: followingCount.data,
      unreadCount: unreadCount.data,
    });

    setStats({
      friendCount: friendCount.data || 0,
      followerCount: followerCount.data || 0,
      followingCount: followingCount.data || 0,
      unreadCount: unreadCount.data || 0,
    });

    // 탭별 데이터 로드
    if (activeTab === "friends") {
      console.log("⭐ Loading friends...");
      loadFriends();
    } else if (activeTab === "followers") {
      console.log("⭐ Loading followers...");
      loadFollowers();
    } else if (activeTab === "following") {
      console.log("⭐ Loading following...");
      loadFollowing();
    } else if (activeTab === "notifications") {
      console.log("⭐ Loading notifications...");
      loadNotifications();
    } else if (activeTab === "groups") {
      console.log("⭐ Loading group chats...");
      loadGroupChats();
    }
  };

  const loadFriends = async () => {
    const { data, error } = await supabase
      .from("friendships")
      .select(
        `
        friend_id,
        friends_since
      `
      )
      .eq("user_id", user.id)
      .order("friends_since", { ascending: false });

    console.log("Friends query result:", { data, error });
    if (error) console.error("Friends error:", error);

    // 프로필 정보를 별도로 가져오기
    if (data && data.length > 0) {
      const friendIds = data.map((f: any) => f.friend_id);
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, display_name, avatar_url, username")
        .in("user_id", friendIds);

      // 프로필 정보 매핑
      const friendsWithProfiles = data.map((friend: any) => ({
        ...friend,
        profiles: profiles?.find((p: any) => p.user_id === friend.friend_id),
      }));

      setFriends(friendsWithProfiles);
    } else {
      setFriends([]);
    }
  };

  const loadFollowers = async () => {
    const { data, error } = await supabase
      .from("follows")
      .select("id, follower_id, following_id, created_at")
      .eq("following_id", user.id)
      .order("created_at", { ascending: false });

    console.log("Followers query result:", {
      data,
      error,
      count: data?.length,
    });
    if (error) console.error("Followers error:", error);

    // 프로필 정보를 별도로 가져오기
    if (data && data.length > 0) {
      const followerIds = data.map((f: any) => f.follower_id);
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, display_name, avatar_url, username")
        .in("user_id", followerIds);

      // 프로필 정보 매핑
      const followersWithProfiles = data.map((follower: any) => ({
        ...follower,
        follower: profiles?.find(
          (p: any) => p.user_id === follower.follower_id
        ),
      }));

      console.log("Followers with profiles:", followersWithProfiles);
      setFollowers(followersWithProfiles);
    } else {
      setFollowers([]);
    }
  };

  const loadFollowing = async () => {
    console.log("🟢 loadFollowing called, user.id:", user?.id);
    const { data, error } = await supabase
      .from("follows")
      .select("id, follower_id, following_id, created_at")
      .eq("follower_id", user.id)
      .order("created_at", { ascending: false });

    console.log("Following query result:", {
      data,
      error,
      count: data?.length,
    });
    if (error) console.error("Following error:", error);

    // 프로필 정보를 별도로 가져오기
    if (data && data.length > 0) {
      const followingIds = data.map((f: any) => f.following_id);
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, display_name, avatar_url, username")
        .in("user_id", followingIds);

      // 프로필 정보 매핑
      const followingWithProfiles = data.map((follow: any) => ({
        ...follow,
        following: profiles?.find(
          (p: any) => p.user_id === follow.following_id
        ),
      }));

      console.log("Following with profiles:", followingWithProfiles);
      setFollowing(followingWithProfiles);
    } else {
      setFollowing([]);
    }
  };

  const loadNotifications = async () => {
    // Step 1: Get notifications
    const { data: notificationsData } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    console.log("📬 Notifications data:", notificationsData);
    console.log("📬 Notifications length:", notificationsData?.length);

    if (!notificationsData || notificationsData.length === 0) {
      console.log("📬 No notifications found");
      setNotifications([]);
      return;
    }

    // Step 2: Extract unique from_user_id values
    const fromUserIds = [
      ...new Set(
        notificationsData.map((n: any) => n.from_user_id).filter(Boolean)
      ),
    ];

    console.log("📬 From user IDs:", fromUserIds);

    // Step 3: Fetch profiles for these user IDs
    const { data: profiles } = await supabase
      .from("profiles")
      .select("user_id, display_name, avatar_url, username")
      .in("user_id", fromUserIds);

    console.log("📬 Fetched profiles:", profiles);

    // Step 4: Map profiles back to notifications
    const notificationsWithProfiles = notificationsData.map(
      (notification: any) => ({
        ...notification,
        profiles: profiles?.find(
          (p: any) => p.user_id === notification.from_user_id
        ),
      })
    );

    console.log("📬 Notifications with profiles:", notificationsWithProfiles);
    setNotifications(notificationsWithProfiles);
  };

  const markNotificationAsRead = async (notificationId: string) => {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notificationId);

    loadData();
  };

  const deleteNotification = async (notificationId: string) => {
    await supabase.from("notifications").delete().eq("id", notificationId);

    loadData();
  };

  const loadGroupChats = async () => {
    if (!user) return;

    const { data, error } = await supabase.rpc("get_user_group_chat_rooms", {
      p_user_id: user.id,
    });

    console.log("📱 Group chat rooms:", data, error);

    if (error) {
      console.error("Error loading group chats:", error);
      return;
    }

    setGroupRooms(data || []);
  };

  const openChat = (chatUser: any) => {
    setSelectedChatUser(chatUser);
    setChatModalOpen(true);
  };

  const openGroupChat = (roomId: string) => {
    setSelectedGroupRoomId(roomId);
    setGroupChatModalOpen(true);
  };

  const handleGroupChatCreated = (roomId: string) => {
    loadGroupChats();
    openGroupChat(roomId);
  };

  const subscribeToNotifications = () => {
    if (!user) return;

    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          loadData();
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const { data } = await supabase
      .from("profiles")
      .select("user_id, display_name, username, avatar_url")
      .or(`display_name.ilike.%${searchQuery}%,username.ilike.%${searchQuery}%`)
      .neq("user_id", user?.id)
      .limit(20);

    setSearchResults(data || []);
    setActiveTab("search"); // 검색 시 search 탭으로 전환
  };

  const handleFollow = async (userId: string) => {
    await supabase.from("follows").insert({
      follower_id: user.id,
      following_id: userId,
    });
    loadData();
    if (activeTab === "search") {
      handleSearch();
    }
  };

  const handleUnfollow = async (userId: string) => {
    await supabase
      .from("follows")
      .delete()
      .eq("follower_id", user.id)
      .eq("following_id", userId);
    loadData();
  };

  const isFollowing = async (userId: string) => {
    const { data } = await supabase
      .from("follows")
      .select("id")
      .eq("follower_id", user.id)
      .eq("following_id", userId)
      .single();
    return !!data;
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/50 z-40 transition-opacity"
        onClick={onClose}
      />

      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-96 bg-white shadow-2xl z-50 transform transition-transform overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">소셜</h2>
            <p className="text-sm text-indigo-100">친구와 소통하세요</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition-all text-white"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-5 gap-2 p-4 bg-gradient-to-br from-indigo-50 to-purple-50 border-b">
          <button
            onClick={() => setActiveTab("friends")}
            className={`p-3 rounded-lg transition-all ${
              activeTab === "friends"
                ? "bg-indigo-600 text-white shadow-lg"
                : "bg-white text-gray-700 hover:bg-indigo-50"
            }`}
          >
            <Heart className="h-5 w-5 mx-auto mb-1" />
            <div className="text-xs font-semibold">{stats.friendCount}</div>
            <div className="text-xs">친구</div>
          </button>

          <button
            onClick={() => setActiveTab("followers")}
            className={`p-3 rounded-lg transition-all ${
              activeTab === "followers"
                ? "bg-indigo-600 text-white shadow-lg"
                : "bg-white text-gray-700 hover:bg-indigo-50"
            }`}
          >
            <Users className="h-5 w-5 mx-auto mb-1" />
            <div className="text-xs font-semibold">{stats.followerCount}</div>
            <div className="text-xs">팔로워</div>
          </button>

          <button
            onClick={() => setActiveTab("following")}
            className={`p-3 rounded-lg transition-all ${
              activeTab === "following"
                ? "bg-indigo-600 text-white shadow-lg"
                : "bg-white text-gray-700 hover:bg-indigo-50"
            }`}
          >
            <UserPlus className="h-5 w-5 mx-auto mb-1" />
            <div className="text-xs font-semibold">{stats.followingCount}</div>
            <div className="text-xs">팔로잉</div>
          </button>

          <button
            onClick={() => setActiveTab("groups")}
            className={`p-3 rounded-lg transition-all ${
              activeTab === "groups"
                ? "bg-indigo-600 text-white shadow-lg"
                : "bg-white text-gray-700 hover:bg-indigo-50"
            }`}
          >
            <MessageSquare className="h-5 w-5 mx-auto mb-1" />
            <div className="text-xs font-semibold">{groupRooms.length}</div>
            <div className="text-xs">그룹</div>
          </button>

          <button
            onClick={() => setActiveTab("notifications")}
            className={`p-3 rounded-lg transition-all relative ${
              activeTab === "notifications"
                ? "bg-indigo-600 text-white shadow-lg"
                : "bg-white text-gray-700 hover:bg-indigo-50"
            }`}
          >
            <Bell className="h-5 w-5 mx-auto mb-1" />
            {stats.unreadCount > 0 && (
              <div className="absolute top-1 right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {stats.unreadCount}
              </div>
            )}
            <div className="text-xs font-semibold">{stats.unreadCount}</div>
            <div className="text-xs">알림</div>
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-4 border-b bg-gray-50">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                placeholder="사용자 검색..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
            </div>
            <button
              onClick={handleSearch}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all"
            >
              검색
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* Search Results */}
          {activeTab === "search" && searchResults.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-semibold text-gray-700 mb-2">검색 결과</h3>
              {searchResults.map((result) => (
                <UserCard
                  key={result.user_id}
                  userId={result.user_id}
                  displayName={result.display_name}
                  username={result.username}
                  avatarUrl={result.avatar_url}
                  currentUserId={user?.id}
                  onFollow={handleFollow}
                  onUnfollow={handleUnfollow}
                />
              ))}
            </div>
          )}

          {/* Search Empty State */}
          {activeTab === "search" &&
            searchResults.length === 0 &&
            searchQuery && (
              <div className="text-center py-12 text-gray-500">
                <Search className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p>검색 결과가 없습니다</p>
              </div>
            )}

          {/* Friends List */}
          {activeTab === "friends" && (
            <div className="space-y-2">
              <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <Heart className="h-5 w-5 text-pink-500" />
                친구 목록 ({friends.length})
              </h3>
              {friends.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Heart className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>아직 친구가 없습니다</p>
                  <p className="text-sm mt-2">서로 팔로우하면 친구가 됩니다!</p>
                </div>
              ) : (
                friends.map((friend: any) => {
                  console.log("Rendering friend:", friend);
                  const profile = Array.isArray(friend.profiles)
                    ? friend.profiles[0]
                    : friend.profiles;
                  return (
                    <UserCard
                      key={friend.friend_id}
                      userId={friend.friend_id}
                      displayName={profile?.display_name || "Unknown"}
                      username={profile?.username || ""}
                      avatarUrl={profile?.avatar_url}
                      currentUserId={user?.id}
                      isFriend={true}
                      onFollow={handleFollow}
                      onUnfollow={handleUnfollow}
                      onChat={openChat}
                    />
                  );
                })
              )}
            </div>
          )}

          {/* Followers List */}
          {activeTab === "followers" && (
            <div className="space-y-2">
              <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-500" />
                팔로워 목록 ({followers.length})
              </h3>
              {followers.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Users className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>팔로워가 없습니다</p>
                </div>
              ) : (
                followers.map((follower: any) => {
                  console.log("Rendering follower:", follower);
                  const profile = Array.isArray(follower.follower)
                    ? follower.follower[0]
                    : follower.follower;
                  if (!profile) {
                    console.warn("No profile for follower:", follower);
                    return null;
                  }
                  return (
                    <UserCard
                      key={follower.id}
                      userId={follower.follower_id}
                      displayName={profile.display_name || "Unknown"}
                      username={profile.username || ""}
                      avatarUrl={profile.avatar_url}
                      currentUserId={user?.id}
                      onFollow={handleFollow}
                      onUnfollow={handleUnfollow}
                    />
                  );
                })
              )}
            </div>
          )}

          {/* Following List */}
          {activeTab === "following" &&
            (() => {
              console.log(
                "🎨 Rendering following tab, length:",
                following.length,
                "data:",
                following
              );
              return (
                <div className="space-y-2">
                  <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <UserPlus className="h-5 w-5 text-green-500" />
                    팔로잉 목록 ({following.length})
                  </h3>
                  {following.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      <UserPlus className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                      <p>팔로잉이 없습니다</p>
                      <p className="text-xs text-gray-400 mt-2">
                        Stats: {stats.followingCount}명
                      </p>
                    </div>
                  ) : (
                    following.map((follow: any) => {
                      console.log("Rendering following item:", follow);
                      const profile = Array.isArray(follow.following)
                        ? follow.following[0]
                        : follow.following;
                      if (!profile) {
                        console.warn("❌ No profile for following:", follow);
                        return null;
                      }
                      console.log("✅ Profile found:", profile);
                      return (
                        <UserCard
                          key={follow.id}
                          userId={follow.following_id}
                          displayName={profile.display_name || "Unknown"}
                          username={profile.username || ""}
                          avatarUrl={profile.avatar_url}
                          currentUserId={user?.id}
                          isFollowing={true}
                          onFollow={handleFollow}
                          onUnfollow={handleUnfollow}
                        />
                      );
                    })
                  )}
                </div>
              );
            })()}

          {/* Notifications List */}
          {activeTab === "notifications" && (
            <div className="space-y-2">
              <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <Bell className="h-5 w-5 text-purple-500" />
                알림 목록 ({notifications.length})
              </h3>
              {notifications.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Bell className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>알림이 없습니다</p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <NotificationCard
                    key={notification.id}
                    notification={notification}
                    onDelete={deleteNotification}
                    onMarkAsRead={markNotificationAsRead}
                  />
                ))
              )}
            </div>
          )}

          {/* Group Chats List */}
          {activeTab === "groups" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-gray-700 flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-green-500" />
                  그룹 채팅 ({groupRooms.length})
                </h3>
                <button
                  onClick={() => setCreateGroupModalOpen(true)}
                  className="p-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  title="그룹 채팅 만들기"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              {groupRooms.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <MessageSquare className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>그룹 채팅이 없습니다</p>
                  <p className="text-sm mt-2">
                    친구들과 그룹 채팅을 시작해보세요!
                  </p>
                  <button
                    onClick={() => setCreateGroupModalOpen(true)}
                    className="mt-4 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    그룹 채팅 만들기
                  </button>
                </div>
              ) : (
                groupRooms.map((room: any) => (
                  <button
                    key={room.room_id}
                    onClick={() => openGroupChat(room.room_id)}
                    className="w-full p-3 bg-white rounded-lg border border-gray-200 hover:shadow-md transition-all text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-400 to-blue-500 flex items-center justify-center text-white font-bold">
                        {room.room_avatar_url ? (
                          <img
                            src={room.room_avatar_url}
                            alt={room.room_name}
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : (
                          <Users className="h-6 w-6" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-gray-900 truncate">
                          {room.room_name}
                        </div>
                        <div className="text-sm text-gray-500 truncate">
                          {room.last_message || "메시지가 없습니다"}
                        </div>
                        <div className="text-xs text-gray-400 mt-1">
                          {room.participant_count}명 참여 중
                        </div>
                      </div>
                      {room.unread_count > 0 && (
                        <div className="bg-red-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center font-semibold">
                          {room.unread_count}
                        </div>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Chat Modal */}
      {chatModalOpen && selectedChatUser && (
        <ChatModal
          isOpen={chatModalOpen}
          onClose={() => {
            setChatModalOpen(false);
            setSelectedChatUser(null);
          }}
          currentUser={user}
          otherUser={selectedChatUser}
        />
      )}

      {/* Group Chat Modal */}
      {groupChatModalOpen && selectedGroupRoomId && (
        <GroupChatModal
          isOpen={groupChatModalOpen}
          onClose={() => {
            setGroupChatModalOpen(false);
            setSelectedGroupRoomId(null);
            loadGroupChats(); // 채팅방 목록 갱신
          }}
          currentUser={user}
          roomId={selectedGroupRoomId}
        />
      )}

      {/* Create Group Chat Modal */}
      {createGroupModalOpen && (
        <CreateGroupChatModal
          isOpen={createGroupModalOpen}
          onClose={() => setCreateGroupModalOpen(false)}
          currentUser={user}
          onCreated={handleGroupChatCreated}
        />
      )}
    </>
  );
}

interface UserCardProps {
  userId: string;
  displayName: string;
  username: string;
  avatarUrl?: string;
  currentUserId: string;
  isFriend?: boolean;
  isFollowing?: boolean;
  onFollow: (userId: string) => void;
  onUnfollow: (userId: string) => void;
  onChat?: (user: any) => void;
}

function UserCard({
  userId,
  displayName,
  username,
  avatarUrl,
  currentUserId,
  isFriend,
  isFollowing,
  onFollow,
  onUnfollow,
  onChat,
}: UserCardProps) {
  const [following, setFollowing] = useState(isFollowing || false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkFollowStatus();
  }, [userId, currentUserId]);

  const checkFollowStatus = async () => {
    const { data } = await supabase
      .from("follows")
      .select("id")
      .eq("follower_id", currentUserId)
      .eq("following_id", userId)
      .single();
    setFollowing(!!data);
  };

  const handleFollowClick = async () => {
    setLoading(true);
    if (following) {
      await onUnfollow(userId);
      setFollowing(false);
    } else {
      await onFollow(userId);
      setFollowing(true);
    }
    setLoading(false);
  };

  return (
    <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200 hover:shadow-md transition-all">
      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-400 to-purple-400 flex items-center justify-center text-white font-bold">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={displayName}
            className="w-full h-full rounded-full object-cover"
          />
        ) : (
          <User className="h-6 w-6" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-gray-900 truncate">
          {displayName}
        </div>
        <div className="text-sm text-gray-500 truncate">@{username}</div>
        {isFriend && (
          <div className="text-xs text-indigo-600 font-semibold">친구</div>
        )}
      </div>
      <div className="flex gap-2">
        {isFriend && onChat && (
          <button
            onClick={() =>
              onChat({
                user_id: userId,
                display_name: displayName,
                username: username,
                avatar_url: avatarUrl,
              })
            }
            className="p-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all"
            title="채팅하기"
          >
            <MessageCircle className="h-4 w-4" />
          </button>
        )}
        <button
          onClick={handleFollowClick}
          disabled={loading}
          className={`px-4 py-2 rounded-lg font-semibold transition-all text-sm ${
            following
              ? "bg-gray-200 text-gray-700 hover:bg-gray-300"
              : "bg-indigo-600 text-white hover:bg-indigo-700"
          }`}
        >
          {loading ? "..." : following ? "팔로잉" : "팔로우"}
        </button>
      </div>
    </div>
  );
}

interface NotificationCardProps {
  notification: Notification;
  onDelete: (id: string) => void;
  onMarkAsRead: (id: string) => void;
}

function NotificationCard({
  notification,
  onDelete,
  onMarkAsRead,
}: NotificationCardProps) {
  const getIcon = () => {
    switch (notification.type) {
      case "follow":
        return <UserPlus className="h-5 w-5 text-blue-500" />;
      case "friend":
        return <Heart className="h-5 w-5 text-pink-500" />;
      case "chat_message":
        return <MessageCircle className="h-5 w-5 text-green-500" />;
      case "game_result":
        return <Trophy className="h-5 w-5 text-yellow-500" />;
      default:
        return <Bell className="h-5 w-5 text-gray-500" />;
    }
  };

  return (
    <div
      className={`p-3 rounded-lg border transition-all ${
        notification.is_read
          ? "bg-white border-gray-200"
          : "bg-indigo-50 border-indigo-200"
      }`}
    >
      <div className="flex gap-3">
        <div className="flex-shrink-0">{getIcon()}</div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-gray-900">
            {notification.title}
          </div>
          <div className="text-sm text-gray-600 mt-1">
            {notification.message}
          </div>
          <div className="text-xs text-gray-400 mt-2">
            {new Date(notification.created_at).toLocaleString("ko-KR")}
          </div>
        </div>
        <div className="flex flex-col gap-1">
          {!notification.is_read && (
            <button
              onClick={() => onMarkAsRead(notification.id)}
              className="p-1.5 text-indigo-600 hover:bg-indigo-100 rounded transition-all"
              title="읽음으로 표시"
            >
              <Bell className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={() => onDelete(notification.id)}
            className="p-1.5 text-red-600 hover:bg-red-100 rounded transition-all"
            title="삭제"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
