import React, { useState, useEffect, useRef, useCallback } from "react";
import { getAllElements } from "../utils/elementUtils";
import { Element } from "../types/Element";
import { Keyboard, Trophy, Heart, Zap, ChevronLeft } from "lucide-react";
import { TypingLeaderboard } from "./TypingLeaderboard";
import { supabase } from "../utils/supabase";

interface Props {
  onBack: () => void;
}

interface FallingBox {
  id: number;
  element: Element;
  showSymbol: boolean; // true = show symbol, need to type number; false = show number, need to type symbol
  y: number; // vertical position (0 = top, 100 = bottom)
  x: number; // horizontal position (0-100%)
  speed: number; // pixels per frame
}

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
}

export function ElementTypingGame({ onBack }: Props) {
  const [boxes, setBoxes] = useState<FallingBox[]>([]);
  const [input, setInput] = useState("");
  const [score, setScore] = useState(0);
  const [health, setHealth] = useState(100); // 체력 바 (0-100)
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [level, setLevel] = useState(1);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [levelCorrectAnswers, setLevelCorrectAnswers] = useState(0); // 현재 레벨에서의 정답 수
  const [totalSpawned, setTotalSpawned] = useState(0);
  const [timeBonus, setTimeBonus] = useState(0); // 30초마다 증가하는 시간 보너스
  const [particles, setParticles] = useState<Particle[]>([]); // 폭죽 파티클
  const [correctStreak, setCorrectStreak] = useState(0); // 연속 정답 (체력 회복용)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null); // 현재 유저 ID

  const inputRef = useRef<HTMLInputElement>(null);
  const gameLoopRef = useRef<number | null>(null);
  const spawnTimerRef = useRef<number>(0);
  const startTimeRef = useRef<number | null>(null);

  const elements = getAllElements().filter((e) => e.atomicNumber <= 20);

  // 레벨별 필요 정답 수 계산 (레벨 1: 10개, 레벨 2: 15개, 레벨 3: 20개...)
  const getRequiredAnswers = (currentLevel: number) => {
    return 10 + (currentLevel - 1) * 5;
  };

  // 폭죽 효과 생성
  const createExplosion = useCallback((x: number, y: number) => {
    const colors = [
      "#ff6b6b",
      "#4ecdc4",
      "#45b7d1",
      "#f9ca24",
      "#a29bfe",
      "#fd79a8",
    ];
    const newParticles: Particle[] = [];

    for (let i = 0; i < 20; i++) {
      const angle = (Math.PI * 2 * i) / 20;
      const velocity = 2 + Math.random() * 2;
      newParticles.push({
        id: Date.now() + Math.random(),
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
      });
    }

    setParticles((prev) => [...prev, ...newParticles]);
  }, []);

  const spawnBox = useCallback(() => {
    const randomElement = elements[Math.floor(Math.random() * elements.length)];
    const showSymbol = Math.random() > 0.5;

    const newBox: FallingBox = {
      id: Date.now() + Math.random(),
      element: randomElement,
      showSymbol,
      y: 0,
      x: Math.random() * 80 + 10, // 10-90% to avoid edges
      speed: 0.08 + (level - 1) * 0.05 + timeBonus * 0.03, // 기본 속도 더 느리게
    };

    setBoxes((prev) => [...prev, newBox]);
    setTotalSpawned((prev) => prev + 1);
  }, [elements, level, timeBonus]);

  const checkAnswer = useCallback(
    (inputValue: string) => {
      const trimmed = inputValue.trim().toLowerCase();
      if (!trimmed) return;

      let matchedBox: FallingBox | null = null;

      for (const box of boxes) {
        if (box.showSymbol) {
          // Box shows symbol, need to type number
          if (trimmed === box.element.atomicNumber.toString()) {
            matchedBox = box;
            break;
          }
        } else {
          // Box shows number, need to type symbol
          if (trimmed === box.element.symbol.toLowerCase()) {
            matchedBox = box;
            break;
          }
        }
      }

      if (matchedBox) {
        // Correct answer!
        // 기본 10점 + 콤보 보너스 + 레벨 보너스
        const basePoints = 10;
        const levelBonus = (level - 1) * 5; // 레벨당 +5점
        const comboMultiplier = 1 + combo * 0.1; // 콤보당 +10%
        const points = Math.floor((basePoints + levelBonus) * comboMultiplier);

        // 폭죽 효과 생성
        createExplosion(matchedBox.x, matchedBox.y);

        setScore((prev) => prev + points);
        setCombo((prev) => {
          const newCombo = prev + 1;
          setMaxCombo((max) => Math.max(max, newCombo));
          return newCombo;
        });
        setCorrectAnswers((prev) => prev + 1);
        setLevelCorrectAnswers((prev) => {
          const newLevelCorrect = prev + 1;
          const requiredAnswers = getRequiredAnswers(level);

          // 레벨별 필요 정답 수 달성시 레벨업
          if (newLevelCorrect >= requiredAnswers) {
            setLevel((l) => l + 1);
            return 0; // 레벨 정답 수 초기화
          }
          return newLevelCorrect;
        });
        setCorrectStreak((prev) => {
          const newStreak = prev + 1;
          // 5개 연속 정답시 체력 회복
          if (newStreak % 5 === 0) {
            setHealth((h) => Math.min(100, h + 10));
          }
          return newStreak;
        });
        setBoxes((prev) => prev.filter((b) => b.id !== matchedBox!.id));
        setInput("");
      }
    },
    [boxes, combo, level, correctAnswers, createExplosion]
  );

  const gameLoop = useCallback(() => {
    setBoxes((prev) => {
      const updated = prev.map((box) => ({
        ...box,
        y: box.y + box.speed,
      }));

      // Remove boxes that hit bottom and lose health
      const hitBottom = updated.filter((box) => box.y >= 85);
      if (hitBottom.length > 0) {
        setHealth((h) => {
          const newHealth = h - hitBottom.length * 10; // 박스당 -10 체력
          if (newHealth <= 0) {
            setGameOver(true);
          }
          return Math.max(0, newHealth);
        });
        setCombo(0); // Reset combo on miss
        // Don't reset level when the player misses at high level.
        // Previously we forced the level back to 1 here, which frustrated
        // players. Keep the current `level` value and only reset the
        // level progress (answers for the current level) so they remain
        // at their achieved level but must re-earn progress for next level.
        setLevelCorrectAnswers(0); // Reset level progress
        setCorrectStreak(0); // Reset streak
      }

      return updated.filter((box) => box.y < 85);
    });

    // Update particles
    setParticles((prev) => {
      return prev
        .map((p) => ({
          ...p,
          x: p.x + p.vx,
          y: p.y + p.vy,
          vy: p.vy + 0.1, // gravity
          life: p.life - 0.02,
        }))
        .filter((p) => p.life > 0);
    });

    // Spawn new boxes
    spawnTimerRef.current += 1;
    // 레벨 1: 168프레임마다 (2.8초), 레벨 증가시 점점 빨라짐
    const spawnInterval = Math.max(168 - (level - 1) * 10, 93); // 최소 93프레임 (1.55초)
    if (spawnTimerRef.current >= spawnInterval) {
      spawnBox();
      spawnTimerRef.current = 0;
    }
  }, [level, spawnBox]);

  useEffect(() => {
    if (gameStarted && !gameOver) {
      gameLoopRef.current = window.setInterval(gameLoop, 1000 / 60); // 60 FPS
      return () => {
        if (gameLoopRef.current) clearInterval(gameLoopRef.current);
      };
    }
  }, [gameStarted, gameOver, gameLoop]);

  useEffect(() => {
    if (gameStarted && inputRef.current) {
      inputRef.current.focus();
    }
  }, [gameStarted]);

  // 30초마다 시간 보너스 증가 (속도 증가)
  useEffect(() => {
    if (!gameStarted || gameOver) return;

    const timeBonusInterval = setInterval(() => {
      setTimeBonus((prev) => prev + 1);
    }, 30000); // 30초마다

    return () => clearInterval(timeBonusInterval);
  }, [gameStarted, gameOver]);

  // 현재 사용자 ID 가져오기
  useEffect(() => {
    supabase.auth.getUser().then(({ data }: any) => {
      setCurrentUserId(data.user?.id || null);
    });
  }, []);

  const startGame = () => {
    setGameStarted(true);
    setGameOver(false);
    setScore(0);
    setHealth(100);
    setCombo(0);
    setMaxCombo(0);
    setLevel(1);
    setCorrectAnswers(0);
    setLevelCorrectAnswers(0);
    setTotalSpawned(0);
    setTimeBonus(0);
    setCorrectStreak(0);
    setBoxes([]);
    setParticles([]);
    setInput("");
    spawnTimerRef.current = 0;
    startTimeRef.current = Date.now();

    // Spawn initial box
    setTimeout(() => spawnBox(), 500);
  };

  const handleSubmitScore = async () => {
    const accuracy =
      totalSpawned > 0 ? Math.round((correctAnswers / totalSpawned) * 100) : 0;
    const durationMs = startTimeRef.current
      ? Date.now() - startTimeRef.current
      : 0;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      console.log("User not logged in, score not saved");
      return;
    }

    const username = user?.email?.split("@")[0] || "익명";

    try {
      // Call the database function to upsert best score
      const { error } = await supabase.rpc("upsert_typing_game_score", {
        p_user_id: user.id,
        p_username: username,
        p_score: score,
        p_level: level,
        p_max_combo: maxCombo,
        p_correct_answers: correctAnswers,
        p_total_spawned: totalSpawned,
        p_accuracy: accuracy,
        p_duration_ms: durationMs,
      });

      if (error) {
        console.error("Error submitting typing game score:", error);
      } else {
        console.log("Typing game score submitted successfully");
      }
    } catch (err) {
      console.error("Error submitting score:", err);
    }
  };

  useEffect(() => {
    if (gameOver && score > 0 && startTimeRef.current) {
      handleSubmitScore();
    }
  }, [gameOver]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInput(value);
    checkAnswer(value);
  };

  if (!gameStarted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-pink-900 text-white">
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
                  <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg">
                    <Keyboard className="h-6 w-6" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold">원소 타이핑 게임</h1>
                    <p className="text-sm text-gray-300">
                      빠르게 원소를 맞춰보세요
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex items-center justify-center">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl shadow-2xl p-12 max-w-2xl w-full border border-white/20">
            <div className="text-center">
              <Keyboard className="h-20 w-20 mx-auto mb-6 text-purple-400" />
              <h1 className="text-4xl font-bold mb-4">원소 타이핑 게임</h1>
              <p className="text-lg text-gray-300 mb-8">
                떨어지는 박스를 보고 빠르게 타이핑하세요!
              </p>

              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 mb-8 text-left border border-white/20">
                <h3 className="font-bold text-lg mb-3 text-purple-300">
                  게임 방법
                </h3>
                <ul className="space-y-2 text-gray-200">
                  <li>
                    📦 <strong>원소 기호</strong>가 보이면 →{" "}
                    <strong>원자 번호</strong>를 입력
                  </li>
                  <li>
                    🔢 <strong>원자 번호</strong>가 보이면 →{" "}
                    <strong>원소 기호</strong>를 입력
                  </li>
                  <li>⚡ 연속으로 맞추면 콤보 점수 증가!</li>
                  <li>💔 바닥에 닿으면 생명 -1 (총 3개)</li>
                  <li>📈 10개 맞출 때마다 레벨업!</li>
                </ul>
              </div>

              <button
                onClick={startGame}
                className="px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-bold text-xl hover:from-purple-700 hover:to-pink-700 transition-all transform hover:scale-105 shadow-lg"
              >
                게임 시작
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (gameOver) {
    const accuracy =
      totalSpawned > 0 ? Math.round((correctAnswers / totalSpawned) * 100) : 0;
    const duration = startTimeRef.current
      ? Math.round((Date.now() - startTimeRef.current) / 1000)
      : 0;

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-pink-900 text-white p-8">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Game Over Card */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl shadow-2xl p-12 border border-white/20">
            <div className="text-center">
              <Trophy className="h-20 w-20 mx-auto mb-6 text-yellow-400" />
              <h1 className="text-4xl font-bold mb-4">게임 종료!</h1>

              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-8 mb-8 border border-white/20">
                <div className="text-6xl font-black text-purple-300 mb-4">
                  {score}
                </div>
                <div className="text-xl text-gray-300 mb-6">최종 점수</div>

                <div className="grid grid-cols-2 gap-4 text-left">
                  <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                    <div className="text-sm text-gray-300">정확도</div>
                    <div className="text-2xl font-bold text-green-400">
                      {accuracy}%
                    </div>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                    <div className="text-sm text-gray-300">최고 콤보</div>
                    <div className="text-2xl font-bold text-orange-400">
                      {maxCombo}
                    </div>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                    <div className="text-sm text-gray-300">도달 레벨</div>
                    <div className="text-2xl font-bold text-purple-400">
                      Lv.{level}
                    </div>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
                    <div className="text-sm text-gray-300">플레이 시간</div>
                    <div className="text-2xl font-bold text-blue-400">
                      {duration}초
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-x-4">
                <button
                  onClick={startGame}
                  className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-bold hover:from-purple-700 hover:to-pink-700 transition-all"
                >
                  다시 하기
                </button>
                <button
                  onClick={onBack}
                  className="px-6 py-3 bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg font-bold hover:bg-white/20 transition-all flex items-center gap-2 inline-flex"
                >
                  <ChevronLeft className="h-5 w-5" />
                  메인으로
                </button>
              </div>
            </div>
          </div>

          {/* Leaderboard */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl shadow-lg p-6 border border-white/20">
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <Trophy className="h-6 w-6 text-yellow-400" />
              타이핑 게임 랭킹
            </h2>
            <TypingLeaderboard
              limit={50}
              currentUserId={currentUserId || undefined}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-pink-900 relative overflow-hidden">
      {/* Back Button (게임 중 - 상단 중앙) */}
      {gameStarted && (
        <button
          onClick={onBack}
          className="absolute top-2 left-1/2 transform -translate-x-1/2 z-20 px-4 py-2 bg-red-500/90 backdrop-blur-sm text-white rounded-lg font-semibold hover:bg-red-600 transition-all flex items-center gap-2 shadow-lg"
        >
          <ChevronLeft className="h-5 w-5" />
          나가기
        </button>
      )}

      {/* Top HUD */}
      <div className="absolute top-0 left-0 right-0 bg-white/90 backdrop-blur-sm shadow-md z-10 p-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-center mb-3">
            <div className="flex gap-6">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-yellow-500" />
                <span className="font-bold text-xl text-gray-800">{score}</span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-orange-500" />
                <span className="font-bold text-xl text-orange-600">
                  x{combo}
                </span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-600">레벨 {level}</div>
              <div className="text-lg font-bold text-purple-600">
                {levelCorrectAnswers} / {getRequiredAnswers(level)}
              </div>
            </div>
          </div>

          {/* Health Bar */}
          <div className="w-full">
            <div className="flex items-center gap-2 mb-1">
              <Heart className="h-4 w-4 text-red-500" />
              <span className="text-sm font-semibold text-gray-700">체력</span>
              <span className="text-sm font-bold text-gray-800">{health}%</span>
            </div>
            <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  health > 50
                    ? "bg-green-500"
                    : health > 25
                    ? "bg-yellow-500"
                    : "bg-red-500"
                }`}
                style={{ width: `${health}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Game Area */}
      <div className="absolute inset-0 pt-28 pb-32">
        {/* Particles (폭죽 효과) */}
        {particles.map((particle) => (
          <div
            key={particle.id}
            className="absolute w-2 h-2 rounded-full pointer-events-none"
            style={{
              left: `${particle.x}%`,
              top: `${particle.y}%`,
              backgroundColor: particle.color,
              opacity: particle.life,
              transform: "translate(-50%, -50%)",
            }}
          />
        ))}

        {/* Falling Boxes */}
        {boxes.map((box) => (
          <div
            key={box.id}
            className="absolute transition-all duration-100"
            style={{
              left: `${box.x}%`,
              top: `${box.y}%`,
              transform: "translate(-50%, -50%)",
            }}
          >
            <div className="bg-gradient-to-br from-purple-500 to-pink-500 text-white rounded-xl shadow-2xl p-6 min-w-[120px] text-center border-4 border-white">
              <div className="text-3xl font-black">
                {box.showSymbol ? box.element.symbol : box.element.atomicNumber}
              </div>
              <div className="text-xs mt-1 opacity-75">
                {box.showSymbol ? "번호 입력" : "기호 입력"}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom danger zone indicator */}
      <div className="absolute bottom-32 left-0 right-0 h-2 bg-gradient-to-t from-red-500/50 to-transparent" />

      {/* Input Area */}
      <div className="absolute bottom-0 left-0 right-0 bg-white/95 backdrop-blur-sm shadow-lg p-6">
        <div className="max-w-2xl mx-auto">
          <div className="flex gap-4 items-center">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={handleInputChange}
              placeholder="답을 입력하세요..."
              className="flex-1 px-6 py-4 text-2xl font-bold border-4 border-purple-300 rounded-xl focus:border-purple-500 focus:outline-none text-center"
              autoComplete="off"
              autoFocus
            />
          </div>
          <div className="mt-3 text-center text-sm text-gray-600">
            정확도:{" "}
            {totalSpawned > 0
              ? Math.round((correctAnswers / totalSpawned) * 100)
              : 0}
            % ({correctAnswers}/{totalSpawned})
          </div>
        </div>
      </div>
    </div>
  );
}
