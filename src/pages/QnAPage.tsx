import React, { useState, useEffect } from "react";
import {
  ChevronLeft,
  Plus,
  Search,
  HelpCircle,
  CheckCircle,
  Eye,
  MessageCircle,
  Clock,
} from "lucide-react";
import { supabase } from "../utils/supabase";

interface Props {
  onBack: () => void;
  onAskQuestion: () => void;
  onViewQuestion: (questionId: string) => void;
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
  profiles: {
    display_name: string;
    username: string;
    avatar_url: string;
  };
  answer_count: number;
  image_count: number;
}

type FilterType = "all" | "unsolved" | "solved";

export function QnAPage({ onBack, onAskQuestion, onViewQuestion }: Props) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterBy, setFilterBy] = useState<FilterType>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [user, setUser] = useState<any | null>(null);

  useEffect(() => {
    loadUser();
    loadQuestions();
  }, [filterBy]);

  const loadUser = async () => {
    const { data } = await supabase.auth.getUser();
    setUser(data?.user || null);
  };

  const loadQuestions = async () => {
    setLoading(true);
    try {
      let query = supabase.from("questions").select("*");

      // Filter by solved status
      if (filterBy === "unsolved") {
        query = query.eq("is_solved", false);
      } else if (filterBy === "solved") {
        query = query.eq("is_solved", true);
      }

      query = query.order("created_at", { ascending: false }).limit(50);

      const { data, error } = await query;

      if (error) throw error;

      // Load additional data for each question
      const questionsWithData = await Promise.all(
        (data || []).map(async (question: any) => {
          // Get profile
          const { data: profileData } = await supabase
            .from("profiles")
            .select("display_name, username, avatar_url")
            .eq("user_id", question.user_id)
            .single();

          // Get answer count
          const { count: answerCount } = await supabase
            .from("answers")
            .select("*", { count: "exact", head: true })
            .eq("question_id", question.id);

          // Get image count
          const { count: imageCount } = await supabase
            .from("question_images")
            .select("*", { count: "exact", head: true })
            .eq("question_id", question.id);

          return {
            ...question,
            profiles: profileData || {
              display_name: "익명",
              username: "unknown",
              avatar_url: "",
            },
            answer_count: answerCount || 0,
            image_count: imageCount || 0,
          };
        })
      );

      setQuestions(questionsWithData);
    } catch (e: any) {
      console.error("질문 로딩 오류:", e);
      alert("질문을 불러오는 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const filteredQuestions = questions.filter(
    (q) =>
      q.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-teal-900 to-cyan-900 text-white">
      {/* Header */}
      <div className="bg-black/30 backdrop-blur-lg border-b border-white/10">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={onBack}
                className="p-2 hover:bg-white/10 rounded-lg transition-all"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-teal-500 to-cyan-500 rounded-lg">
                  <HelpCircle className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold">Q&A</h1>
                  <p className="text-sm text-gray-300">
                    질문하고 답변을 받아보세요
                  </p>
                </div>
              </div>
            </div>

            {user && (
              <button
                onClick={onAskQuestion}
                className="px-6 py-3 bg-gradient-to-r from-teal-600 to-cyan-600 text-white rounded-lg font-bold hover:from-teal-700 hover:to-cyan-700 transition-all flex items-center gap-2 shadow-lg"
              >
                <Plus className="h-5 w-5" />
                질문하기
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto p-8">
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
                placeholder="질문 검색..."
                className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
            </div>
          </div>

          {/* Filters */}
          <div className="flex gap-2">
            <button
              onClick={() => setFilterBy("all")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filterBy === "all"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              전체
            </button>
            <button
              onClick={() => setFilterBy("unsolved")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filterBy === "unsolved"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              미해결
            </button>
            <button
              onClick={() => setFilterBy("solved")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filterBy === "solved"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              해결됨
            </button>
          </div>
        </div>

        {/* Questions List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">질문 로딩 중...</p>
          </div>
        ) : filteredQuestions.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border p-12 text-center">
            <HelpCircle className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-700 mb-2">
              질문이 없습니다
            </h3>
            <p className="text-gray-500 mb-6">첫 번째 질문을 올려보세요!</p>
            {user && (
              <button
                onClick={onAskQuestion}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-bold hover:from-blue-700 hover:to-indigo-700 transition-all"
              >
                질문하기
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredQuestions.map((question) => (
              <div
                key={question.id}
                onClick={() => onViewQuestion(question.id)}
                className={`bg-white rounded-xl shadow-sm border p-6 hover:shadow-md transition-all cursor-pointer ${
                  question.is_solved ? "border-l-4 border-l-green-500" : ""
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      {question.is_solved ? (
                        <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full flex items-center gap-1">
                          <CheckCircle className="h-3 w-3" />
                          해결됨
                        </span>
                      ) : (
                        <span className="px-3 py-1 bg-orange-100 text-orange-700 text-xs font-bold rounded-full">
                          미해결
                        </span>
                      )}
                      {question.subject && (
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                          {question.subject}
                        </span>
                      )}
                      {question.image_count > 0 && (
                        <span className="text-xs text-gray-500">
                          📷 {question.image_count}
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2">
                      {question.title}
                    </h3>
                    <p className="text-gray-600 line-clamp-2 mb-3">
                      {question.description}
                    </p>

                    {/* Stats */}
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <div className="flex items-center gap-1">
                        <Eye className="h-4 w-4" />
                        {question.view_count}
                      </div>
                      <div className="flex items-center gap-1">
                        <MessageCircle className="h-4 w-4" />
                        {question.answer_count}
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {new Date(question.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Author */}
                <div className="flex items-center gap-2 pt-3 border-t">
                  {question.profiles.avatar_url ? (
                    <img
                      src={question.profiles.avatar_url}
                      alt={question.profiles.display_name}
                      className="w-6 h-6 rounded-full"
                    />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-blue-200 flex items-center justify-center">
                      <span className="text-xs font-semibold text-blue-700">
                        {question.profiles.display_name[0]}
                      </span>
                    </div>
                  )}
                  <span className="text-sm text-gray-700 font-medium">
                    {question.profiles.display_name}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
