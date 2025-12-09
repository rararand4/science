import React, { useState, useEffect } from "react";
import {
  ChevronLeft,
  Clock,
  Trophy,
  Zap,
  Play,
  RotateCcw,
  Award,
} from "lucide-react";
import { extendedElements } from "../utils/extendedElementData";

interface MatchingPuzzleGameProps {
  onBack: () => void;
}

type GameMode = "menu" | "infinite" | "normal" | "result";

interface Card {
  id: string;
  type: "number" | "symbol";
  value: string;
  atomicNumber: number;
  matched: boolean;
  x: number;
  y: number;
}

export function MatchingPuzzleGame({ onBack }: MatchingPuzzleGameProps) {
  const [mode, setMode] = useState<GameMode>("menu");
  const [lastMode, setLastMode] = useState<"infinite" | "normal">("infinite");
  const [cards, setCards] = useState<Card[]>([]);
  const [selectedCards, setSelectedCards] = useState<Card[]>([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [matches, setMatches] = useState(0);

  // 게임 타이머
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (isPlaying) {
      interval = setInterval(() => {
        if (mode === "infinite") {
          setTimeLeft((prev) => {
            if (prev <= 1) {
              setIsPlaying(false);
              setMode("result");
              return 0;
            }
            return prev - 1;
          });
        } else if (mode === "normal") {
          setTimeElapsed((prev) => prev + 1);
        }
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying, mode]);

  // 카드 생성
  const generateCards = (count: number): Card[] => {
    const elements = extendedElements
      .filter((e) => e.atomicNumber >= 1 && e.atomicNumber <= 20)
      .sort(() => Math.random() - 0.5)
      .slice(0, count);

    const newCards: Card[] = [];
    const gridSize = Math.ceil(Math.sqrt(count * 2));

    elements.forEach((element, index) => {
      // 번호 카드
      newCards.push({
        id: `num-${element.atomicNumber}`,
        type: "number",
        value: element.atomicNumber.toString(),
        atomicNumber: element.atomicNumber,
        matched: false,
        x: Math.floor(Math.random() * gridSize),
        y: Math.floor(Math.random() * gridSize),
      });

      // 기호 카드
      newCards.push({
        id: `sym-${element.atomicNumber}`,
        type: "symbol",
        value: element.symbol,
        atomicNumber: element.atomicNumber,
        matched: false,
        x: Math.floor(Math.random() * gridSize),
        y: Math.floor(Math.random() * gridSize),
      });
    });

    // 랜덤 배치
    return newCards
      .sort(() => Math.random() - 0.5)
      .map((card, index) => ({
        ...card,
        x: index % gridSize,
        y: Math.floor(index / gridSize),
      }));
  };

  const startInfiniteMode = () => {
    setMode("infinite");
    setLastMode("infinite");
    setCards(generateCards(8));
    setScore(0);
    setMatches(0);
    setTimeLeft(60);
    setIsPlaying(true);
    setSelectedCards([]);
  };

  const startNormalMode = () => {
    setMode("normal");
    setLastMode("normal");
    setCards(generateCards(10));
    setScore(0);
    setMatches(0);
    setTimeElapsed(0);
    setIsPlaying(true);
    setSelectedCards([]);
  };

  const handleCardClick = (card: Card) => {
    if (card.matched || selectedCards.find((c) => c.id === card.id)) return;

    const newSelected = [...selectedCards, card];
    setSelectedCards(newSelected);

    if (newSelected.length === 2) {
      // 매칭 체크
      if (newSelected[0].atomicNumber === newSelected[1].atomicNumber) {
        // 매치 성공!
        setCards((prev) =>
          prev.map((c) =>
            c.atomicNumber === newSelected[0].atomicNumber
              ? { ...c, matched: true }
              : c
          )
        );
        setScore((prev) => prev + 100);
        setMatches((prev) => prev + 1);

        // 무한 모드에서 시간 추가
        if (mode === "infinite") {
          setTimeLeft((prev) => prev + 5);
        }

        setTimeout(() => {
          setSelectedCards([]);

          // 모든 카드가 매칭되었는지 체크
          const remainingCards = cards.filter(
            (c) => c.atomicNumber !== newSelected[0].atomicNumber && !c.matched
          );

          if (remainingCards.length === 0) {
            if (mode === "normal") {
              setIsPlaying(false);
              setMode("result");
            } else if (mode === "infinite") {
              // 무한 모드에서는 새 카드 추가
              setCards(generateCards(8));
            }
          }
        }, 500);
      } else {
        // 매치 실패
        setTimeout(() => {
          setSelectedCards([]);
        }, 1000);
      }
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-cyan-50 to-teal-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-cyan-600 shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={onBack}
                className="p-2 hover:bg-white/20 rounded-lg transition-all text-white"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-white">매칭 퍼즐</h1>
                <p className="text-sm text-blue-100">
                  원소 번호와 기호를 연결하세요
                </p>
              </div>
            </div>
            {(mode === "infinite" || mode === "normal") && (
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg">
                  <Trophy className="h-5 w-5 text-white" />
                  <span className="text-xl font-bold text-white">{score}</span>
                </div>
                <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg">
                  <Clock className="h-5 w-5 text-white" />
                  <span className="text-xl font-bold text-white">
                    {mode === "infinite"
                      ? formatTime(timeLeft)
                      : formatTime(timeElapsed)}
                  </span>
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
              {/* 무한 모드 */}
              <div className="bg-white rounded-2xl shadow-lg border-2 border-orange-200 overflow-hidden hover:shadow-xl transition-all">
                <div className="bg-gradient-to-br from-orange-500 to-amber-500 p-6">
                  <Zap className="h-12 w-12 text-white mx-auto mb-3" />
                  <h2 className="text-2xl font-bold text-white text-center">
                    무한 모드
                  </h2>
                </div>
                <div className="p-6 space-y-4">
                  <p className="text-gray-700 text-center">
                    시간이 줄어들지만 매치 성공 시 시간이 늘어납니다!
                  </p>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• 시작 시간: 60초</li>
                    <li>• 매치 성공 시 +5초</li>
                    <li>• 계속해서 새로운 카드 등장</li>
                    <li>• 최고 점수 도전!</li>
                  </ul>
                  <button
                    onClick={startInfiniteMode}
                    className="w-full bg-gradient-to-r from-orange-600 to-amber-600 text-white py-3 rounded-lg font-semibold hover:from-orange-700 hover:to-amber-700 transition-all flex items-center justify-center gap-2 shadow-md"
                  >
                    <Play className="h-5 w-5" />
                    시작하기
                  </button>
                </div>
              </div>

              {/* 일반 모드 */}
              <div className="bg-white rounded-2xl shadow-lg border-2 border-blue-200 overflow-hidden hover:shadow-xl transition-all">
                <div className="bg-gradient-to-br from-blue-500 to-cyan-500 p-6">
                  <Clock className="h-12 w-12 text-white mx-auto mb-3" />
                  <h2 className="text-2xl font-bold text-white text-center">
                    일반 모드
                  </h2>
                </div>
                <div className="p-6 space-y-4">
                  <p className="text-gray-700 text-center">
                    정해진 카드를 모두 매칭하세요!
                  </p>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• 10쌍의 카드</li>
                    <li>• 시간 제한 없음</li>
                    <li>• 완료 시간 측정</li>
                    <li>• 최단 시간 기록!</li>
                  </ul>
                  <button
                    onClick={startNormalMode}
                    className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 text-white py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-cyan-700 transition-all flex items-center justify-center gap-2 shadow-md"
                  >
                    <Play className="h-5 w-5" />
                    시작하기
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {(mode === "infinite" || mode === "normal") && (
          <div className="space-y-6">
            {/* Game Board */}
            <div className="bg-white rounded-xl shadow-lg p-6 border-2 border-blue-200">
              <div className="grid grid-cols-5 gap-3">
                {cards.map((card) => (
                  <button
                    key={card.id}
                    onClick={() => handleCardClick(card)}
                    disabled={card.matched}
                    className={`aspect-square rounded-lg font-bold text-lg transition-all transform ${
                      card.matched
                        ? "bg-gray-200 text-gray-400 cursor-not-allowed opacity-50"
                        : selectedCards.find((c) => c.id === card.id)
                        ? "bg-gradient-to-br from-blue-500 to-cyan-500 text-white scale-105 shadow-lg"
                        : card.type === "number"
                        ? "bg-gradient-to-br from-orange-400 to-amber-400 text-white hover:scale-105 shadow-md"
                        : "bg-gradient-to-br from-purple-400 to-pink-400 text-white hover:scale-105 shadow-md"
                    }`}
                  >
                    {card.value}
                  </button>
                ))}
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-white rounded-lg p-4 text-center border-2 border-blue-200">
                <Trophy className="h-6 w-6 text-blue-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-blue-700">{score}</div>
                <div className="text-sm text-gray-600">점수</div>
              </div>
              <div className="bg-white rounded-lg p-4 text-center border-2 border-green-200">
                <Award className="h-6 w-6 text-green-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-green-700">
                  {matches}
                </div>
                <div className="text-sm text-gray-600">매칭 수</div>
              </div>
              <div className="bg-white rounded-lg p-4 text-center border-2 border-purple-200">
                <Clock className="h-6 w-6 text-purple-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-purple-700">
                  {mode === "infinite"
                    ? formatTime(timeLeft)
                    : formatTime(timeElapsed)}
                </div>
                <div className="text-sm text-gray-600">시간</div>
              </div>
            </div>
          </div>
        )}

        {mode === "result" && (
          <div className="space-y-6">
            {/* Result Card */}
            <div className="bg-gradient-to-br from-blue-500 to-cyan-600 rounded-2xl shadow-xl p-8 text-white text-center">
              <Trophy className="h-20 w-20 mx-auto mb-4" />
              <h2 className="text-4xl font-bold mb-2">게임 완료!</h2>
              <div className="bg-white/20 backdrop-blur-sm rounded-xl p-6 mt-6">
                <div className="text-6xl font-bold mb-2">{score}</div>
                <div className="text-xl">최종 점수</div>
                <div className="mt-4 text-lg">
                  매칭 수: {matches} | 시간:{" "}
                  {lastMode === "infinite"
                    ? formatTime(60 - timeLeft)
                    : formatTime(timeElapsed)}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-4">
              <button
                onClick={() => setMode("menu")}
                className="flex-1 py-3 bg-white border-2 border-blue-300 text-blue-700 rounded-lg font-semibold hover:bg-blue-50 transition-all"
              >
                메뉴로 돌아가기
              </button>
              <button
                onClick={
                  lastMode === "infinite" ? startInfiniteMode : startNormalMode
                }
                className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-cyan-700 transition-all flex items-center justify-center gap-2 shadow-md"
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
