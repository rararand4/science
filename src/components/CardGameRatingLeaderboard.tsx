import React, { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";

interface CardGameRatingRow {
  user_id: string;
  display_name: string;
  rating: number;
}

export default function CardGameRatingLeaderboard({
  limit = 100,
}: {
  limit?: number;
}) {
  const [rows, setRows] = useState<CardGameRatingRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("card_game_ratings")
          .select(`user_id, rating, profiles:user_id(display_name)`)
          .order("rating", { ascending: false })
          .limit(limit);
        if (error) {
          console.error("CardMatchingGame Leaderboard fetch error", error);
          setRows([]);
        } else {
          setRows(
            (data || []).map((row: any) => ({
              user_id: row.user_id,
              display_name: row.profiles?.display_name || "익명",
              rating: row.rating,
            }))
          );
        }
      } catch (e) {
        console.error(e);
        setRows([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [limit]);

  return (
    <div className="card p-4">
      <h3 className="text-lg font-semibold mb-2">
        카드 짝맞추기 레이팅 랭킹 (Top {limit})
      </h3>
      {loading ? (
        <div>Loading...</div>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left">
              <th className="pr-4">Rank</th>
              <th className="pr-4">User</th>
              <th className="pr-4">Rating</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.user_id} className="border-t">
                <td className="py-2">{i + 1}</td>
                <td className="py-2">{r.display_name}</td>
                <td className="py-2">{r.rating}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
