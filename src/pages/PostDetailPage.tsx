import React, { useState, useEffect } from "react";
import {
  ChevronLeft,
  Heart,
  MessageSquare,
  Eye,
  Send,
  Trash2,
  Edit,
} from "lucide-react";
import { supabase } from "../utils/supabase";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";

interface Props {
  postId: string;
  onBack: () => void;
}

interface Post {
  id: string;
  title: string;
  content: string;
  post_type: string;
  element_symbol: string | null;
  tags: string[];
  view_count: number;
  like_count: number;
  is_public: boolean;
  created_at: string;
  updated_at: string;
  user_id: string;
  profiles: {
    display_name: string;
    username: string;
    avatar_url: string;
  };
}

interface Comment {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  profiles: {
    display_name: string;
    username: string;
    avatar_url: string;
  };
}

export function PostDetailPage({ postId, onBack }: Props) {
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any | null>(null);
  const [newComment, setNewComment] = useState("");
  const [isLiked, setIsLiked] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState("");
  const [editedContent, setEditedContent] = useState("");

  useEffect(() => {
    loadUser();
    loadPost();
    loadComments();
    checkLikeStatus();
  }, [postId]);

  const loadUser = async () => {
    const { data } = await supabase.auth.getUser();
    setUser(data?.user || null);
  };

  const loadPost = async () => {
    setLoading(true);
    try {
      // Increment view count
      await supabase.rpc("increment_post_view", { post_uuid: postId });

      // 게시글 로드 (프로필 정보 별도로 가져오기)
      const { data: postData, error } = await supabase
        .from("posts")
        .select("*")
        .eq("id", postId)
        .single();

      if (error) throw error;

      // 프로필 정보 별도로 가져오기
      const { data: profileData } = await supabase
        .from("profiles")
        .select("display_name, username, avatar_url")
        .eq("user_id", postData.user_id)
        .single();

      setPost({
        ...postData,
        profiles: profileData || {
          display_name: "익명",
          username: "unknown",
          avatar_url: "",
        },
      });

      // Set initial edit values
      setEditedTitle(postData.title);
      setEditedContent(postData.content);
    } catch (e: any) {
      console.error("게시글 로딩 오류:", e);
      alert("게시글을 불러오는 중 오류가 발생했습니다.");
      onBack();
    } finally {
      setLoading(false);
    }
  };

  const loadComments = async () => {
    try {
      // 댓글 로드 (프로필 정보 별도로 가져오기)
      const { data: commentsData, error } = await supabase
        .from("comments")
        .select("*")
        .eq("post_id", postId)
        .is("parent_id", null)
        .order("created_at", { ascending: true });

      if (error) throw error;

      // 각 댓글에 대해 프로필 정보 가져오기
      const commentsWithProfiles = await Promise.all(
        (commentsData || []).map(async (comment: any) => {
          const { data: profileData } = await supabase
            .from("profiles")
            .select("display_name, username, avatar_url")
            .eq("user_id", comment.user_id)
            .single();

          return {
            ...comment,
            profiles: profileData || {
              display_name: "익명",
              username: "unknown",
              avatar_url: "",
            },
          };
        })
      );

      setComments(commentsWithProfiles);
    } catch (e: any) {
      console.error("댓글 로딩 오류:", e);
    }
  };

  const checkLikeStatus = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from("post_likes")
        .select("*")
        .eq("post_id", postId)
        .eq("user_id", user.id)
        .single();

      setIsLiked(!!data);
    } catch (e: any) {
      // No like found
    }
  };

  const handleLike = async () => {
    if (!user) {
      alert("로그인이 필요합니다.");
      return;
    }

    try {
      if (isLiked) {
        // Unlike
        await supabase
          .from("post_likes")
          .delete()
          .eq("post_id", postId)
          .eq("user_id", user.id);
        setIsLiked(false);
      } else {
        // Like
        await supabase.from("post_likes").insert({
          post_id: postId,
          user_id: user.id,
        });
        setIsLiked(true);
      }

      // Reload post to update like count
      loadPost();
    } catch (e: any) {
      console.error("좋아요 오류:", e);
      alert("좋아요 처리 중 오류가 발생했습니다.");
    }
  };

  const handleSubmitComment = async () => {
    if (!user) {
      alert("로그인이 필요합니다.");
      return;
    }

    if (!newComment.trim()) {
      alert("댓글 내용을 입력해주세요.");
      return;
    }

    setSubmittingComment(true);
    try {
      const { error } = await supabase.from("comments").insert({
        post_id: postId,
        user_id: user.id,
        content: newComment.trim(),
      });

      if (error) throw error;

      setNewComment("");
      loadComments();
    } catch (e: any) {
      console.error("댓글 작성 오류:", e);
      alert("댓글 작성 중 오류가 발생했습니다.");
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm("댓글을 삭제하시겠습니까?")) return;

    try {
      const { error } = await supabase
        .from("comments")
        .delete()
        .eq("id", commentId);

      if (error) throw error;

      loadComments();
    } catch (e: any) {
      console.error("댓글 삭제 오류:", e);
      alert("댓글 삭제 중 오류가 발생했습니다.");
    }
  };

  const handleDeletePost = async () => {
    if (!confirm("게시글을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다."))
      return;

    try {
      const { error } = await supabase.from("posts").delete().eq("id", postId);

      if (error) throw error;

      alert("게시글이 삭제되었습니다.");
      onBack();
    } catch (e: any) {
      console.error("게시글 삭제 오류:", e);
      alert("게시글 삭제 중 오류가 발생했습니다.");
    }
  };

  const handleEditPost = async () => {
    if (!editedTitle.trim()) {
      alert("제목을 입력해주세요.");
      return;
    }

    if (!editedContent.trim()) {
      alert("내용을 입력해주세요.");
      return;
    }

    try {
      const { error } = await supabase
        .from("posts")
        .update({
          title: editedTitle.trim(),
          content: editedContent.trim(),
        })
        .eq("id", postId);

      if (error) throw error;

      alert("게시글이 수정되었습니다.");
      setIsEditing(false);
      loadPost();
    } catch (e: any) {
      console.error("게시글 수정 오류:", e);
      alert("게시글 수정 중 오류가 발생했습니다.");
    }
  };

  if (loading || !post) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50 p-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">게시글 로딩 중...</p>
          </div>
        </div>
      </div>
    );
  }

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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors mb-6"
        >
          <ChevronLeft className="h-5 w-5" />
          목록으로
        </button>

        {/* Post */}
        <div className="bg-white rounded-xl shadow-sm border p-8 mb-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <span
              className={`px-3 py-1 rounded-full text-sm font-semibold ${getPostTypeColor(
                post.post_type
              )}`}
            >
              {getPostTypeLabel(post.post_type)}
            </span>
            <div className="flex items-center gap-4">
              {/* Stats */}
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
                  {comments.length}
                </div>
              </div>

              {/* Edit/Delete Buttons (Only for post author) */}
              {user && user.id === post.user_id && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setIsEditing(!isEditing);
                      if (!isEditing) {
                        setEditedTitle(post.title);
                        setEditedContent(post.content);
                      }
                    }}
                    className="px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all flex items-center gap-1.5 text-sm font-medium"
                  >
                    <Edit className="h-4 w-4" />
                    {isEditing ? "취소" : "수정"}
                  </button>
                  <button
                    onClick={handleDeletePost}
                    className="px-3 py-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-all flex items-center gap-1.5 text-sm font-medium"
                  >
                    <Trash2 className="h-4 w-4" />
                    삭제
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Title - Editable */}
          {isEditing ? (
            <input
              type="text"
              value={editedTitle}
              onChange={(e) => setEditedTitle(e.target.value)}
              className="w-full text-3xl font-bold text-gray-800 mb-4 px-4 py-2 border-2 border-blue-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          ) : (
            <h1 className="text-3xl font-bold text-gray-800 mb-4">
              {post.title}
            </h1>
          )}

          {/* Author Info */}
          <div className="flex items-center gap-3 mb-6 pb-6 border-b">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-white font-bold">
              {post.profiles?.avatar_url ? (
                <img
                  src={post.profiles.avatar_url}
                  alt="Avatar"
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                post.profiles?.display_name?.charAt(0).toUpperCase() || "?"
              )}
            </div>
            <div>
              <div className="font-semibold text-gray-800">
                {post.profiles?.display_name || "익명"}
              </div>
              <div className="text-sm text-gray-500">
                {new Date(post.created_at).toLocaleString("ko-KR")}
              </div>
            </div>
          </div>

          {/* Content - Editable */}
          {isEditing ? (
            <div className="mb-6">
              <textarea
                value={editedContent}
                onChange={(e) => setEditedContent(e.target.value)}
                rows={15}
                className="w-full px-4 py-3 border-2 border-blue-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-gray-700"
              />
              <div className="flex gap-2 mt-4">
                <button
                  onClick={handleEditPost}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all font-semibold"
                >
                  저장
                </button>
                <button
                  onClick={() => {
                    setIsEditing(false);
                    setEditedTitle(post.title);
                    setEditedContent(post.content);
                  }}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-all font-semibold"
                >
                  취소
                </button>
              </div>
            </div>
          ) : (
            <div className="prose prose-lg max-w-none mb-6 prose-headings:text-gray-900 prose-a:text-blue-600 prose-strong:text-gray-900 prose-code:text-pink-600 prose-code:bg-pink-50 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-pre:bg-gray-900 prose-pre:text-gray-100">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeRaw]}
              >
                {post.content}
              </ReactMarkdown>
            </div>
          )}

          {/* Tags (only show in view mode) */}
          {!isEditing && post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-6">
              {post.tags.map((tag, index) => (
                <span
                  key={index}
                  className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Like Button */}
          <button
            onClick={handleLike}
            className={`w-full py-3 rounded-lg font-semibold transition-all flex items-center justify-center gap-2 ${
              isLiked
                ? "bg-pink-600 text-white hover:bg-pink-700"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            <Heart className={`h-5 w-5 ${isLiked ? "fill-current" : ""}`} />
            {isLiked ? "좋아요 취소" : "좋아요"}
          </button>
        </div>

        {/* Comments Section */}
        <div className="bg-white rounded-xl shadow-sm border p-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <MessageSquare className="h-6 w-6" />
            댓글 {comments.length}개
          </h2>

          {/* Comment Input */}
          {user && (
            <div className="mb-8">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="댓글을 입력하세요..."
                rows={3}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none resize-none mb-3"
              />
              <div className="flex justify-end">
                <button
                  onClick={handleSubmitComment}
                  disabled={submittingComment}
                  className="px-6 py-2 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  <Send className="h-4 w-4" />
                  {submittingComment ? "작성 중..." : "댓글 작성"}
                </button>
              </div>
            </div>
          )}

          {/* Comments List */}
          {comments.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              첫 댓글을 작성해보세요!
            </div>
          ) : (
            <div className="space-y-4">
              {comments.map((comment) => (
                <div
                  key={comment.id}
                  className="border-b border-gray-200 pb-4 last:border-0"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                      {comment.profiles?.avatar_url ? (
                        <img
                          src={comment.profiles.avatar_url}
                          alt="Avatar"
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        comment.profiles?.display_name
                          ?.charAt(0)
                          .toUpperCase() || "?"
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <span className="font-semibold text-gray-800">
                            {comment.profiles?.display_name || "익명"}
                          </span>
                          <span className="text-sm text-gray-500 ml-2">
                            {new Date(comment.created_at).toLocaleString(
                              "ko-KR"
                            )}
                          </span>
                        </div>
                        {user && user.id === comment.user_id && (
                          <button
                            onClick={() => handleDeleteComment(comment.id)}
                            className="text-red-600 hover:text-red-700 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      <p className="text-gray-700">{comment.content}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
