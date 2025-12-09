import React, { useState, useCallback } from 'react';
import { ElementInput } from './components/ElementInput';
import { AtomVisualization } from './components/AtomVisualization';
import { IonizationInfo } from './components/IonizationInfo';
import { SimulationControls } from './components/SimulationControls';
import { IonTypeFilter } from './components/IonTypeFilter';
import { Element } from './types/Element';
import { createElement, findElementBySymbol, getElementsByIonType } from './utils/elementUtils';
import { Atom, AlertCircle } from 'lucide-react';

function App() {
  const [currentElement, setCurrentElement] = useState<Element | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [error, setError] = useState<string>('');
  const [selectedIonType, setSelectedIonType] = useState<Element['ionType'] | 'all'>('all');

  // 이온 타입별 개수 계산
  const ionTypeCounts = {
    cation: getElementsByIonType('cation').length,
    anion: getElementsByIonType('anion').length,
    noble: getElementsByIonType('noble').length,
    neutral: getElementsByIonType('neutral').length
  };

  const handleElementSelect = useCallback((atomicNumber: number, symbol: string) => {
    setError('');
    let element: Element | null = null;

    if (symbol) {
      element = findElementBySymbol(symbol);
      if (!element) {
        setError(`원소기호 "${symbol}"를 찾을 수 없습니다. (지원 범위: H~Ca, 원자번호 1~20)`);
        return;
      }
    } else if (atomicNumber > 0) {
      element = createElement(atomicNumber);
      if (!element) {
        setError(`원자번호 ${atomicNumber}는 지원되지 않습니다. (지원 범위: 1~20)`);
        return;
      }
    }

    if (element) {
      setCurrentElement(element);
      setIsAnimating(false);
      setShowInfo(true);
    }
  }, []);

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
    // 현재 원소를 다시 설정하여 중성 상태로 초기화
    if (currentElement) {
      setCurrentElement({ ...currentElement });
    }
  }, []);

  const handleAnimationComplete = useCallback(() => {
    setIsAnimating(false);
  }, []);

  const handleShowInfo = useCallback(() => {
    setShowInfo(!showInfo);
  }, [showInfo]);

  const handleIonTypeFilter = useCallback((type: Element['ionType'] | 'all') => {
    setSelectedIonType(type);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-blue-50 to-cyan-50">
      {/* 헤더 */}
      <header className="bg-white shadow-lg border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center space-x-3">
            <div className="flex items-center justify-center w-12 h-12 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg">
              <Atom className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">원소 이온화 시뮬레이션</h1>
              <p className="text-gray-600 mt-1">자연에서 일어나는 이온화 과정을 시각화하여 학습해보세요</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 왼쪽 패널: 입력 및 컨트롤 */}
          <div className="lg:col-span-1 space-y-6">
            {/* 원소 입력 */}
            <div className="bg-white p-6 rounded-lg shadow-md border">
              <h2 className="text-xl font-bold text-gray-800 mb-4">원소 선택</h2>
              <ElementInput onElementSelect={handleElementSelect} />
              
              {error && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-2">
                  <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                  <p className="text-red-700 text-sm">{error}</p>
                </div>
              )}
            </div>

            {/* 이온 타입 필터 */}
            <IonTypeFilter 
              selectedType={selectedIonType}
              onTypeSelect={handleIonTypeFilter}
              counts={ionTypeCounts}
              onElementSelect={handleElementSelect}
            />

            {/* 시뮬레이션 컨트롤 */}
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

            {/* 지원 원소 안내 */}
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h3 className="font-medium text-blue-800 mb-2">지원하는 원소 (1~20번)</h3>
              <div className="text-xs text-blue-700 space-y-1">
                <p><strong>1-2주기:</strong> H, He, Li, Be, B, C, N, O, F, Ne</p>
                <p><strong>3주기:</strong> Na, Mg, Al, Si, P, S, Cl, Ar</p>
                <p><strong>4주기:</strong> K, Ca</p>
              </div>
            </div>
          </div>

          {/* 오른쪽 패널: 시각화 및 정보 */}
          <div className="lg:col-span-2 space-y-6">
            {currentElement ? (
              <>
                {/* 원자 시각화 */}
                <div className="bg-white rounded-lg shadow-md border">
                  <div className="p-6 border-b">
                    <h2 className="text-xl font-bold text-gray-800">
                      {currentElement.name} ({currentElement.symbol}) 원자 구조
                    </h2>
                    <p className="text-gray-600 mt-1">
                      원자번호 {currentElement.atomicNumber} • {currentElement.group}족 {currentElement.period}주기
                    </p>
                  </div>
                  <AtomVisualization 
                    element={currentElement}
                    isAnimating={isAnimating}
                    onAnimationComplete={handleAnimationComplete}
                  />
                </div>

                {/* 이온화 정보 */}
                {showInfo && (
                  <div className="bg-white rounded-lg shadow-md border">
                    <div className="p-6 border-b">
                      <h2 className="text-xl font-bold text-gray-800">이온화 정보</h2>
                    </div>
                    <div className="p-6">
                      <IonizationInfo element={currentElement} />
                    </div>
                  </div>
                )}
              </>
            ) : (
              /* 초기 상태 안내 */
              <div className="bg-white rounded-lg shadow-md border p-12 text-center">
                <div className="flex justify-center mb-6">
                  <div className="w-24 h-24 bg-gradient-to-r from-blue-100 to-indigo-100 rounded-full flex items-center justify-center">
                    <Atom className="h-12 w-12 text-blue-600" />
                  </div>
                </div>
                <h3 className="text-2xl font-bold text-gray-800 mb-4">
                  원소를 선택해주세요
                </h3>
                <p className="text-gray-600 max-w-md mx-auto">
                  원소기호나 원자번호를 입력하여 해당 원소의 이온화 과정을 시뮬레이션으로 확인해보세요. 
                  자연에서 일어나는 실제 이온화 패턴을 학습할 수 있습니다.
                </p>
                <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-lg mx-auto">
                  {[
                    { symbol: 'Na', name: '나트륨', type: '양이온' },
                    { symbol: 'Cl', name: '염소', type: '음이온' },
                    { symbol: 'Ne', name: '네온', type: '희가스' },
                    { symbol: 'C', name: '탄소', type: '중성' }
                  ].map(example => (
                    <button
                      key={example.symbol}
                      onClick={() => handleElementSelect(0, example.symbol)}
                      className="p-3 bg-gray-50 hover:bg-gray-100 rounded-lg border transition-colors"
                    >
                      <div className="font-bold text-lg">{example.symbol}</div>
                      <div className="text-xs text-gray-600">{example.name}</div>
                      <div className="text-xs text-blue-600">{example.type}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* 푸터 */}
      <footer className="bg-white border-t mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center text-gray-600">
            <p className="text-sm">
              이 시뮬레이션은 자연에서 일어나는 실제 이온화 패턴을 기반으로 제작되었습니다.
            </p>
            <p className="text-xs mt-2">
              TypeScript + React로 구현된 교육용 화학 시뮬레이션
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;