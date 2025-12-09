import React, { useState, useEffect } from "react";
import { ChevronLeft, Trophy, Keyboard, Target, Award } from "lucide-react";
import { Users } from "lucide-react";
import Leaderboard from "../components/Leaderboard";
import CardGameRatingLeaderboard from "../components/CardGameRatingLeaderboard";
import { TypingLeaderboard } from "../components/TypingLeaderboard";
import { QuizLeaderboard } from "../components/QuizLeaderboard";
import { supabase } from "../utils/supabase";

interface Props {
  onBack: () => void;
}

type TabType = "ionization-quiz" | "quiz" | "typing";

export function GlobalLeaderboardPage({ onBack }: Props) {
  const [activeTab, setActiveTab] = useState<TabType>("ionization-quiz");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    const { data } = await supabase.auth.getUser();
    setCurrentUserId(data?.user?.id || null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-red-900 to-rose-900 text-white">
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
                <div className="p-2 bg-gradient-to-br from-red-500 to-rose-500 rounded-lg">
                  <Trophy className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold">글로벌 랭킹</h1>
                  <p className="text-sm text-gray-300">
                    전 세계 사용자들의 점수를 확인하세요
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="bg-white rounded-xl shadow-sm border mb-6">
          <div className="flex border-b">
            <button
              onClick={() => setActiveTab("ionization-quiz")}
              className={`flex-1 px-6 py-4 flex items-center justify-center gap-2 font-semibold transition-all ${
                activeTab === "ionization-quiz"
                  ? "text-amber-600 border-b-2 border-amber-600 bg-amber-50"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              <Award className="h-5 w-5" />
              이온화 퀴즈
            </button>
            <button
              onClick={() => setActiveTab("quiz")}
              className={`flex-1 px-6 py-4 flex items-center justify-center gap-2 font-semibold transition-all ${
                activeTab === "quiz"
                  ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              <Users className="h-5 w-5" />
              카드 짝맞추기 레이팅
            </button>
            <button
              onClick={() => setActiveTab("typing")}
              className={`flex-1 px-6 py-4 flex items-center justify-center gap-2 font-semibold transition-all ${
                activeTab === "typing"
                  ? "text-pink-600 border-b-2 border-pink-600 bg-pink-50"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              <Keyboard className="h-5 w-5" />
              타이핑 게임
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          {activeTab === "ionization-quiz" && (
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Award className="h-5 w-5 text-amber-600" />
                이온화 퀴즈 랭킹
              </h3>
              <p className="text-gray-600 mb-6">
                이온화 퀴즈 점수를 기준으로 한 글로벌 순위입니다.
              </p>
              <QuizLeaderboard limit={100} quizType="all" />
            </div>
          )}

          {activeTab === "quiz" && (
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-600" />
                카드 짝맞추기 게임 레이팅 랭킹
              </h3>
              <p className="text-gray-600 mb-6">
                카드 짝맞추기 게임의 레이팅을 기준으로 한 글로벌 순위입니다.
              </p>
              <CardGameRatingLeaderboard limit={100} />
            </div>
          )}

          {activeTab === "typing" && (
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Keyboard className="h-5 w-5 text-pink-600" />
                원소 타이핑 게임 랭킹
              </h3>
              <p className="text-gray-600 mb-6">
                타이핑 게임 최고 점수를 기준으로 한 글로벌 순위입니다.
              </p>
              <TypingLeaderboard
                limit={100}
                currentUserId={currentUserId || undefined}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
