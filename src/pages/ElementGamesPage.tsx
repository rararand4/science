import React, { useState } from "react";
import { ChevronLeft, Keyboard, Grid3x3, Layers } from "lucide-react";
import { ElementTypingGame } from "../components/ElementTypingGame";
import { MatchingPuzzleGame } from "../components/MatchingPuzzleGame";
import { CardMatchingGame } from "../components/CardMatchingGame";
// Game selection page with three game modes

interface ElementGamesPageProps {
  onBack: () => void;
}

type GameMode = "menu" | "typing" | "matching-puzzle" | "card-matching";

export function ElementGamesPage({ onBack }: ElementGamesPageProps) {
  const [gameMode, setGameMode] = useState<GameMode>("menu");

  const handleBackToMenu = () => {
    setGameMode("menu");
  };

  if (gameMode === "typing") {
    return <ElementTypingGame onBack={handleBackToMenu} />;
  }

  if (gameMode === "matching-puzzle") {
    return <MatchingPuzzleGame onBack={handleBackToMenu} />;
  }

  if (gameMode === "card-matching") {
    return <CardMatchingGame onBack={handleBackToMenu} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-rose-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="p-2 hover:bg-white/20 rounded-lg transition-all text-white"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 backdrop-blur-sm rounded-lg">
                <Keyboard className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">원소 게임</h1>
                <p className="text-sm text-purple-100">
                  다양한 게임으로 원소를 학습하세요
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Game Selection */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid md:grid-cols-3 gap-6">
          {/* 타이핑 게임 */}
          <button
            onClick={() => setGameMode("typing")}
            className="group bg-white rounded-2xl shadow-lg border-2 border-purple-200 overflow-hidden hover:shadow-xl transition-all transform hover:scale-105"
          >
            <div className="bg-gradient-to-br from-purple-500 to-pink-500 p-6">
              <Keyboard className="h-12 w-12 text-white mx-auto mb-3" />
              <h2 className="text-2xl font-bold text-white text-center">
                원소 타이핑
              </h2>
            </div>
            <div className="p-6">
              <p className="text-gray-700 text-center mb-4">
                떨어지는 원소를 빠르게 타이핑하세요
              </p>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>• 실시간 점수 기록</li>
                <li>• 난이도 증가</li>
                <li>• 글로벌 랭킹</li>
              </ul>
            </div>
          </button>

          {/* 매칭 퍼즐 게임 */}
          <button
            onClick={() => setGameMode("matching-puzzle")}
            className="group bg-white rounded-2xl shadow-lg border-2 border-blue-200 overflow-hidden hover:shadow-xl transition-all transform hover:scale-105"
          >
            <div className="bg-gradient-to-br from-blue-500 to-cyan-500 p-6">
              <Grid3x3 className="h-12 w-12 text-white mx-auto mb-3" />
              <h2 className="text-2xl font-bold text-white text-center">
                매칭 퍼즐
              </h2>
            </div>
            <div className="p-6">
              <p className="text-gray-700 text-center mb-4">
                원소 번호와 기호를 매칭하세요
              </p>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>• 무한 모드 (시간 추가)</li>
                <li>• 일반 모드 (시간 측정)</li>
                <li>• 사천성 스타일</li>
              </ul>
            </div>
          </button>

          {/* 카드 뒤집기 게임 */}
          <button
            onClick={() => setGameMode("card-matching")}
            className="group bg-white rounded-2xl shadow-lg border-2 border-green-200 overflow-hidden hover:shadow-xl transition-all transform hover:scale-105"
          >
            <div className="bg-gradient-to-br from-green-500 to-emerald-500 p-6">
              <Layers className="h-12 w-12 text-white mx-auto mb-3" />
              <h2 className="text-2xl font-bold text-white text-center">
                카드 짝맞추기
              </h2>
            </div>
            <div className="p-6">
              <p className="text-gray-700 text-center mb-4">
                카드를 뒤집어 원소 짝을 맞추세요
              </p>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>• 1인 모드 (시간 측정)</li>
                <li>• 2인 대전 (온라인)</li>
                <li>• 레이팅 시스템</li>
              </ul>
            </div>
          </button>
        </div>

        {/* Info Section */}
        <div className="mt-8 bg-gradient-to-br from-purple-100 to-pink-100 rounded-2xl p-6 border-2 border-purple-300">
          <h3 className="text-xl font-bold text-purple-900 mb-4">게임 안내</h3>
          <div className="grid md:grid-cols-3 gap-4 text-purple-900">
            <div>
              <h4 className="font-semibold mb-2">🎯 타이핑 게임</h4>
              <p className="text-sm">
                화면 위에서 떨어지는 원소를 빠르게 입력하여 높은 점수를
                획득하세요.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-2">🧩 매칭 퍼즐</h4>
              <p className="text-sm">
                원소 번호와 기호가 적힌 카드를 찾아 연결하여 제거하세요. 프렌즈
                사천성 스타일!
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-2">🃏 카드 짝맞추기</h4>
              <p className="text-sm">
                뒤집힌 카드 중에서 원소와 기호의 짝을 맞추세요. 온라인 대전도
                가능합니다!
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
