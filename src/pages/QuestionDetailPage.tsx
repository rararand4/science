import React, { useState, useEffect } from "react";
import {
  ChevronLeft,
  Send,
  CheckCircle,
  ThumbsUp,
  Eye,
  Clock,
  Award,
  Trash2,
  Edit,
} from "lucide-react";
import { supabase } from "../utils/supabase";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";

interface Props {
  questionId: string;
  onBack: () => void;
}

interface Question {
  id: string;
  title: string;
  description: string;
  subject: string | null;
  is_solved: boolean;
  view_count: number;
  created_at: string;
  user_id: string;
  accepted_answer_id: string | null;
  profiles: {
    display_name: string;
    username: string;
    avatar_url: string;
  };
}

interface QuestionImage {
  id: string;
  image_url: string;
  display_order: number;
}

interface Answer {
  id: string;
  content: string;
  is_accepted: boolean;
  like_count: number;
  created_at: string;
  user_id: string;
  profiles: {
    display_name: string;
    username: string;
    avatar_url: string;
  };
  isLiked?: boolean;
}

export function QuestionDetailPage({ questionId, onBack }: Props) {
  const [question, setQuestion] = useState<Question | null>(null);
  const [images, setImages] = useState<QuestionImage[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any | null>(null);
  const [newAnswer, setNewAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState("");
  const [editedDescription, setEditedDescription] = useState("");

  useEffect(() => {
    loadUser();
    loadQuestion();
    loadImages();
    loadAnswers();
  }, [questionId]);

  const loadUser = async () => {
    const { data } = await supabase.auth.getUser();
    setUser(data?.user || null);
  };

  const loadQuestion = async () => {
    setLoading(true);
    try {
      // Increment view count
      await supabase.rpc("increment_question_view", {
        question_uuid: questionId,
      });

      // Load question
      const { data: questionData, error } = await supabase
        .from("questions")
        .select("*")
        .eq("id", questionId)
        .single();

      if (error) throw error;

      // Load profile
      const { data: profileData } = await supabase
        .from("profiles")
        .select("display_name, username, avatar_url")
        .eq("user_id", questionData.user_id)
        .single();

      setQuestion({
        ...questionData,
        profiles: profileData || {
          display_name: "익명",
          username: "unknown",
          avatar_url: "",
        },
      });
    } catch (e: any) {
      console.error("질문 로딩 오류:", e);
      alert("질문을 불러오는 중 오류가 발생했습니다.");
      onBack();
    } finally {
      setLoading(false);
    }
  };

  const loadImages = async () => {
    try {
      const { data, error } = await supabase
        .from("question_images")
        .select("*")
        .eq("question_id", questionId)
        .order("display_order");

      if (error) throw error;
      setImages(data || []);
    } catch (e: any) {
      console.error("이미지 로딩 오류:", e);
    }
  };

  const loadAnswers = async () => {
    try {
      const { data: answersData, error } = await supabase
        .from("answers")
        .select("*")
        .eq("question_id", questionId)
        .order("is_accepted", { ascending: false })
        .order("like_count", { ascending: false });

      if (error) throw error;

      // Load profiles and like status for each answer
      const answersWithData = await Promise.all(
        (answersData || []).map(async (answer: any) => {
          const { data: profileData } = await supabase
            .from("profiles")
            .select("display_name, username, avatar_url")
            .eq("user_id", answer.user_id)
            .single();

          let isLiked = false;
          if (user) {
            const { data: likeData } = await supabase
              .from("answer_likes")
              .select("*")
              .eq("answer_id", answer.id)
              .eq("user_id", user.id)
              .single();
            isLiked = !!likeData;
          }

          return {
            ...answer,
            profiles: profileData || {
              display_name: "익명",
              username: "unknown",
              avatar_url: "",
            },
            isLiked,
          };
        })
      );

      setAnswers(answersWithData);
    } catch (e: any) {
      console.error("답변 로딩 오류:", e);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!user) {
      alert("로그인이 필요합니다.");
      return;
    }

    if (!newAnswer.trim()) {
      alert("답변 내용을 입력해주세요.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.from("answers").insert({
        question_id: questionId,
        user_id: user.id,
        content: newAnswer.trim(),
      });

      if (error) throw error;

      setNewAnswer("");
      loadAnswers();
      alert("답변이 등록되었습니다!");
    } catch (e: any) {
      console.error("답변 등록 오류:", e);
      alert("답변 등록 중 오류가 발생했습니다.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLikeAnswer = async (
    answerId: string,
    currentlyLiked: boolean
  ) => {
    if (!user) {
      alert("로그인이 필요합니다.");
      return;
    }

    try {
      if (currentlyLiked) {
        // Unlike
        await supabase
          .from("answer_likes")
          .delete()
          .eq("answer_id", answerId)
          .eq("user_id", user.id);
      } else {
        // Like
        await supabase.from("answer_likes").insert({
          answer_id: answerId,
          user_id: user.id,
        });
      }

      loadAnswers();
    } catch (e: any) {
      console.error("좋아요 오류:", e);
    }
  };

  const handleAcceptAnswer = async (answerId: string) => {
    if (!user || !question || question.user_id !== user.id) {
      alert("질문 작성자만 답변을 채택할 수 있습니다.");
      return;
    }

    if (!confirm("이 답변을 채택하시겠습니까?")) return;

    try {
      await supabase.rpc("accept_answer", {
        p_question_id: questionId,
        p_answer_id: answerId,
      });

      alert("답변이 채택되었습니다!");
      loadQuestion();
      loadAnswers();
    } catch (e: any) {
      console.error("답변 채택 오류:", e);
      alert("답변 채택 중 오류가 발생했습니다.");
    }
  };

  const handleDeleteAnswer = async (answerId: string) => {
    if (!confirm("답변을 삭제하시겠습니까?")) return;

    try {
      await supabase.from("answers").delete().eq("id", answerId);
      loadAnswers();
    } catch (e: any) {
      console.error("답변 삭제 오류:", e);
      alert("답변 삭제 중 오류가 발생했습니다.");
    }
  };

  const handleEditQuestion = () => {
    if (!question) return;
    setEditedTitle(question.title);
    setEditedDescription(question.description);
    setIsEditing(true);
  };

  const handleSaveEdit = async () => {
    if (!editedTitle.trim() || !editedDescription.trim()) {
      alert("제목과 설명을 모두 입력해주세요.");
      return;
    }

    try {
      const { error } = await supabase
        .from("questions")
        .update({
          title: editedTitle.trim(),
          description: editedDescription.trim(),
        })
        .eq("id", questionId);

      if (error) throw error;

      alert("질문이 수정되었습니다.");
      setIsEditing(false);
      loadQuestion();
    } catch (e: any) {
      console.error("질문 수정 오류:", e);
      alert("질문 수정 중 오류가 발생했습니다.");
    }
  };

  const handleDeleteQuestion = async () => {
    if (!confirm("질문을 삭제하시겠습니까? 모든 답변도 함께 삭제됩니다.")) {
      return;
    }

    try {
      // Delete images from storage
      for (const img of images) {
        const path = img.image_url.split("/").slice(-2).join("/");
        await supabase.storage.from("question-images").remove([path]);
      }

      // Delete question (cascades to images and answers)
      const { error } = await supabase
        .from("questions")
        .delete()
        .eq("id", questionId);

      if (error) throw error;

      alert("질문이 삭제되었습니다.");
      onBack();
    } catch (e: any) {
      console.error("질문 삭제 오류:", e);
      alert("질문 삭제 중 오류가 발생했습니다.");
    }
  };

  if (loading || !question) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-8">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">질문 로딩 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <button
          onClick={onBack}
          className="mb-6 px-4 py-2 bg-white text-gray-700 rounded-lg font-semibold hover:bg-gray-100 transition-all flex items-center gap-2"
        >
          <ChevronLeft className="h-5 w-5" />
          목록으로
        </button>

        {/* Question */}
        <div className="bg-white rounded-xl shadow-lg border p-8 mb-6">
          {/* Status Badge */}
          <div className="flex items-center gap-2 mb-4">
            {question.is_solved ? (
              <span className="px-3 py-1 bg-green-100 text-green-700 text-sm font-bold rounded-full flex items-center gap-1">
                <CheckCircle className="h-4 w-4" />
                해결됨
              </span>
            ) : (
              <span className="px-3 py-1 bg-orange-100 text-orange-700 text-sm font-bold rounded-full">
                미해결
              </span>
            )}
            {question.subject && (
              <span className="px-3 py-1 bg-blue-100 text-blue-700 text-sm rounded-full">
                {question.subject}
              </span>
            )}
          </div>

          {/* Title */}
          <h1 className="text-3xl font-bold text-gray-800 mb-4">
            {question.title}
          </h1>

          {/* Author Info */}
          <div className="flex items-center justify-between mb-6 pb-6 border-b">
            <div className="flex items-center gap-3">
              {question.profiles.avatar_url ? (
                <img
                  src={question.profiles.avatar_url}
                  alt={question.profiles.display_name}
                  className="w-10 h-10 rounded-full"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-blue-200 flex items-center justify-center">
                  <span className="text-sm font-semibold text-blue-700">
                    {question.profiles.display_name[0]}
                  </span>
                </div>
              )}
              <div>
                <div className="font-semibold text-gray-800">
                  {question.profiles.display_name}
                </div>
                <div className="text-sm text-gray-500 flex items-center gap-2">
                  <Clock className="h-3 w-3" />
                  {new Date(question.created_at).toLocaleString("ko-KR")}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Eye className="h-4 w-4" />
                조회 {question.view_count}
              </div>
              {/* Edit/Delete Buttons (only for question owner) */}
              {user && question.user_id === user.id && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleEditQuestion}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={handleDeleteQuestion}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Edit Mode */}
          {isEditing ? (
            <div className="mb-6 space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  제목
                </label>
                <input
                  type="text"
                  value={editedTitle}
                  onChange={(e) => setEditedTitle(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  설명
                </label>
                <textarea
                  value={editedDescription}
                  onChange={(e) => setEditedDescription(e.target.value)}
                  rows={10}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleSaveEdit}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-all"
                >
                  저장
                </button>
                <button
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-all"
                >
                  취소
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Description */}
              <div className="prose prose-lg max-w-none mb-6">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  rehypePlugins={[rehypeRaw]}
                >
                  {question.description}
                </ReactMarkdown>
              </div>
            </>
          )}

          {/* Images */}
          {images.length > 0 && (
            <div className="grid grid-cols-2 gap-4 mb-6">
              {images.map((img) => (
                <img
                  key={img.id}
                  src={img.image_url}
                  alt="Question image"
                  className="w-full rounded-lg border-2 border-gray-200 cursor-pointer hover:border-blue-400 transition-all"
                  onClick={() => window.open(img.image_url, "_blank")}
                />
              ))}
            </div>
          )}
        </div>

        {/* Answers Section */}
        <div className="bg-white rounded-xl shadow-lg border p-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">
            답변 {answers.length}개
          </h2>

          {/* Answer List */}
          <div className="space-y-6 mb-8">
            {answers.map((answer) => (
              <div
                key={answer.id}
                className={`border rounded-lg p-6 ${
                  answer.is_accepted
                    ? "border-green-400 bg-green-50"
                    : "border-gray-200"
                }`}
              >
                {answer.is_accepted && (
                  <div className="flex items-center gap-2 text-green-700 font-bold mb-4">
                    <Award className="h-5 w-5" />
                    채택된 답변
                  </div>
                )}

                {/* Author */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    {answer.profiles.avatar_url ? (
                      <img
                        src={answer.profiles.avatar_url}
                        alt={answer.profiles.display_name}
                        className="w-8 h-8 rounded-full"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-indigo-200 flex items-center justify-center">
                        <span className="text-xs font-semibold text-indigo-700">
                          {answer.profiles.display_name[0]}
                        </span>
                      </div>
                    )}
                    <div>
                      <div className="font-semibold text-gray-800 text-sm">
                        {answer.profiles.display_name}
                      </div>
                      <div className="text-xs text-gray-500">
                        {new Date(answer.created_at).toLocaleString("ko-KR")}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {/* Like Button */}
                    <button
                      onClick={() =>
                        handleLikeAnswer(answer.id, answer.isLiked || false)
                      }
                      className={`flex items-center gap-1 px-3 py-1.5 rounded-lg transition-all ${
                        answer.isLiked
                          ? "bg-pink-100 text-pink-600"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      <ThumbsUp className="h-4 w-4" />
                      <span className="text-sm font-medium">
                        {answer.like_count}
                      </span>
                    </button>

                    {/* Accept Button (only for question owner) */}
                    {user &&
                      question.user_id === user.id &&
                      !question.is_solved && (
                        <button
                          onClick={() => handleAcceptAnswer(answer.id)}
                          className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-all"
                        >
                          채택
                        </button>
                      )}

                    {/* Delete Button (only for answer owner) */}
                    {user && answer.user_id === user.id && (
                      <button
                        onClick={() => handleDeleteAnswer(answer.id)}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className="prose max-w-none">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    rehypePlugins={[rehypeRaw]}
                  >
                    {answer.content}
                  </ReactMarkdown>
                </div>
              </div>
            ))}

            {answers.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                아직 답변이 없습니다. 첫 번째 답변을 작성해보세요!
              </div>
            )}
          </div>

          {/* Answer Input */}
          {user && (
            <div className="border-t pt-6">
              <h3 className="font-bold text-lg text-gray-800 mb-4">
                답변 작성
              </h3>
              <textarea
                value={newAnswer}
                onChange={(e) => setNewAnswer(e.target.value)}
                placeholder="답변을 입력하세요... (마크다운 지원)"
                rows={6}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
              />
              <button
                onClick={handleSubmitAnswer}
                disabled={submitting}
                className="mt-4 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-bold hover:from-blue-700 hover:to-indigo-700 transition-all disabled:opacity-50 flex items-center gap-2"
              >
                {submitting ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    등록 중...
                  </>
                ) : (
                  <>
                    <Send className="h-5 w-5" />
                    답변 등록
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
