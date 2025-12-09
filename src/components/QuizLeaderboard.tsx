import React, { useState, useEffect } from "react";
import { Trophy, Medal, Award, Crown } from "lucide-react";
import { supabase } from "../utils/supabase";

interface QuizLeaderboardEntry {
  user_id: string;
  display_name: string;
  username: string;
  avatar_url: string | null;
  best_score: number;
  total_questions: number;
  quiz_type: string;
  last_played: string;
}

interface QuizLeaderboardProps {
  limit?: number;
  quizType?: "practice" | "mock-exam" | "all";
}

export function QuizLeaderboard({
  limit = 10,
  quizType = "all",
}: QuizLeaderboardProps) {
  const [entries, setEntries] = useState<QuizLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    loadLeaderboard();
    loadCurrentUser();
  }, [quizType, limit]);

  const loadCurrentUser = async () => {
    const { data } = await supabase.auth.getUser();
    setCurrentUserId(data?.user?.id || null);
  };

  const loadLeaderboard = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from("quiz_scores")
        .select(
          `
          user_id,
          score,
          total_questions,
          quiz_type,
          created_at,
          profiles:user_id (
            display_name,
            username,
            avatar_url
          )
        `
        )
        .order("score", { ascending: false })
        .order("created_at", { ascending: false });

      if (quizType !== "all") {
        query = query.eq("quiz_type", quizType);
      }

      if (limit) {
        query = query.limit(limit);
      }

      const { data, error } = await query;

      if (error) throw error;

      // 사용자별 최고 점수만 선택
      const userBestScores = new Map<string, QuizLeaderboardEntry>();

      data?.forEach((item: any) => {
        const profile = Array.isArray(item.profiles)
          ? item.profiles[0]
          : item.profiles;
        const entry: QuizLeaderboardEntry = {
          user_id: item.user_id,
          display_name: profile?.display_name || "익명",
          username: profile?.username || "",
          avatar_url: profile?.avatar_url || null,
          best_score: item.score,
          total_questions: item.total_questions,
          quiz_type: item.quiz_type,
          last_played: item.created_at,
        };

        const existing = userBestScores.get(item.user_id);
        if (!existing || entry.best_score > existing.best_score) {
          userBestScores.set(item.user_id, entry);
        }
      });

      const sortedEntries = Array.from(userBestScores.values())
        .sort((a, b) => {
          if (b.best_score !== a.best_score) {
            return b.best_score - a.best_score;
          }
          return (
            new Date(b.last_played).getTime() -
            new Date(a.last_played).getTime()
          );
        })
        .slice(0, limit);

      setEntries(sortedEntries);
    } catch (error) {
      console.error("Error loading quiz leaderboard:", error);
    } finally {
      setLoading(false);
    }
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="h-6 w-6 text-yellow-500" />;
      case 2:
        return <Medal className="h-6 w-6 text-gray-400" />;
      case 3:
        return <Medal className="h-6 w-6 text-amber-600" />;
      default:
        return <Trophy className="h-5 w-5 text-gray-400" />;
    }
  };

  const getRankBadgeColor = (rank: number) => {
    switch (rank) {
      case 1:
        return "bg-gradient-to-r from-yellow-400 to-amber-500";
      case 2:
        return "bg-gradient-to-r from-gray-300 to-gray-400";
      case 3:
        return "bg-gradient-to-r from-amber-500 to-orange-600";
      default:
        return "bg-gray-200";
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600"></div>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="text-center py-12">
        <Trophy className="h-16 w-16 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500 text-lg">아직 기록이 없습니다.</p>
        <p className="text-gray-400 text-sm mt-2">
          첫 번째 퀴즈를 풀고 리더보드에 등록하세요!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {entries.map((entry, index) => {
        const rank = index + 1;
        const isCurrentUser = entry.user_id === currentUserId;
        const percentage = Math.round(
          (entry.best_score / entry.total_questions) * 100
        );

        return (
          <div
            key={`${entry.user_id}-${entry.quiz_type}`}
            className={`relative rounded-xl overflow-hidden transition-all ${
              isCurrentUser
                ? "ring-2 ring-amber-500 shadow-lg"
                : "hover:shadow-md"
            }`}
          >
            <div
              className={`p-4 ${
                rank <= 3
                  ? "bg-gradient-to-r from-amber-50 to-yellow-50"
                  : "bg-white"
              }`}
            >
              <div className="flex items-center gap-4">
                {/* Rank */}
                <div
                  className={`flex-shrink-0 w-12 h-12 rounded-full ${getRankBadgeColor(
                    rank
                  )} flex items-center justify-center font-bold text-white text-lg shadow-md`}
                >
                  {rank <= 3 ? getRankIcon(rank) : rank}
                </div>

                {/* Avatar */}
                <div className="flex-shrink-0">
                  {entry.avatar_url ? (
                    <img
                      src={entry.avatar_url}
                      alt={entry.display_name}
                      className="w-12 h-12 rounded-full object-cover ring-2 ring-amber-200"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center text-white font-bold text-lg ring-2 ring-amber-200">
                      {entry.display_name.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>

                {/* User Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-gray-800 truncate">
                      {entry.display_name}
                    </h4>
                    {isCurrentUser && (
                      <span className="px-2 py-0.5 bg-amber-500 text-white text-xs rounded-full">
                        나
                      </span>
                    )}
                  </div>
                  {entry.username && (
                    <p className="text-sm text-gray-500 truncate">
                      @{entry.username}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs px-2 py-0.5 bg-amber-100 text-amber-700 rounded">
                      {entry.quiz_type === "practice" ? "기본" : "모의고사"}
                    </span>
                    <span className="text-xs text-gray-500">
                      {new Date(entry.last_played).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {/* Score */}
                <div className="flex-shrink-0 text-right">
                  <div className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-amber-600" />
                    <span className="text-2xl font-bold text-amber-700">
                      {entry.best_score}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500">
                    / {entry.total_questions} ({percentage}%)
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-3 w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-amber-500 to-yellow-500 h-full transition-all duration-300"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
