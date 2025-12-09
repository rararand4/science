import React, { useState, useCallback } from "react";
import { ElementInput } from "./ElementInput";
import { AtomVisualization } from "./AtomVisualization";
import { InteractiveAtomVisualization } from "./InteractiveAtomVisualization";
import { IonizationInfo } from "./IonizationInfo";
import { SimulationControls } from "./SimulationControls";
import { IonTypeFilter } from "./IonTypeFilter";
import { Element } from "../types/Element";
import {
  createElement,
  findElementBySymbol,
  getElementsByIonType,
} from "../utils/elementUtils";
import { Play, Hand, ChevronLeft, Microscope } from "lucide-react";

type ViewMode = "auto" | "interactive";

interface SimulatorViewProps {
  onBack: () => void;
}

export function SimulatorView({ onBack }: SimulatorViewProps) {
  const [currentElement, setCurrentElement] = useState<Element | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [error, setError] = useState<string>("");
  const [selectedIonType, setSelectedIonType] = useState<
    Element["ionType"] | "all"
  >("all");
  const [viewMode, setViewMode] = useState<ViewMode>("interactive");

  const ionTypeCounts = {
    cation: getElementsByIonType("cation").length,
    anion: getElementsByIonType("anion").length,
    noble: getElementsByIonType("noble").length,
    neutral: getElementsByIonType("neutral").length,
  };

  const handleElementSelect = useCallback(
    (atomicNumber: number, symbol: string) => {
      setError("");
      let element: Element | null = null;

      if (symbol) {
        element = findElementBySymbol(symbol);
        if (!element) {
          setError(
            `원소기호 "${symbol}"를 찾을 수 없습니다. (지원 범위: H~Ca, 원자번호 1~20)`
          );
          return;
        }
      } else if (atomicNumber > 0) {
        element = createElement(atomicNumber);
        if (!element) {
          setError(
            `원자번호 ${atomicNumber}는 지원되지 않습니다. (지원 범위: 1~20)`
          );
          return;
        }
      }

      if (element) {
        setCurrentElement(element);
        setIsAnimating(false);
        setShowInfo(true);
      }
    },
    []
  );

  const handleStartAnimation = useCallback(() => {
    if (currentElement) {
      setIsAnimating(true);
    }
  }, [currentElement]);

  const handlePauseAnimation = useCallback(() => {
    setIsAnimating(false);
  }, []);

  const handleResetAnimation = useCallback(() => {
    setIsAnimating(false);
    if (currentElement) {
      setCurrentElement({ ...currentElement });
    }
  }, [currentElement]);

  const handleAnimationComplete = useCallback(() => {
    setIsAnimating(false);
  }, []);

  const handleShowInfo = useCallback(() => {
    setShowInfo(!showInfo);
  }, [showInfo]);

  const handleIonTypeFilter = useCallback(
    (type: Element["ionType"] | "all") => {
      setSelectedIonType(type);
    },
    []
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-cyan-900 text-white">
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
                <div className="p-2 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg">
                  <Microscope className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold">원소 이온화 시뮬레이터</h1>
                  <p className="text-sm text-gray-300">
                    인터랙티브하게 이온화 과정을 체험해보세요
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <aside className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">
                원소 검색
              </h2>
              <ElementInput onElementSelect={handleElementSelect} />

              {error && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                  {error}
                </div>
              )}
            </div>

            <IonTypeFilter
              selectedType={selectedIonType}
              onTypeSelect={handleIonTypeFilter}
              counts={ionTypeCounts}
              onElementSelect={handleElementSelect}
            />

            {currentElement && (
              <SimulationControls
                isAnimating={isAnimating}
                onStartAnimation={handleStartAnimation}
                onPauseAnimation={handlePauseAnimation}
                onResetAnimation={handleResetAnimation}
                onShowInfo={handleShowInfo}
                disabled={!currentElement}
              />
            )}

            <div className="bg-gradient-to-br from-blue-50 to-cyan-50 p-4 rounded-xl border border-blue-200">
              <h3 className="font-semibold text-blue-900 mb-3 text-sm">
                지원하는 원소
              </h3>
              <div className="text-xs text-blue-800 space-y-2">
                <p>
                  <strong>주기 1-2:</strong> H, He, Li, Be, B, C, N, O, F, Ne
                </p>
                <p>
                  <strong>주기 3:</strong> Na, Mg, Al, Si, P, S, Cl, Ar
                </p>
                <p>
                  <strong>주기 4:</strong> K, Ca
                </p>
              </div>
            </div>
          </aside>

          <div className="lg:col-span-2 space-y-6">
            {currentElement ? (
              <>
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                  <div className="p-6 border-b border-slate-200 bg-gradient-to-r from-blue-50 to-cyan-50">
                    <div className="mb-4">
                      <h2 className="text-2xl font-bold text-gray-900">
                        {currentElement.name}
                        <span className="ml-2 text-blue-600">
                          ({currentElement.symbol})
                        </span>
                      </h2>
                      <p className="text-gray-600 mt-2">
                        원자번호 {currentElement.atomicNumber} ·{" "}
                        {currentElement.group}족 {currentElement.period}주기
                      </p>
                    </div>

                    <div className="flex gap-2 flex-wrap">
                      <button
                        onClick={() => setViewMode("interactive")}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                          viewMode === "interactive"
                            ? "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md"
                            : "bg-white text-gray-600 border border-gray-300 hover:bg-gray-50"
                        }`}
                      >
                        <Hand className="h-4 w-4" />
                        인터랙티브
                      </button>
                      <button
                        onClick={() => setViewMode("auto")}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                          viewMode === "auto"
                            ? "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md"
                            : "bg-white text-gray-600 border border-gray-300 hover:bg-gray-50"
                        }`}
                      >
                        <Play className="h-4 w-4" />
                        자동 애니메이션
                      </button>
                    </div>
                  </div>

                  <div className="p-6">
                    {viewMode === "interactive" ? (
                      <InteractiveAtomVisualization element={currentElement} />
                    ) : (
                      <AtomVisualization
                        element={currentElement}
                        isAnimating={isAnimating}
                        onAnimationComplete={handleAnimationComplete}
                      />
                    )}
                  </div>
                </div>

                {showInfo && (
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="p-6 border-b border-slate-200 bg-gradient-to-r from-green-50 to-emerald-50">
                      <h2 className="text-xl font-bold text-gray-900">
                        이온화 정보
                      </h2>
                    </div>
                    <div className="p-6">
                      <IonizationInfo element={currentElement} />
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-blue-100 to-cyan-100 rounded-2xl mb-6">
                  <Play className="h-10 w-10 text-blue-600" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">
                  원소를 선택해주세요
                </h3>
                <p className="text-gray-600 max-w-md mx-auto mb-8">
                  원소기호나 원자번호를 입력하여 해당 원소의 이온화 과정을
                  체험해보세요.
                </p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-lg mx-auto">
                  {[
                    { symbol: "Na", name: "나트륨" },
                    { symbol: "Cl", name: "염소" },
                    { symbol: "Ne", name: "네온" },
                    { symbol: "C", name: "탄소" },
                  ].map((example) => (
                    <button
                      key={example.symbol}
                      onClick={() => handleElementSelect(0, example.symbol)}
                      className="p-3 bg-gradient-to-br from-blue-50 to-cyan-50 hover:from-blue-100 hover:to-cyan-100 rounded-lg border border-blue-200 transition-all hover:shadow-md"
                    >
                      <div className="font-bold text-lg text-blue-600">
                        {example.symbol}
                      </div>
                      <div className="text-xs text-gray-600">
                        {example.name}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
