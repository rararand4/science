// Supabase Edge Function: submit-score
// Deploy this function to Supabase Functions and set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY as secrets.
// @ts-ignore: Deno runtime
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
// @ts-ignore: Deno runtime
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// @ts-ignore: Deno global
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
// @ts-ignore: Deno global
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error(
    "Missing Supabase env vars (SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY)"
  );
}

const supabase = createClient(
  SUPABASE_URL ?? "",
  SUPABASE_SERVICE_ROLE_KEY ?? ""
);

serve(async (req: Request) => {
  try {
    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
      });
    }

    const body = await req.json();
    const {
      user_id = null,
      username = null,
      score,
      wpm = null,
      accuracy = null,
      duration_ms = null,
      game_version = null,
      metadata = null,
    } = body || {};

    // Basic validation
    if (score === undefined || score === null || Number.isNaN(Number(score))) {
      return new Response(
        JSON.stringify({ error: "Invalid or missing 'score'" }),
        { status: 400 }
      );
    }

    const numericScore = Number(score);
    if (
      !Number.isFinite(numericScore) ||
      numericScore < 0 ||
      numericScore > 100000000
    ) {
      return new Response(
        JSON.stringify({ error: "'score' out of allowed range" }),
        { status: 400 }
      );
    }

    // Basic anti-cheat heuristics
    if (wpm !== null && Number(wpm) > 1000) {
      return new Response(JSON.stringify({ error: "wpm suspiciously high" }), {
        status: 403,
      });
    }
    if (accuracy !== null && (Number(accuracy) < 0 || Number(accuracy) > 100)) {
      return new Response(
        JSON.stringify({ error: "accuracy must be between 0 and 100" }),
        { status: 400 }
      );
    }

    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const payload: any = {
      id,
      user_id: user_id || null,
      username: username || null,
      score: numericScore,
      wpm: wpm !== null ? Number(wpm) : null,
      accuracy: accuracy !== null ? Number(accuracy) : null,
      duration_ms: duration_ms !== null ? Number(duration_ms) : null,
      game_version: game_version || null,
      metadata: metadata || null,
    };

    // Insert into scores table
    const { error: insertError } = await supabase
      .from("scores")
      .insert([payload]);
    if (insertError) {
      console.error("Insert error", insertError);
      return new Response(JSON.stringify({ error: insertError.message }), {
        status: 500,
      });
    }

    // Compute rank (number of rows with score greater than this score) + 1
    const {
      data: higherRows,
      error: countError,
      count,
    } = await supabase
      .from("scores")
      .select("id", { count: "exact" })
      .gt("score", numericScore);

    let rank = 1;
    if (!countError) {
      rank = (count ?? 0) + 1;
    }

    return new Response(JSON.stringify({ accepted: true, id, rank }), {
      status: 201,
    });
  } catch (e: any) {
    console.error("Function error", e);
    return new Response(JSON.stringify({ error: e?.message || String(e) }), {
      status: 500,
    });
  }
});
