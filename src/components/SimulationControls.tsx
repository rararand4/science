import React from 'react';
import { Play, Pause, RotateCcw, Info } from 'lucide-react';

interface SimulationControlsProps {
  isAnimating: boolean;
  onStartAnimation: () => void;
  onPauseAnimation: () => void;
  onResetAnimation: () => void;
  onShowInfo: () => void;
  disabled: boolean;
}

export function SimulationControls({
  isAnimating,
  onStartAnimation,
  onPauseAnimation,
  onResetAnimation,
  onShowInfo,
  disabled,
}: SimulationControlsProps) {
  return (
    <div className="bg-gradient-to-br from-white to-slate-50 p-6 rounded-lg shadow-md border border-slate-200">
      <h2 className="text-xl font-bold text-gray-800 mb-4">시뮬레이션 제어</h2>
      <div className="grid grid-cols-2 gap-3">
        {!isAnimating ? (
          <button
            onClick={onStartAnimation}
            disabled={disabled}
            className="flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed transition-all shadow-sm hover:shadow-md"
          >
            <Play className="h-5 w-5" />
            <span className="font-medium">시작</span>
          </button>
        ) : (
          <button
            onClick={onPauseAnimation}
            className="flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-amber-500 to-amber-600 text-white rounded-lg hover:from-amber-600 hover:to-amber-700 transition-all shadow-sm hover:shadow-md"
          >
            <Pause className="h-5 w-5" />
            <span className="font-medium">일시정지</span>
          </button>
        )}

        <button
          onClick={onResetAnimation}
          disabled={disabled}
          className="flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-slate-600 to-slate-700 text-white rounded-lg hover:from-slate-700 hover:to-slate-800 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed transition-all shadow-sm hover:shadow-md"
        >
          <RotateCcw className="h-5 w-5" />
          <span className="font-medium">초기화</span>
        </button>

        <button
          onClick={onShowInfo}
          disabled={disabled}
          className="col-span-2 flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg hover:from-cyan-700 hover:to-blue-700 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed transition-all shadow-sm hover:shadow-md"
        >
          <Info className="h-5 w-5" />
          <span className="font-medium">정보 보기/숨기기</span>
        </button>
      </div>
    </div>
  );
}
