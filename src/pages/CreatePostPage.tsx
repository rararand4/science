import React, { useState, useEffect } from "react";
import { ChevronLeft, Save, Eye, EyeOff, Tag, BookOpen } from "lucide-react";
import { supabase } from "../utils/supabase";
import { getAllElements } from "../utils/elementUtils";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";

interface Props {
  onBack: () => void;
  onSuccess: () => void;
}

export function CreatePostPage({ onBack, onSuccess }: Props) {
  const [user, setUser] = useState<any | null>(null);
  const [userRole, setUserRole] = useState<string>("user");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [postType, setPostType] = useState<"note" | "problem" | "discussion">(
    "note"
  );
  const [elementSymbol, setElementSymbol] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [isNotice, setIsNotice] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const elements = getAllElements();

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    const { data } = await supabase.auth.getUser();
    if (!data?.user) {
      alert("로그인이 필요합니다.");
      onBack();
      return;
    }
    setUser(data.user);

    // Load user profile to check role
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("user_id", data.user.id)
      .single();

    console.log("👤 User email:", data.user.email);
    console.log("🔍 Profile data:", profile);
    console.log("⚠️ Profile error:", error);

    if (profile?.role) {
      setUserRole(profile.role);
      console.log("✅ User role set to:", profile.role);
    } else {
      console.log("❌ No role found, defaulting to 'user'");
    }
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleSave = async () => {
    if (!user) return;

    if (!title.trim()) {
      alert("제목을 입력해주세요.");
      return;
    }

    if (!content.trim()) {
      alert("내용을 입력해주세요.");
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.from("posts").insert({
        user_id: user.id,
        title: title.trim(),
        content: content.trim(),
        post_type: postType,
        element_symbol: elementSymbol || null,
        tags: tags,
        is_public: isPublic,
        is_notice: isNotice && userRole === "admin", // Only admins can create notices
      });

      if (error) throw error;

      alert(
        isPublic
          ? "게시글이 공개되었습니다!"
          : "게시글이 비공개로 저장되었습니다."
      );
      onSuccess();
    } catch (e: any) {
      console.error("게시글 저장 오류:", e);
      alert("게시글 저장 중 오류가 발생했습니다: " + e.message);
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 p-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors mb-4"
          >
            <ChevronLeft className="h-5 w-5" />
            뒤로 가기
          </button>
          <h1 className="text-4xl font-bold text-gray-800 mb-2">글 쓰기</h1>
          <p className="text-gray-600">
            나의 학습 노트나 문제 풀이를 공유하세요
          </p>
        </div>

        {/* Form */}
        <div className="bg-white rounded-2xl shadow-xl p-8 space-y-6">
          {/* Post Type */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              게시글 유형
            </label>
            <div className="flex gap-3">
              <button
                onClick={() => setPostType("note")}
                className={`flex-1 px-4 py-3 rounded-lg font-medium transition-all ${
                  postType === "note"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                📝 노트 정리
              </button>
              <button
                onClick={() => setPostType("problem")}
                className={`flex-1 px-4 py-3 rounded-lg font-medium transition-all ${
                  postType === "problem"
                    ? "bg-green-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                💡 문제 풀이
              </button>
              <button
                onClick={() => setPostType("discussion")}
                className={`flex-1 px-4 py-3 rounded-lg font-medium transition-all ${
                  postType === "discussion"
                    ? "bg-purple-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                💬 토론
              </button>
            </div>
          </div>

          {/* Element Selection (Optional) */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              관련 원소 (선택사항)
            </label>
            <select
              value={elementSymbol}
              onChange={(e) => setElementSymbol(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
            >
              <option value="">선택 안함</option>
              {elements.map((element: any) => (
                <option key={element.symbol} value={element.symbol}>
                  {element.symbol} - {element.name}
                </option>
              ))}
            </select>
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              제목
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="제목을 입력하세요"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
            />
          </div>

          {/* Content */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-semibold text-gray-700">
                내용
              </label>
              <button
                type="button"
                onClick={() => setShowPreview(!showPreview)}
                className="px-3 py-1 text-sm bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-all flex items-center gap-1.5"
              >
                <Eye className="h-4 w-4" />
                {showPreview ? "편집" : "미리보기"}
              </button>
            </div>

            {showPreview ? (
              <div className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-50 min-h-[400px]">
                <div className="prose prose-lg max-w-none prose-headings:text-gray-900 prose-a:text-blue-600 prose-strong:text-gray-900 prose-code:text-pink-600 prose-code:bg-pink-50 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-pre:bg-gray-900 prose-pre:text-gray-100">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    rehypePlugins={[rehypeRaw]}
                  >
                    {content ||
                      "*내용을 입력하면 여기에 미리보기가 표시됩니다*"}
                  </ReactMarkdown>
                </div>
              </div>
            ) : (
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="내용을 입력하세요...&#10;&#10;마크다운 문법 지원:&#10;# 제목&#10;**굵게** *기울임*&#10;- 목록&#10;[링크](URL)&#10;```코드블록```"
                rows={15}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none resize-none font-mono"
              />
            )}
            <p className="mt-1 text-xs text-gray-500">
              마크다운 문법을 사용할 수 있습니다 (제목, 굵게, 기울임, 링크,
              코드블록 등)
            </p>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              태그
            </label>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="태그 입력 후 Enter"
                className="flex-1 px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              />
              <button
                onClick={handleAddTag}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-all"
              >
                <Tag className="h-5 w-5" />
              </button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {tags.map((tag, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm flex items-center gap-2"
                  >
                    #{tag}
                    <button
                      onClick={() => handleRemoveTag(tag)}
                      className="hover:text-purple-900"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Public/Private Toggle */}
          <div className="border-t border-gray-200 pt-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-1">
                  공개 설정
                </h3>
                <p className="text-xs text-gray-500">
                  {isPublic
                    ? "모든 사용자가 이 게시글을 볼 수 있습니다"
                    : "나만 볼 수 있는 비공개 게시글입니다"}
                </p>
              </div>
              <button
                onClick={() => setIsPublic(!isPublic)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                  isPublic
                    ? "bg-green-600 text-white"
                    : "bg-gray-200 text-gray-700"
                }`}
              >
                {isPublic ? (
                  <>
                    <Eye className="h-5 w-5" />
                    공개
                  </>
                ) : (
                  <>
                    <EyeOff className="h-5 w-5" />
                    비공개
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Notice Toggle (Admin Only) */}
          {userRole === "admin" && (
            <div className="border-t-2 border-red-200 pt-6 bg-gradient-to-r from-red-50 to-orange-50 p-6 rounded-xl">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-red-700 mb-2 flex items-center gap-2">
                    <span className="text-2xl">🔔</span>
                    공지사항으로 등록
                  </h3>
                  <p className="text-sm text-gray-700">
                    {isNotice
                      ? "✅ 이 게시글은 상단에 고정되어 모든 사용자에게 표시됩니다"
                      : "일반 게시글로 작성됩니다"}
                  </p>
                </div>
                <button
                  onClick={() => setIsNotice(!isNotice)}
                  className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-lg transition-all shadow-lg transform hover:scale-105 ${
                    isNotice
                      ? "bg-red-600 text-white ring-4 ring-red-200 animate-pulse"
                      : "bg-white text-gray-700 border-2 border-gray-300 hover:border-red-400"
                  }`}
                >
                  {isNotice ? (
                    <>
                      <span className="text-xl">📢</span>
                      공지사항
                    </>
                  ) : (
                    <>
                      <span className="text-xl">📝</span>
                      일반 게시글
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Debug Info - Remove after testing */}
          <div className="border-t border-gray-200 pt-6 bg-gray-50 p-4 rounded-lg">
            <p className="text-xs text-gray-600">
              디버그: userRole = "{userRole}" | isAdmin ={" "}
              {userRole === "admin" ? "✅ true" : "❌ false"}
            </p>
          </div>

          {/* Submit Button */}
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-bold hover:from-purple-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {saving ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                저장 중...
              </>
            ) : (
              <>
                <Save className="h-5 w-5" />
                {isPublic ? "게시글 공개" : "비공개로 저장"}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
