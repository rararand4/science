import React, { useEffect, useState } from "react";
import { supabase } from "../utils/supabase";

interface Row {
  id: string;
  user_id?: string | null;
  username?: string | null;
  score: number;
  wpm?: number | null;
  accuracy?: number | null;
  created_at: string;
}

export default function Leaderboard({ limit = 50 }: { limit?: number }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const { data, error } = await (supabase as any)
          .from("scores")
          .select("id, user_id, username, score, wpm, accuracy, created_at")
          .order("score", { ascending: false })
          .limit(limit);
        if (error) {
          console.error("Leaderboard fetch error", error);
          setRows([]);
        } else {
          setRows(data || []);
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
      <h3 className="text-lg font-semibold mb-2">Leaderboard (Top {limit})</h3>
      {loading ? (
        <div>Loading...</div>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left">
              <th className="pr-4">Rank</th>
              <th className="pr-4">User</th>
              <th className="pr-4">Score</th>
              <th className="pr-4">WPM</th>
              <th className="pr-4">Accuracy</th>
              <th className="pr-4">When</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id} className="border-t">
                <td className="py-2">{i + 1}</td>
                <td className="py-2">
                  {r.username || r.user_id || "Anonymous"}
                </td>
                <td className="py-2">{r.score}</td>
                <td className="py-2">{r.wpm ?? "-"}</td>
                <td className="py-2">{r.accuracy ?? "-"}%</td>
                <td className="py-2">
                  {new Date(r.created_at).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
