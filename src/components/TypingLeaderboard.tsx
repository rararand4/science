import React, { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";
import { Trophy, Zap, Target, Clock } from "lucide-react";

interface TypingScore {
  id: string;
  user_id: string | null;
  username: string;
  score: number;
  level: number;
  max_combo: number;
  correct_answers: number;
  total_spawned: number;
  accuracy: number;
  duration_ms: number;
  created_at: string;
}

interface TypingLeaderboardProps {
  limit?: number;
  currentUserId?: string;
}

export function TypingLeaderboard({
  limit = 50,
  currentUserId,
}: TypingLeaderboardProps) {
  const [scores, setScores] = useState<TypingScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchScores();
  }, [limit]);

  const fetchScores = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("typing_game_scores")
        .select("*")
        .order("score", { ascending: false })
        .order("created_at", { ascending: true })
        .limit(limit);

      if (error) throw error;
      setScores(data || []);
    } catch (err: any) {
      console.error("Error fetching typing game scores:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatDuration = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return minutes > 0 ? `${minutes}m ${remainingSeconds}s` : `${seconds}s`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return "방금 전";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}분 전`;
    if (diffInSeconds < 86400)
      return `${Math.floor(diffInSeconds / 3600)}시간 전`;
    if (diffInSeconds < 604800)
      return `${Math.floor(diffInSeconds / 86400)}일 전`;

    return date.toLocaleDateString("ko-KR", { month: "short", day: "numeric" });
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border p-8 text-center">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mx-auto mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-16 bg-gray-100 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
        <p className="text-red-600 font-semibold mb-2">⚠️ 오류 발생</p>
        <p className="text-red-500 text-sm">{error}</p>
        <button
          onClick={fetchScores}
          className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
        >
          다시 시도
        </button>
      </div>
    );
  }

  if (scores.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border p-12 text-center">
        <Trophy className="h-16 w-16 mx-auto mb-4 text-gray-300" />
        <p className="text-gray-500 text-lg">아직 등록된 기록이 없습니다</p>
        <p className="text-gray-400 text-sm mt-2">첫 번째 기록을 남겨보세요!</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gradient-to-r from-purple-50 to-pink-50 border-b-2 border-purple-200">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-bold text-purple-900 uppercase tracking-wider">
                순위
              </th>
              <th className="px-4 py-3 text-left text-xs font-bold text-purple-900 uppercase tracking-wider">
                플레이어
              </th>
              <th className="px-4 py-3 text-center text-xs font-bold text-purple-900 uppercase tracking-wider">
                <div className="flex items-center justify-center gap-1">
                  <Trophy className="h-3 w-3" />
                  점수
                </div>
              </th>
              <th className="px-4 py-3 text-center text-xs font-bold text-purple-900 uppercase tracking-wider">
                레벨
              </th>
              <th className="px-4 py-3 text-center text-xs font-bold text-purple-900 uppercase tracking-wider">
                <div className="flex items-center justify-center gap-1">
                  <Zap className="h-3 w-3" />
                  콤보
                </div>
              </th>
              <th className="px-4 py-3 text-center text-xs font-bold text-purple-900 uppercase tracking-wider">
                <div className="flex items-center justify-center gap-1">
                  <Target className="h-3 w-3" />
                  정확도
                </div>
              </th>
              <th className="px-4 py-3 text-center text-xs font-bold text-purple-900 uppercase tracking-wider">
                <div className="flex items-center justify-center gap-1">
                  <Clock className="h-3 w-3" />
                  시간
                </div>
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold text-purple-900 uppercase tracking-wider">
                날짜
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {scores.map((score, index) => {
              const isCurrentUser =
                currentUserId && score.user_id === currentUserId;
              const rank = index + 1;
              const rankColor =
                rank === 1
                  ? "text-yellow-600 font-black"
                  : rank === 2
                  ? "text-gray-500 font-black"
                  : rank === 3
                  ? "text-orange-600 font-black"
                  : "text-gray-600 font-semibold";

              return (
                <tr
                  key={score.id}
                  className={`hover:bg-purple-50 transition-colors ${
                    isCurrentUser
                      ? "bg-blue-50 border-l-4 border-l-blue-500"
                      : ""
                  }`}
                >
                  <td className="px-4 py-4">
                    <span className={`text-lg ${rankColor}`}>
                      {rank === 1
                        ? "🥇"
                        : rank === 2
                        ? "🥈"
                        : rank === 3
                        ? "🥉"
                        : `#${rank}`}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-semibold ${
                          isCurrentUser ? "text-blue-700" : "text-gray-800"
                        }`}
                      >
                        {score.username || "익명"}
                      </span>
                      {isCurrentUser && (
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full font-semibold">
                          나
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-4 text-center">
                    <span className="font-bold text-lg text-purple-600">
                      {score.score.toLocaleString()}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-center">
                    <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-semibold">
                      Lv.{score.level}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-center">
                    <span className="text-orange-600 font-semibold">
                      x{score.max_combo}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-center">
                    <span className="text-green-600 font-semibold">
                      {score.accuracy.toFixed(0)}%
                    </span>
                  </td>
                  <td className="px-4 py-4 text-center">
                    <span className="text-gray-600 text-sm">
                      {formatDuration(score.duration_ms)}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-right">
                    <span className="text-gray-500 text-sm">
                      {formatDate(score.created_at)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
