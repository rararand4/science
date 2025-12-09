import { supabase } from "./supabase";

export type ScorePayload = {
  user_id?: string | null;
  username?: string | null;
  score: number;
  wpm?: number | null;
  accuracy?: number | null;
  duration_ms?: number | null;
  game_version?: string | null;
  metadata?: any;
};

// Submit score via Supabase Edge Function (recommended)
export async function submitScoreViaFunction(payload: ScorePayload) {
  const url =
    (import.meta.env.VITE_SUPABASE_URL as string) +
    "/functions/v1/submit-score";
  const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(anon ? { Authorization: `Bearer ${anon}`, apikey: anon } : {}),
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Submit score failed: ${res.status} ${text}`);
  }
  return res.json();
}

// Convenience: direct insert via Supabase client (less secure — for quick start only)
export async function submitScoreDirect(payload: ScorePayload) {
  // 먼저 해당 유저의 기존 최고 점수를 확인
  const userId = payload.user_id;
  const gameVersion = payload.game_version || "quiz_v1";

  if (userId) {
    // 기존 최고 점수 조회
    const { data: existingScores, error: fetchError } = await (supabase as any)
      .from("scores")
      .select("*")
      .eq("user_id", userId)
      .eq("game_version", gameVersion)
      .order("score", { ascending: false })
      .limit(1);

    if (fetchError) {
      console.error("Failed to fetch existing scores:", fetchError);
    }

    // 기존 최고 점수가 있고, 새 점수가 더 낮으면 업데이트하지 않음
    if (
      existingScores &&
      existingScores.length > 0 &&
      existingScores[0].score >= payload.score
    ) {
      console.log("New score is not higher than existing best score");
      return { updated: false, message: "Score not updated" };
    }

    // 기존 점수가 있으면 삭제
    if (existingScores && existingScores.length > 0) {
      const { error: deleteError } = await (supabase as any)
        .from("scores")
        .delete()
        .eq("user_id", userId)
        .eq("game_version", gameVersion);

      if (deleteError) {
        console.error("Failed to delete old scores:", deleteError);
      }
    }
  }

  // 새 점수 삽입
  const { data, error } = await (supabase as any)
    .from("scores")
    .insert([payload]);
  if (error) throw error;
  return data;
}
