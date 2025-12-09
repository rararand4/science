// 게임 내역 기록 타입
export interface GameHistory {
  id: string;
  player1_id: string;
  player2_id: string;
  winner_id: string | null;
  status: "finished" | "abandoned";
  started_at: string;
  ended_at: string;
  moves: number;
  player1_score: number;
  player2_score: number;
  board_state: any;
}

// 게임 내역 기록 함수
import { supabase } from "../utils/supabase";

export async function recordGameHistory(history: Omit<GameHistory, "id">) {
  const { data, error } = await supabase
    .from("card_game_history")
    .insert(history)
    .select()
    .single();
  if (error) throw error;
  return data;
}
