import React, { useState, useEffect } from "react";
import {
  ChevronLeft,
  Clock,
  Trophy,
  Users,
  User,
  Play,
  RotateCcw,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { extendedElements } from "../utils/extendedElementData";
import { recordGameHistory } from "../utils/gameHistory";
import { supabase } from "../utils/supabase";

interface CardMatchingGameProps {
  onBack: () => void;
}

type GameMode =
  | "menu"
  | "single"
  | "online"
  | "searching"
  | "playing"
  | "result";

interface Card {
  id: string;
  type: "number" | "symbol";
  value: string;
  name: string;
  atomicNumber: number;
  flipped: boolean;
  matched: boolean;
}

interface Player {
  id: string;
  name: string;
  score: number;
  rating: number;
}

export function CardMatchingGame({ onBack }: CardMatchingGameProps) {
  // 모든 useState 선언
  const [mode, setMode] = useState<GameMode>("menu");
  const [cards, setCards] = useState<Card[]>([]);
  const [flippedCards, setFlippedCards] = useState<Card[]>([]);
  const [moves, setMoves] = useState(0);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [user, setUser] = useState<any | null>(null);
  // 온라인 모드
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null);
  const [opponent, setOpponent] = useState<Player | null>(null);
  const [turn, setTurn] = useState<"player" | "opponent">("player");
  const [playerScore, setPlayerScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [matchId, setMatchId] = useState<string | null>(null);
  const [gameChannel, setGameChannel] = useState<any | null>(null);
  const [coinResult, setCoinResult] = useState<string | null>(null);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [ratingChange, setRatingChange] = useState<number>(0);
  const [isUpdatingServer, setIsUpdatingServer] = useState(false);

  // 초기화
  useEffect(() => {
    loadUser();

    return () => {
      // 컴포넌트 언마운트 시 게임 채널 정리
      if (gameChannel) {
        gameChannel.unsubscribe();
      }
    };
  }, []);

  // 타이머
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (isPlaying) {
      interval = setInterval(() => {
        setTimeElapsed((prev) => prev + 1);
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying]);

  // 카드 뒤집기 효과 처리
  useEffect(() => {
    if (flippedCards.length === 2) {
      const [first, second] = flippedCards;

      setMoves((prev) => prev + 1);

      // 같은 원소인지 확인 (atomicNumber가 같으면 매치)
      if (first.atomicNumber === second.atomicNumber) {
        // 매치 성공
        setTimeout(async () => {
          let newPlayerScore = playerScore;
          let newOpponentScore = opponentScore;

          // 점수 업데이트 - 현재 턴인 사람만 점수 증가
          if (mode === "playing") {
            if (turn === "player") {
              newPlayerScore = playerScore + 1;
              setPlayerScore(newPlayerScore);
            } else {
              // 상대방 턴에는 상대방 점수만 증가
              newOpponentScore = opponentScore + 1;
              setOpponentScore(newOpponentScore);
            }
          } else if (mode === "single") {
            // 싱글 모드에서는 moves만 카운트
          }

          const updatedCards = cards.map((c) =>
            c.atomicNumber === first.atomicNumber
              ? { ...c, matched: true, flipped: false }
              : c
          );

          setCards(updatedCards);

          // 온라인 모드면 서버 업데이트
          if (mode === "playing" && matchId && user) {
            setIsUpdatingServer(true);
            const isPlayer1 = currentPlayer?.id === user.id;

            // 중요: 내 턴이면 내 점수를 player1/2에 정확히 매핑
            const finalPlayer1Score = isPlayer1
              ? newPlayerScore
              : newOpponentScore;
            const finalPlayer2Score = isPlayer1
              ? newOpponentScore
              : newPlayerScore;

            await supabase
              .from("card_game_matches")
              .update({
                board_state: { cards: updatedCards },
                player1_score: finalPlayer1Score,
                player2_score: finalPlayer2Score,
                current_turn: user.id, // 매치 성공하면 계속 내 턴
              })
              .eq("id", matchId);

            setTimeout(() => setIsUpdatingServer(false), 500);
          }

          setFlippedCards([]);
        }, 800);
      } else {
        // 매치 실패 - 카드를 ? 상태로 되돌림
        setTimeout(async () => {
          const flippedCardIds = flippedCards.map((c) => c.id);

          const updatedCards = cards.map((c) => {
            if (flippedCardIds.includes(c.id)) {
              return { ...c, flipped: false };
            }
            return c;
          });

          // 로컬 상태 먼저 업데이트
          setCards(updatedCards);

          // 온라인 모드면 턴 변경 (로컬 먼저)
          if (mode === "playing") {
            setTurn("opponent");
          }

          setFlippedCards([]);

          // 온라인 모드면 서버 업데이트
          if (mode === "playing" && matchId && user && opponent) {
            setIsUpdatingServer(true);
            const isPlayer1 = currentPlayer?.id === user.id;
            const nextPlayerId = opponent.id;

            // 점수는 변하지 않음 - 현재 점수 그대로 유지
            const finalPlayer1Score = isPlayer1 ? playerScore : opponentScore;
            const finalPlayer2Score = isPlayer1 ? opponentScore : playerScore;

            console.log("[매치 실패] 서버 업데이트:", {
              current_turn: nextPlayerId,
              opponent_id: opponent.id,
              player1_score: finalPlayer1Score,
              player2_score: finalPlayer2Score,
            });

            await supabase
              .from("card_game_matches")
              .update({
                board_state: { cards: updatedCards },
                player1_score: finalPlayer1Score,
                player2_score: finalPlayer2Score,
                current_turn: nextPlayerId,
              })
              .eq("id", matchId);

            setTimeout(() => setIsUpdatingServer(false), 500);
          }
        }, 1000);
      }
    }
  }, [flippedCards]);

  // 게임 종료 체크
  useEffect(() => {
    if (cards.length > 0 && cards.every((c) => c.matched)) {
      setTimeout(() => {
        if (mode === "single") {
          setIsPlaying(false);
          setMode("result");
          setResultMessage("축하합니다! 모든 카드를 맞추었습니다!");
        } else if (mode === "playing" && matchId) {
          finishOnlineGame();
        }
      }, 500);
    }
  }, [cards]);

  const loadUser = async () => {
    const { data } = await supabase.auth.getUser();
    setUser(data?.user || null);

    if (data?.user) {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("user_id", data.user.id)
        .single();

      const { data: ratingData } = await supabase
        .from("card_game_ratings")
        .select("*")
        .eq("user_id", data.user.id)
        .single();

      if (ratingData) {
        setCurrentPlayer({
          id: data.user.id,
          name: profileData?.display_name || "Player",
          score: 0,
          rating: ratingData.rating || 1000,
        });
      } else {
        await supabase.from("card_game_ratings").insert({
          user_id: data.user.id,
          rating: 1000,
        });

        setCurrentPlayer({
          id: data.user.id,
          name: profileData?.display_name || "Player",
          score: 0,
          rating: 1000,
        });
      }
    }
  };

  // 카드 생성
  const generateCards = (): Card[] => {
    // 1-20번 원소만 사용 (20쌍 = 40장)
    const elements = extendedElements
      .filter((e) => e.atomicNumber >= 1 && e.atomicNumber <= 20)
      .sort(() => Math.random() - 0.5);

    const newCards: Card[] = [];

    elements.forEach((element) => {
      newCards.push({
        id: `num-${element.atomicNumber}`,
        type: "number",
        value: element.atomicNumber.toString(),
        name: element.name,
        atomicNumber: element.atomicNumber,
        flipped: false,
        matched: false,
      });

      newCards.push({
        id: `sym-${element.atomicNumber}`,
        type: "symbol",
        value: element.symbol,
        name: element.name,
        atomicNumber: element.atomicNumber,
        flipped: false,
        matched: false,
      });
    });

    return newCards.sort(() => Math.random() - 0.5);
  };

  const startSingleMode = () => {
    setMode("single");
    const newCards = generateCards();
    setCards(newCards);
    setFlippedCards([]);
    setMoves(0);
    setTimeElapsed(0);
    setIsPlaying(true);
  };

  const startOnlineMode = async () => {
    if (!user) {
      alert("온라인 게임을 하려면 로그인이 필요합니다!");
      return;
    }

    console.log("🎮 온라인 모드 시작:", user.id);
    setMode("searching");

    try {
      const { data: waitingMatches, error: searchError } = await supabase
        .from("card_game_matches")
        .select("*")
        .eq("status", "waiting")
        .is("player2_id", null)
        .neq("player1_id", user.id)
        .order("created_at", { ascending: true })
        .limit(1);

      if (searchError) {
        console.error("❌ 매치 검색 에러:", searchError);
        alert(`매치 검색 실패: ${searchError.message}`);
        setMode("menu");
        return;
      }

      const waitingMatch =
        waitingMatches && waitingMatches.length > 0 ? waitingMatches[0] : null;

      if (waitingMatch) {
        console.log("✅ 기존 매치 발견:", waitingMatch.id);

        const newCards = generateCards();
        const coin = Math.random() < 0.5 ? waitingMatch.player1_id : user.id;
        const coinResult = coin === user.id ? "내가 선공!" : "상대방이 선공!";

        const { error } = await supabase
          .from("card_game_matches")
          .update({
            player2_id: user.id,
            status: "playing",
            current_turn: coin,
            board_state: { cards: newCards },
            coin_result: coinResult,
          })
          .eq("id", waitingMatch.id);

        if (error) {
          console.error("❌ 매치 참가 에러:", error);
          alert(`매치 참가 실패: ${error.message}`);
          setMode("menu");
          return;
        }

        console.log("🎯 매치 참가 성공!");
        setMatchId(waitingMatch.id);
        joinMatch(waitingMatch.id, false);
      } else {
        console.log("📝 새 매치 생성...");

        const { data: newMatch, error } = await supabase
          .from("card_game_matches")
          .insert({
            player1_id: user.id,
            status: "waiting",
            coin_result: null,
          })
          .select()
          .single();

        if (error) {
          console.error("❌ 매치 생성 에러:", error);
          alert(`매치 생성 실패: ${error.message}`);
          setMode("menu");
          return;
        }

        if (!newMatch) {
          console.error("❌ 매치 생성 실패: 데이터 없음");
          alert("매치 생성에 실패했습니다");
          setMode("menu");
          return;
        }

        const newCards = generateCards();
        await supabase
          .from("card_game_matches")
          .update({ board_state: { cards: newCards } })
          .eq("id", newMatch.id);

        console.log("✅ 매치 생성 성공:", newMatch.id);
        setMatchId(newMatch.id);
        listenForOpponent(newMatch.id);
      }
    } catch (error) {
      console.error("❌ 온라인 모드 시작 에러:", error);
      alert("온라인 매칭 중 오류가 발생했습니다");
      setMode("menu");
    }
  };

  const listenForOpponent = (matchId: string) => {
    if (!user) return;
    const channel = supabase
      .channel(`match:${matchId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "card_game_matches",
          filter: `id=eq.${matchId}`,
        },
        (payload: any) => {
          const match = payload.new;
          if (
            match.status === "playing" &&
            match.player1_id &&
            match.player2_id
          ) {
            const isPlayer1 = user?.id === match.player1_id;
            joinMatch(matchId, isPlayer1);
          }
        }
      )
      .subscribe();
    setGameChannel(channel);
  };

  const joinMatch = async (matchId: string, isPlayer1: boolean) => {
    console.log("[DEBUG] joinMatch 진입!", { matchId, isPlayer1 });

    // 매치 정보 가져오기
    const { data: matchData } = await supabase
      .from("card_game_matches")
      .select("*")
      .eq("id", matchId)
      .single();

    if (!matchData) return;

    // opponent 정보 세팅
    if (matchData.player1_id && matchData.player2_id) {
      const opponentId = isPlayer1
        ? matchData.player2_id
        : matchData.player1_id;
      const { data: profileData } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("user_id", opponentId)
        .single();
      const { data: ratingData } = await supabase
        .from("card_game_ratings")
        .select("*")
        .eq("user_id", opponentId)
        .single();
      setOpponent({
        id: opponentId,
        name: profileData?.display_name || "상대방",
        score: isPlayer1 ? matchData.player2_score : matchData.player1_score,
        rating: ratingData?.rating || 1000,
      });
    }

    // 서버에서 board_state 가져오기 또는 새로 생성
    let gameCards: Card[];
    if (matchData.board_state && matchData.board_state.cards) {
      gameCards = matchData.board_state.cards;
    } else {
      gameCards = generateCards();
      await supabase
        .from("card_game_matches")
        .update({ board_state: { cards: gameCards } })
        .eq("id", matchId);
    }

    setCards(gameCards);
    setFlippedCards([]);
    setMoves(0);
    setTimeElapsed(0);
    setIsPlaying(true);
    setPlayerScore(
      isPlayer1 ? matchData.player1_score : matchData.player2_score
    );
    setOpponentScore(
      isPlayer1 ? matchData.player2_score : matchData.player1_score
    );
    setTurn(matchData.current_turn === user?.id ? "player" : "opponent");
    setCoinResult(matchData.coin_result);
    setMode("playing");

    const channel = supabase
      .channel(`game:${matchId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "card_game_matches",
          filter: `id=eq.${matchId}`,
        },
        async (payload: any) => {
          const updatedMatch = payload.new;

          // 내가 보낸 업데이트는 무시 (짧은 시간 동안)
          if (isUpdatingServer) {
            console.log("[실시간 업데이트] 내가 보낸 업데이트 무시");
            return;
          }

          console.log("[실시간 업데이트] 상대방 업데이트 반영:", {
            current_turn: updatedMatch.current_turn,
            my_id: user?.id,
            is_my_turn: updatedMatch.current_turn === user?.id,
          });

          // 턴 업데이트 (가장 중요!)
          setTurn(
            updatedMatch.current_turn === user?.id ? "player" : "opponent"
          );

          // 보드 상태 업데이트
          if (updatedMatch.board_state && updatedMatch.board_state.cards) {
            setCards(updatedMatch.board_state.cards);
          }

          // 점수 업데이트
          setPlayerScore(
            isPlayer1 ? updatedMatch.player1_score : updatedMatch.player2_score
          );
          setOpponentScore(
            isPlayer1 ? updatedMatch.player2_score : updatedMatch.player1_score
          );

          // 게임 종료 처리
          if (updatedMatch.status === "finished") {
            handleGameEnd(updatedMatch, isPlayer1);
          }

          // 이탈 처리
          if (updatedMatch.status === "abandoned") {
            // 상대방 이탈 = 내가 승리
            handleGameEnd(updatedMatch, isPlayer1);
            await supabase.from("card_game_matches").delete().eq("id", matchId);
            if (gameChannel) {
              gameChannel.unsubscribe();
            }
          }
        }
      )
      .subscribe();
    setGameChannel(channel);
  };

  const calculateRatingChange = (
    myRating: number,
    opponentRating: number,
    result: "win" | "loss" | "draw"
  ): number => {
    // 단순 레이팅 시스템
    // 승리 = +20, 패배 = -20, 무승부 = 0
    if (result === "win") {
      return 20;
    } else if (result === "loss") {
      return -20;
    } else {
      return 0;
    }
  };

  const handleGameEnd = async (match: any, isPlayer1: boolean) => {
    setIsPlaying(false);
    setMode("result");

    // 결과 메시지 결정
    let result: "win" | "loss" | "draw";
    if (!match.winner_id) {
      // 무승부
      setResultMessage("무승부!");
      result = "draw";
    } else if (match.winner_id === user?.id) {
      // 승리 (정상 승리 또는 상대방 이탈)
      if (match.status === "abandoned") {
        setResultMessage("상대방이 이탈하여 승리!");
      } else {
        setResultMessage("승리!");
      }
      result = "win";
    } else {
      // 패배
      setResultMessage("패배...");
      result = "loss";
    }

    // 레이팅 업데이트
    if (currentPlayer && opponent) {
      const ratingChange = calculateRatingChange(
        currentPlayer.rating,
        opponent.rating,
        result
      );

      setRatingChange(ratingChange); // 결과 화면에 표시하기 위해 저장

      const newRating = currentPlayer.rating + ratingChange;

      try {
        await supabase
          .from("card_game_ratings")
          .update({ rating: newRating })
          .eq("user_id", user?.id);

        // UI에 새 레이팅 반영
        setCurrentPlayer({
          ...currentPlayer,
          rating: newRating,
        });

        console.log(
          `레이팅 변화: ${currentPlayer.rating} → ${newRating} (${
            ratingChange > 0 ? "+" : ""
          }${ratingChange})`
        );
      } catch (error) {
        console.error("레이팅 업데이트 에러:", error);
      }
    }

    recordGameHistory({
      player1_id: match.player1_id,
      player2_id: match.player2_id,
      winner_id: match.winner_id,
      status: match.status,
      started_at: match.created_at,
      ended_at: new Date().toISOString(),
      moves,
      player1_score: match.player1_score,
      player2_score: match.player2_score,
      board_state: match.board_state,
    }).catch((err) => console.error("게임 내역 기록 에러:", err));
  };

  const handleLeaveGame = async () => {
    if (!matchId || !user) return;

    try {
      if (mode === "searching") {
        // 매칭 중에 나가면 그냥 삭제
        await supabase.from("card_game_matches").delete().eq("id", matchId);
      } else if (mode === "playing" && opponent) {
        // 게임 중에 나가면 상대방 승리로 처리
        await supabase
          .from("card_game_matches")
          .update({
            status: "abandoned",
            winner_id: opponent?.id,
          })
          .eq("id", matchId);

        console.log("🚪 게임 포기 - 상대방 승리 처리");

        // 내 레이팅 -20 (패배)
        if (currentPlayer) {
          const newRating = currentPlayer.rating - 20;
          await supabase
            .from("card_game_ratings")
            .update({ rating: newRating })
            .eq("user_id", user.id);

          console.log(
            `레이팅 변화 (포기): ${currentPlayer.rating} → ${newRating} (-20)`
          );
        }
      }

      if (gameChannel) {
        gameChannel.unsubscribe();
        setGameChannel(null);
      }

      setMatchId(null);
      setOpponent(null);
      setPlayerScore(0);
      setOpponentScore(0);
      setIsPlaying(false);
      setMode("menu");
    } catch (error) {
      console.error("❌ 게임 나가기 에러:", error);
    }
  };

  // 온라인 게임에서 이동 후 매치 상태 업데이트 (레거시 - 사용하지 않음)
  const updateMatchStateAfterMove = async (isMatch: boolean) => {
    if (!matchId || !user) return;

    const isPlayer1 = currentPlayer?.id === user.id;
    const newTurn = isMatch
      ? user.id
      : turn === "player"
      ? opponent?.id
      : user.id;

    await supabase
      .from("card_game_matches")
      .update({
        board_state: { cards },
        player1_score: isPlayer1 ? playerScore : opponentScore,
        player2_score: isPlayer1 ? opponentScore : playerScore,
        current_turn: newTurn,
      })
      .eq("id", matchId);
  };

  // 온라인 게임 종료
  const finishOnlineGame = async () => {
    if (!matchId || !user) return;

    const isPlayer1 = currentPlayer?.id === user.id;

    // 승자 결정: 점수가 같으면 null (무승부)
    let winnerId = null;
    if (playerScore > opponentScore) {
      winnerId = user.id;
    } else if (opponentScore > playerScore) {
      winnerId = opponent?.id || null;
    }
    // playerScore === opponentScore면 winnerId는 null (무승부)

    await supabase
      .from("card_game_matches")
      .update({
        status: "finished",
        winner_id: winnerId,
      })
      .eq("id", matchId);
  };

  // 카드 클릭 핸들러
  const handleCardClick = async (card: Card) => {
    // 이미 매치되었거나 뒤집힌 카드는 무시
    if (card.matched || card.flipped) return;

    // 온라인 모드에서 내 턴이 아니면 무시
    if (mode === "playing" && turn !== "player") return;

    // 이미 2장이 뒤집혀있으면 무시
    if (flippedCards.length >= 2) return;

    // 카드 뒤집기 (로컬 상태)
    const updatedCards = cards.map((c) =>
      c.id === card.id ? { ...c, flipped: true } : c
    );
    setCards(updatedCards);

    // 뒤집힌 카드 목록에 추가
    setFlippedCards((prev) => [...prev, card]);

    // 온라인 모드면 서버에 즉시 업데이트 (상대방이 볼 수 있도록)
    if (mode === "playing" && matchId && user) {
      setIsUpdatingServer(true);
      const isPlayer1 = currentPlayer?.id === user.id;

      await supabase
        .from("card_game_matches")
        .update({
          board_state: { cards: updatedCards },
          player1_score: isPlayer1 ? playerScore : opponentScore,
          player2_score: isPlayer1 ? opponentScore : playerScore,
        })
        .eq("id", matchId);

      setTimeout(() => setIsUpdatingServer(false), 300);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-600 to-emerald-600 shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={async () => {
                  if (mode === "playing" || mode === "searching") {
                    if (
                      confirm("게임을 나가시겠습니까? (상대방이 승리합니다)")
                    ) {
                      await handleLeaveGame();
                      onBack();
                    }
                  } else {
                    onBack();
                  }
                }}
                className="p-2 hover:bg-white/20 rounded-lg transition-all text-white"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-white">카드 짝맞추기</h1>
                <p className="text-sm text-green-100">
                  원소와 기호의 짝을 맞추세요
                </p>
              </div>
            </div>
            {(mode === "single" || mode === "playing") && (
              <div className="flex items-center gap-4">
                {mode === "playing" && (
                  <button
                    onClick={async () => {
                      if (
                        confirm(
                          "게임을 포기하시겠습니까? (상대방이 승리합니다)"
                        )
                      ) {
                        await handleLeaveGame();
                        setMode("menu");
                      }
                    }}
                    className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-all flex items-center gap-2"
                  >
                    <WifiOff className="h-4 w-4" />
                    나가기
                  </button>
                )}
                <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg">
                  <Clock className="h-5 w-5 text-white" />
                  <span className="text-xl font-bold text-white">
                    {formatTime(timeElapsed)}
                  </span>
                </div>
                <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg">
                  <Trophy className="h-5 w-5 text-white" />
                  <span className="text-xl font-bold text-white">{moves}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-4 py-8">
        {mode === "menu" && (
          <div className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              {/* 1인 모드 */}
              <div className="bg-white rounded-2xl shadow-lg border-2 border-green-200 overflow-hidden hover:shadow-xl transition-all">
                <div className="bg-gradient-to-br from-green-500 to-emerald-500 p-6">
                  <User className="h-12 w-12 text-white mx-auto mb-3" />
                  <h2 className="text-2xl font-bold text-white text-center">
                    1인 모드
                  </h2>
                </div>
                <div className="p-6 space-y-4">
                  <p className="text-gray-700 text-center">
                    혼자서 카드 짝을 맞춰보세요!
                  </p>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• 40장의 카드 (20쌍)</li>
                    <li>• 시간 측정</li>
                    <li>• 이동 횟수 기록</li>
                    <li>• 최소 이동으로 클리어!</li>
                  </ul>
                  <button
                    onClick={startSingleMode}
                    className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white py-3 rounded-lg font-semibold hover:from-green-700 hover:to-emerald-700 transition-all flex items-center justify-center gap-2 shadow-md"
                  >
                    <Play className="h-5 w-5" />
                    시작하기
                  </button>
                </div>
              </div>

              {/* 온라인 대전 */}
              <div className="bg-white rounded-2xl shadow-lg border-2 border-blue-200 overflow-hidden hover:shadow-xl transition-all">
                <div className="bg-gradient-to-br from-blue-500 to-cyan-500 p-6">
                  <Users className="h-12 w-12 text-white mx-auto mb-3" />
                  <h2 className="text-2xl font-bold text-white text-center">
                    온라인 대전
                  </h2>
                </div>
                <div className="p-6 space-y-4">
                  <p className="text-gray-700 text-center">
                    다른 플레이어와 대전하세요!
                  </p>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• 실시간 온라인 매칭</li>
                    <li>• 레이팅 시스템</li>
                    <li>• 턴제 게임</li>
                    <li>• 랭크 포인트 획득!</li>
                  </ul>
                  {user ? (
                    <button
                      onClick={startOnlineMode}
                      className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 text-white py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-cyan-700 transition-all flex items-center justify-center gap-2 shadow-md"
                    >
                      <Wifi className="h-5 w-5" />
                      매칭 시작
                    </button>
                  ) : (
                    <div className="text-center text-sm text-gray-500">
                      로그인이 필요합니다
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Rating Info */}
            {user && currentPlayer && (
              <div className="bg-gradient-to-br from-blue-100 to-cyan-100 rounded-xl p-6 border-2 border-blue-300">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-blue-900">
                      내 레이팅
                    </h3>
                    <p className="text-sm text-blue-700">
                      레이팅이 높을수록 실력이 좋습니다
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-4xl font-bold text-blue-700">
                      {currentPlayer?.rating ?? 0}
                    </div>
                    <div className="text-sm text-blue-600">Rating</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {mode === "searching" && (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-20 w-20 border-b-4 border-green-600 mx-auto mb-6"></div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              상대방을 찾는 중...
            </h2>
            <p className="text-gray-600 mb-6">잠시만 기다려주세요</p>
            <button
              onClick={async () => {
                await handleLeaveGame();
              }}
              className="px-6 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-all flex items-center justify-center gap-2 mx-auto"
            >
              <X className="h-5 w-5" />
              매칭 취소
            </button>
          </div>
        )}

        {(mode === "single" || mode === "playing") && (
          <div className="space-y-6">
            {/* Player Info for Online Mode */}
            {mode === "playing" && (
              <>
                {coinResult && (
                  <div className="mb-4 text-center text-lg font-bold text-yellow-600">
                    동전 던지기 결과: {coinResult}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div
                    className={`bg-white rounded-lg p-4 border-2 ${
                      turn === "player"
                        ? "border-green-500 shadow-lg"
                        : "border-gray-200"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-bold text-lg">
                          {currentPlayer?.name}
                        </div>
                        <div className="text-sm text-gray-600">
                          Rating: {currentPlayer?.rating}
                        </div>
                      </div>
                      <div className="text-3xl font-bold text-green-600">
                        {playerScore}
                      </div>
                    </div>
                    {turn === "player" && (
                      <div className="mt-2 text-sm text-green-600 font-semibold">
                        내 턴
                      </div>
                    )}
                  </div>

                  <div
                    className={`bg-white rounded-lg p-4 border-2 ${
                      turn === "opponent"
                        ? "border-blue-500 shadow-lg"
                        : "border-gray-200"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-bold text-lg">
                          {opponent?.name || "상대방"}
                        </div>
                        <div className="text-sm text-gray-600">
                          Rating: {opponent?.rating || "---"}
                        </div>
                      </div>
                      <div className="text-3xl font-bold text-blue-600">
                        {opponentScore}
                      </div>
                    </div>
                    {turn === "opponent" && (
                      <div className="mt-2 text-sm text-blue-600 font-semibold">
                        상대방 턴
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* Game Board */}
            <div className="bg-white rounded-xl shadow-lg p-6 border-2 border-green-200">
              {cards.length === 0 ? (
                <div className="text-center text-gray-400 py-8">
                  카드가 없습니다. 게임이 정상적으로 시작되지 않았습니다.
                </div>
              ) : (
                <div className="grid grid-cols-8 gap-2">
                  {cards.map((card) => (
                    <button
                      key={card.id}
                      onClick={() => handleCardClick(card)}
                      disabled={
                        card.matched ||
                        card.flipped ||
                        flippedCards.length >= 2 ||
                        (mode === "playing" && turn !== "player")
                      }
                      className={`aspect-square rounded-lg transition-all transform ${
                        card.matched
                          ? "bg-gray-200 cursor-not-allowed opacity-50"
                          : card.flipped
                          ? "bg-gradient-to-br from-green-400 to-emerald-400 text-white shadow-lg scale-105"
                          : mode === "playing" && turn !== "player"
                          ? "bg-gradient-to-br from-gray-300 to-gray-400 cursor-not-allowed"
                          : "bg-gradient-to-br from-purple-400 to-pink-400 hover:scale-105 shadow-md cursor-pointer"
                      }`}
                    >
                      {card.matched ? (
                        <div className="flex flex-col items-center justify-center h-full p-1">
                          <div className="text-sm md:text-base font-bold text-gray-800">
                            {card.value}
                          </div>
                          <div className="text-[8px] mt-0.5 break-words text-center leading-tight text-gray-600">
                            {card.name}
                          </div>
                        </div>
                      ) : card.flipped ? (
                        <div className="flex flex-col items-center justify-center h-full p-1">
                          <div className="text-sm md:text-base font-bold">
                            {card.value}
                          </div>
                          <div className="text-[8px] mt-0.5 break-words text-center leading-tight">
                            {card.name}
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <div className="text-xl md:text-2xl font-bold text-white">
                            ?
                          </div>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {mode === "result" && (
          <div className="space-y-6">
            {/* Result Card */}
            <div
              className={`rounded-2xl shadow-xl p-8 text-white text-center ${
                resultMessage === "승리!"
                  ? "bg-gradient-to-br from-green-500 to-emerald-600"
                  : resultMessage === "무승부!"
                  ? "bg-gradient-to-br from-yellow-500 to-orange-500"
                  : resultMessage === "패배..."
                  ? "bg-gradient-to-br from-gray-500 to-gray-600"
                  : "bg-gradient-to-br from-green-500 to-emerald-600"
              }`}
            >
              <Trophy className="h-20 w-20 mx-auto mb-4" />
              <h2 className="text-4xl font-bold mb-2">게임 완료!</h2>
              {resultMessage && (
                <div className="text-2xl font-bold mb-4 text-yellow-200">
                  {resultMessage}
                </div>
              )}
              {ratingChange !== 0 && (
                <div
                  className={`text-3xl font-bold mb-4 ${
                    ratingChange > 0 ? "text-green-200" : "text-red-200"
                  }`}
                >
                  레이팅 {ratingChange > 0 ? "+" : ""}
                  {ratingChange}
                </div>
              )}
              <div className="bg-white/20 backdrop-blur-sm rounded-xl p-6 mt-6">
                <div className="text-xl mb-4">
                  완료 시간: {formatTime(timeElapsed)}
                </div>
                <div className="text-xl">이동 횟수: {moves}</div>
                {(playerScore > 0 || opponentScore > 0) && (
                  <div className="text-xl mt-4">
                    최종 점수: {playerScore} : {opponentScore}
                  </div>
                )}
                {currentPlayer && ratingChange !== 0 && (
                  <div className="text-xl mt-4">
                    새 레이팅: {currentPlayer.rating}
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-4">
              <button
                onClick={() => setMode("menu")}
                className="flex-1 py-3 bg-white border-2 border-green-300 text-green-700 rounded-lg font-semibold hover:bg-green-50 transition-all"
              >
                메뉴로 돌아가기
              </button>
              <button
                onClick={startSingleMode}
                className="flex-1 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg font-semibold hover:from-green-700 hover:to-emerald-700 transition-all flex items-center justify-center gap-2 shadow-md"
              >
                <RotateCcw className="h-5 w-5" />
                다시 도전하기
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
