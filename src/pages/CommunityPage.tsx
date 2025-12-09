import React, { useState, useEffect } from "react";
import {
  ChevronLeft,
  Plus,
  Search,
  TrendingUp,
  Clock,
  BookOpen,
  MessageSquare,
  Eye,
  Heart,
  Users,
} from "lucide-react";
import { supabase } from "../utils/supabase";

interface Props {
  onBack: () => void;
  onCreatePost: () => void;
  onViewPost: (postId: string) => void;
}

interface Post {
  id: string;
  title: string;
  content: string;
  post_type: "note" | "problem" | "discussion";
  element_symbol: string | null;
  tags: string[];
  view_count: number;
  like_count: number;
  created_at: string;
  user_id: string;
  is_notice?: boolean;
  profiles: {
    display_name: string;
    username: string;
    avatar_url: string;
  };
  comment_count?: number;
}

type SortType = "latest" | "popular" | "views";
type FilterType = "all" | "note" | "problem" | "discussion";

export function CommunityPage({ onBack, onCreatePost, onViewPost }: Props) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<SortType>("latest");
  const [filterBy, setFilterBy] = useState<FilterType>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [user, setUser] = useState<any | null>(null);

  useEffect(() => {
    loadUser();
    loadPosts();
  }, [sortBy, filterBy]);

  const loadUser = async () => {
    const { data } = await supabase.auth.getUser();
    setUser(data?.user || null);
  };

  const loadPosts = async () => {
    setLoading(true);
    try {
      // 먼저 프로필 조인 없이 게시글만 로드 (테스트)
      let query = supabase.from("posts").select("*").eq("is_public", true);

      // Filter by type
      if (filterBy !== "all") {
        query = query.eq("post_type", filterBy);
      }

      // Sort
      if (sortBy === "latest") {
        query = query.order("created_at", { ascending: false });
      } else if (sortBy === "popular") {
        query = query.order("like_count", { ascending: false });
      } else if (sortBy === "views") {
        query = query.order("view_count", { ascending: false });
      }

      query = query.limit(50);

      const { data, error } = await query;

      if (error) {
        console.error("❌ Supabase query error:", error);
        console.error("Error code:", error.code);
        console.error("Error message:", error.message);
        console.error("Error details:", error.details);
        throw error;
      }

      console.log("✅ Loaded posts:", data);
      console.log("Post count:", data?.length || 0);

      // 각 게시글에 대해 프로필 정보를 별도로 가져오기
      const postsWithProfiles = await Promise.all(
        (data || []).map(async (post: any) => {
          try {
            // 프로필 정보 가져오기
            const { data: profileData, error: profileError } = await supabase
              .from("profiles")
              .select("display_name, username, avatar_url")
              .eq("user_id", post.user_id)
              .single();

            if (profileError) {
              console.warn("프로필 로드 실패:", post.user_id, profileError);
            }

            // 댓글 수 가져오기
            const { count, error: countError } = await supabase
              .from("comments")
              .select("*", { count: "exact", head: true })
              .eq("post_id", post.id);

            if (countError) {
              console.warn("댓글 수 로드 실패:", post.id, countError);
            }

            return {
              ...post,
              profiles: profileData || {
                display_name: "익명",
                username: "unknown",
                avatar_url: "",
              },
              comment_count: count || 0,
            };
          } catch (innerError) {
            console.error("게시글 처리 중 오류:", post.id, innerError);
            return {
              ...post,
              profiles: {
                display_name: "익명",
                username: "unknown",
                avatar_url: "",
              },
              comment_count: 0,
            };
          }
        })
      );

      setPosts(postsWithProfiles);
    } catch (e: any) {
      console.error("❌ 게시글 로딩 오류:", e);
      console.error("Error name:", e.name);
      console.error("Error message:", e.message);
      console.error("Error code:", e.code);
      console.error("Error details:", e.details);
      console.error("Error hint:", e.hint);

      let errorMessage = "알 수 없는 오류";
      if (e.message) {
        errorMessage = e.message;
      }
      if (e.code === "42P01") {
        errorMessage =
          "테이블이 존재하지 않습니다. Supabase에서 community_tables.sql을 실행해주세요.";
      }

      alert("게시글을 불러오는 중 오류가 발생했습니다:\n\n" + errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const filteredPosts = posts.filter(
    (post) =>
      post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.tags.some((tag) =>
        tag.toLowerCase().includes(searchQuery.toLowerCase())
      )
  );

  // Separate notices from regular posts
  const noticePosts = filteredPosts.filter((post) => post.is_notice);
  const regularPosts = filteredPosts.filter((post) => !post.is_notice);

  const getPostTypeLabel = (type: string) => {
    switch (type) {
      case "note":
        return "📝 노트";
      case "problem":
        return "💡 문제";
      case "discussion":
        return "💬 토론";
      default:
        return type;
    }
  };

  const getPostTypeColor = (type: string) => {
    switch (type) {
      case "note":
        return "bg-blue-100 text-blue-700";
      case "problem":
        return "bg-green-100 text-green-700";
      case "discussion":
        return "bg-purple-100 text-purple-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-900 to-violet-900 text-white">
      {/* Header */}
      <div className="bg-black/30 backdrop-blur-lg border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={onBack}
                className="p-2 hover:bg-white/10 rounded-lg transition-all"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-indigo-500 to-violet-500 rounded-lg">
                  <Users className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold">커뮤니티</h1>
                  <p className="text-sm text-gray-300">
                    화학 학습 노트와 문제 풀이를 공유하고 소통하세요
                  </p>
                </div>
              </div>
            </div>

            {user && (
              <button
                onClick={onCreatePost}
                className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-lg font-bold hover:from-indigo-700 hover:to-violet-700 transition-all flex items-center gap-2 shadow-lg"
              >
                <Plus className="h-5 w-5" />글 쓰기
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search and Filters */}
        <div className="bg-white rounded-xl shadow-sm border p-6 mb-6">
          {/* Search */}
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="제목, 내용, 태그로 검색..."
                className="w-full pl-12 pr-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              />
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-gray-700">정렬:</span>
              <button
                onClick={() => setSortBy("latest")}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
                  sortBy === "latest"
                    ? "bg-purple-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                <Clock className="h-4 w-4 inline mr-1" />
                최신순
              </button>
              <button
                onClick={() => setSortBy("popular")}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
                  sortBy === "popular"
                    ? "bg-purple-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                <TrendingUp className="h-4 w-4 inline mr-1" />
                인기순
              </button>
              <button
                onClick={() => setSortBy("views")}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
                  sortBy === "views"
                    ? "bg-purple-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                <Eye className="h-4 w-4 inline mr-1" />
                조회순
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-gray-700">필터:</span>
              <button
                onClick={() => setFilterBy("all")}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
                  filterBy === "all"
                    ? "bg-purple-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                전체
              </button>
              <button
                onClick={() => setFilterBy("note")}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
                  filterBy === "note"
                    ? "bg-purple-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                📝 노트
              </button>
              <button
                onClick={() => setFilterBy("problem")}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
                  filterBy === "problem"
                    ? "bg-purple-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                💡 문제
              </button>
              <button
                onClick={() => setFilterBy("discussion")}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
                  filterBy === "discussion"
                    ? "bg-purple-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                💬 토론
              </button>
            </div>
          </div>
        </div>

        {/* Posts List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">게시글 로딩 중...</p>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border p-12 text-center">
            <BookOpen className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-800 mb-2">
              게시글이 없습니다
            </h3>
            <p className="text-gray-600 mb-6">첫 번째 게시글을 작성해보세요!</p>
            {user && (
              <button
                onClick={onCreatePost}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-bold hover:from-purple-700 hover:to-pink-700 transition-all"
              >
                글 쓰기
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Notice Posts */}
            {noticePosts.map((post) => (
              <div
                key={post.id}
                onClick={() => onViewPost(post.id)}
                className="bg-gradient-to-r from-red-50 to-orange-50 border-2 border-red-300 rounded-xl shadow-sm hover:shadow-lg transition-all cursor-pointer p-6"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-3 py-1 bg-red-600 text-white text-xs font-bold rounded-full">
                        🔔 공지사항
                      </span>
                      <span className="text-sm text-gray-600">
                        {getPostTypeLabel(post.post_type)}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">
                      {post.title}
                    </h3>
                    <p className="text-gray-600 line-clamp-2 mb-3">
                      {post.content}
                    </p>

                    {post.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-3">
                        {post.tags.map((tag, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-white/70 text-red-700 text-xs rounded-full"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <div className="flex items-center gap-1">
                        <Eye className="h-4 w-4" />
                        {post.view_count}
                      </div>
                      <div className="flex items-center gap-1">
                        <Heart className="h-4 w-4" />
                        {post.like_count}
                      </div>
                      <div className="flex items-center gap-1">
                        <MessageSquare className="h-4 w-4" />
                        {post.comment_count || 0}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-red-200">
                  {post.profiles.avatar_url ? (
                    <img
                      src={post.profiles.avatar_url}
                      alt={post.profiles.display_name}
                      className="w-6 h-6 rounded-full"
                    />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-red-200 flex items-center justify-center">
                      <span className="text-xs font-semibold text-red-700">
                        {post.profiles.display_name[0]}
                      </span>
                    </div>
                  )}
                  <span className="text-sm text-gray-700 font-medium">
                    {post.profiles.display_name}
                  </span>
                  <span className="text-xs text-gray-500">
                    {new Date(post.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}

            {/* Regular Posts */}
            {regularPosts.map((post) => (
              <div
                key={post.id}
                onClick={() => onViewPost(post.id)}
                className="bg-white rounded-xl shadow-sm border p-6 hover:shadow-md transition-all cursor-pointer"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-white font-bold">
                      {post.profiles?.avatar_url ? (
                        <img
                          src={post.profiles.avatar_url}
                          alt="Avatar"
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        post.profiles?.display_name?.charAt(0).toUpperCase() ||
                        "?"
                      )}
                    </div>
                    <div>
                      <div className="font-semibold text-gray-800">
                        {post.profiles?.display_name || "익명"}
                      </div>
                      <div className="text-xs text-gray-500">
                        {new Date(post.created_at).toLocaleDateString("ko-KR")}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${getPostTypeColor(
                      post.post_type
                    )}`}
                  >
                    {getPostTypeLabel(post.post_type)}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-gray-800 mb-2">
                  {post.title}
                </h3>
                <p className="text-gray-600 mb-4 line-clamp-2">
                  {post.content}
                </p>

                {post.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {post.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <div className="flex items-center gap-1">
                    <Eye className="h-4 w-4" />
                    {post.view_count}
                  </div>
                  <div className="flex items-center gap-1">
                    <Heart className="h-4 w-4" />
                    {post.like_count}
                  </div>
                  <div className="flex items-center gap-1">
                    <MessageSquare className="h-4 w-4" />
                    {post.comment_count || 0}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
