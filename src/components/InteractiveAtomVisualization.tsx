import React, { useEffect, useState, useRef } from 'react';
import { Element } from '../types/Element';
import { Hand, RotateCcw, Sparkles } from 'lucide-react';

interface InteractiveAtomVisualizationProps {
  element: Element;
}

interface DraggingElectron {
  shellIndex: number;
  electronIndex: number;
  x: number;
  y: number;
}

export function InteractiveAtomVisualization({ element }: InteractiveAtomVisualizationProps) {
  const [currentConfig, setCurrentConfig] = useState<number[]>(element.electronConfig);
  const [draggingElectron, setDraggingElectron] = useState<DraggingElectron | null>(null);
  const [removedElectrons, setRemovedElectrons] = useState<number>(0);
  const [addedElectrons, setAddedElectrons] = useState<number>(0);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    setCurrentConfig(element.electronConfig);
    setRemovedElectrons(0);
    setAddedElectrons(0);
    setDraggingElectron(null);
  }, [element]);

  const getIonColor = () => {
    switch (element.ionType) {
      case 'cation':
        return { primary: '#3b82f6', secondary: '#60a5fa', glow: '#93c5fd' };
      case 'anion':
        return { primary: '#8b5cf6', secondary: '#a78bfa', glow: '#c4b5fd' };
      case 'noble':
        return { primary: '#10b981', secondary: '#34d399', glow: '#6ee7b7' };
      default:
        return { primary: '#f59e0b', secondary: '#fbbf24', glow: '#fcd34d' };
    }
  };

  const colors = getIonColor();

  const getSVGCoordinates = (clientX: number, clientY: number) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const point = svgRef.current.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const svgPoint = point.matrixTransform(svgRef.current.getScreenCTM()?.inverse());
    return { x: svgPoint.x, y: svgPoint.y };
  };

  const handleElectronMouseDown = (shellIndex: number, electronIndex: number, e: React.MouseEvent) => {
    e.preventDefault();
    const coords = getSVGCoordinates(e.clientX, e.clientY);
    setDraggingElectron({
      shellIndex,
      electronIndex,
      x: coords.x,
      y: coords.y,
    });
  };

  const handleElectronTouchStart = (shellIndex: number, electronIndex: number, e: React.TouchEvent) => {
    e.preventDefault();
    const touch = e.touches[0];
    const coords = getSVGCoordinates(touch.clientX, touch.clientY);
    setDraggingElectron({
      shellIndex,
      electronIndex,
      x: coords.x,
      y: coords.y,
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!draggingElectron) return;
    const coords = getSVGCoordinates(e.clientX, e.clientY);
    setDraggingElectron({
      ...draggingElectron,
      x: coords.x,
      y: coords.y,
    });
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!draggingElectron) return;
    e.preventDefault();
    const touch = e.touches[0];
    const coords = getSVGCoordinates(touch.clientX, touch.clientY);
    setDraggingElectron({
      ...draggingElectron,
      x: coords.x,
      y: coords.y,
    });
  };

  const handleMouseUp = () => {
    if (!draggingElectron) return;

    const distance = Math.sqrt(
      Math.pow(draggingElectron.x - 200, 2) + Math.pow(draggingElectron.y - 200, 2)
    );

    if (distance > 180) {
      const newConfig = [...currentConfig];
      const shellIndex = draggingElectron.shellIndex;

      if (newConfig[shellIndex] > 0) {
        newConfig[shellIndex]--;
        if (newConfig[shellIndex] === 0 && newConfig.length > 1) {
          newConfig.pop();
        }
        setCurrentConfig(newConfig);
        setRemovedElectrons(prev => prev + 1);
      }
    }

    setDraggingElectron(null);
  };

  const handleTouchEnd = () => {
    handleMouseUp();
  };

  const handleReset = () => {
    setCurrentConfig(element.electronConfig);
    setRemovedElectrons(0);
    setAddedElectrons(0);
    setDraggingElectron(null);
  };

  const handleAddElectron = () => {
    const newConfig = [...currentConfig];
    const lastShellIndex = newConfig.length - 1;
    const maxElectronsInShell = lastShellIndex === 0 ? 2 : 8;

    if (newConfig[lastShellIndex] < maxElectronsInShell) {
      newConfig[lastShellIndex]++;
      setCurrentConfig(newConfig);
      setAddedElectrons(prev => prev + 1);
    }
  };

  const renderElectrons = (shellIndex: number, electronCount: number) => {
    const electrons = [];
    const radius = 60 + shellIndex * 50;
    const isOutermostShell = shellIndex === currentConfig.length - 1;

    for (let i = 0; i < electronCount; i++) {
      if (draggingElectron && draggingElectron.shellIndex === shellIndex && draggingElectron.electronIndex === i) {
        continue;
      }

      const angle = (i / electronCount) * 2 * Math.PI;
      const x = 200 + radius * Math.cos(angle);
      const y = 200 + radius * Math.sin(angle);

      const eventHandlers = isOutermostShell ? {
        onMouseDown: (e: React.MouseEvent) => handleElectronMouseDown(shellIndex, i, e),
        onTouchStart: (e: React.TouchEvent) => handleElectronTouchStart(shellIndex, i, e),
      } : {};

      electrons.push(
        <g
          key={`${shellIndex}-${i}`}
          {...eventHandlers}
          className={isOutermostShell ? "cursor-grab active:cursor-grabbing" : "cursor-not-allowed"}
        >
          <circle
            cx={x}
            cy={y}
            r="12"
            fill={colors.primary}
            opacity={isOutermostShell ? "0.2" : "0.05"}
            className="pointer-events-none"
          />
          <circle
            cx={x}
            cy={y}
            r="7"
            fill={isOutermostShell ? colors.secondary : '#a1a1aa'} // Muted color for inner electrons
            className="transition-all hover:r-[9px]"
            style={{ filter: 'drop-shadow(0 0 3px rgba(0,0,0,0.3))' }}
          />
        </g>
      );
    }

    return electrons;
  };

  const totalElectrons = currentConfig.reduce((sum, count) => sum + count, 0);
  const charge = element.protons - totalElectrons;
  const chargeSign = charge > 0 ? '+' : charge < 0 ? '-' : '';
  const chargeDisplay = charge !== 0 ? `${Math.abs(charge)}${chargeSign}` : '';

  const getNucleusColor = () => {
    if (element.protons <= 10) return { fill: '#dc2626', glow: '#fca5a5' };
    if (element.protons <= 18) return { fill: '#ea580c', glow: '#fdba74' };
    return { fill: '#d97706', glow: '#fcd34d' };
  };

  const nucleusColor = getNucleusColor();

  const getIonStatus = () => {
    if (charge === 0) return { text: '중성 원자', color: 'text-gray-600' };
    if (charge > 0) return { text: `양이온 (${charge}+)`, color: 'text-blue-600' };
    return { text: `음이온 (${Math.abs(charge)}-)`, color: 'text-purple-600' };
  };

  const ionStatus = getIonStatus();

  return (
    <div className="space-y-8">
      <div className="inline-flex items-center gap-3 px-5 py-3 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl border border-blue-200">
        <Hand className="h-5 w-5 text-blue-600 flex-shrink-0" />
        <div>
          <div className="font-semibold text-blue-900 text-sm">드래그로 전자 제거</div>
          <div className="text-xs text-blue-700">원 밖으로 끌어내면 이온화됩니다</div>
        </div>
      </div>

      <div className="flex justify-center">
        <svg
          ref={svgRef}
          width="420"
          height="420"
          viewBox="0 0 400 400"
          className="select-none drop-shadow-lg"
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <defs>
            <radialGradient id="nucleusGradient">
              <stop offset="0%" stopColor={nucleusColor.fill} stopOpacity="1" />
              <stop offset="70%" stopColor={nucleusColor.fill} stopOpacity="0.8" />
              <stop offset="100%" stopColor={nucleusColor.glow} stopOpacity="0.4" />
            </radialGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>

          <circle
            cx="200"
            cy="200"
            r="180"
            fill="none"
            stroke="#e5e7eb"
            strokeWidth="2"
            strokeDasharray="10 5"
            opacity="0.5"
          />
          <text
            x="200"
            y="50"
            textAnchor="middle"
            className="text-xs fill-gray-500"
          >
            이 선 밖으로 드래그하세요
          </text>

          <circle cx="200" cy="200" r="40" fill={nucleusColor.glow} opacity="0.3" />
          <circle cx="200" cy="200" r="30" fill="url(#nucleusGradient)" filter="url(#glow)" />

          <text x="200" y="195" textAnchor="middle" dy=".3em" className="text-xl font-bold fill-white pointer-events-none">
            {element.protons}p
          </text>
          <text x="200" y="215" textAnchor="middle" dy=".3em" className="text-base font-medium fill-white opacity-90 pointer-events-none">
            {element.neutrons}n
          </text>

          {currentConfig.map((electronCount, shellIndex) => {
            const radius = 60 + shellIndex * 50;
            const shellLabel = ['K', 'L', 'M', 'N', 'O'][shellIndex];
            return (
              <g key={shellIndex}>
                <circle
                  cx="200"
                  cy="200"
                  r={radius}
                  fill="none"
                  stroke={colors.primary}
                  strokeWidth="1.5"
                  strokeDasharray="5 5"
                  opacity="0.3"
                />
                {renderElectrons(shellIndex, electronCount)}
                <text
                  x={200 + radius * 0.707}
                  y={200 - radius * 0.707}
                  textAnchor="middle"
                  className="text-xs font-semibold fill-gray-600 pointer-events-none"
                >
                  {shellLabel}
                </text>
                <text
                  x={200 + radius * 0.707}
                  y={200 - radius * 0.707 + 12}
                  textAnchor="middle"
                  className="text-xs font-medium pointer-events-none"
                  fill={colors.primary}
                >
                  {electronCount}e⁻
                </text>
              </g>
            );
          })}

          {draggingElectron && (
            <g className="pointer-events-none">
              <circle
                cx={draggingElectron.x}
                cy={draggingElectron.y}
                r="15"
                fill={colors.primary}
                opacity="0.3"
              />
              <circle
                cx={draggingElectron.x}
                cy={draggingElectron.y}
                r="9"
                fill={colors.secondary}
                style={{ filter: 'drop-shadow(0 0 8px rgba(0,0,0,0.4))' }}
              />
            </g>
          )}
        </svg>
      </div>

      <div className="space-y-6">
        <div className="bg-gradient-to-r from-blue-50 via-cyan-50 to-blue-50 rounded-xl p-6 border border-blue-200">
          <div className="text-center space-y-3">
            <div className="text-5xl font-black">
              <span className="bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
                {element.symbol}
              </span>
              {chargeDisplay && (
                <sup className="text-2xl ml-2" style={{ color: colors.primary }}>
                  {chargeDisplay}
                </sup>
              )}
            </div>
            <div className="text-sm text-gray-600 font-medium">
              전자 배치: <span className="font-bold text-gray-900">{currentConfig.join(', ')}</span>
              <span className="text-gray-500"> (총 {totalElectrons}개)</span>
            </div>
            <div className={`text-lg font-bold ${ionStatus.color}`}>
              {ionStatus.text}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border-2 border-blue-300 shadow-sm">
            <div className="text-xs font-semibold text-blue-700 mb-2 uppercase tracking-wide">제거된 전자</div>
            <div className="text-3xl font-black text-blue-600">{removedElectrons}</div>
            <div className="text-xs text-blue-600 mt-1">개</div>
          </div>
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-xl border-2 border-purple-300 shadow-sm">
            <div className="text-xs font-semibold text-purple-700 mb-2 uppercase tracking-wide">추가된 전자</div>
            <div className="text-3xl font-black text-purple-600">{addedElectrons}</div>
            <div className="text-xs text-purple-600 mt-1">개</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={handleReset}
            className="flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-slate-600 to-slate-700 text-white rounded-xl font-semibold hover:from-slate-700 hover:to-slate-800 transition-all shadow-md hover:shadow-lg hover:scale-105 active:scale-95"
          >
            <RotateCcw className="h-5 w-5" />
            초기화
          </button>
          <button
            onClick={handleAddElectron}
            className="flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-semibold hover:from-green-600 hover:to-emerald-700 transition-all shadow-md hover:shadow-lg hover:scale-105 active:scale-95"
          >
            <Sparkles className="h-5 w-5" />
            전자 추가
          </button>
        </div>

        {element.ionType !== 'noble' && element.ionType !== 'neutral' && (
          <div className="p-4 bg-gradient-to-r from-amber-50 to-yellow-50 rounded-xl border-l-4 border-amber-400">
            <div className="text-sm text-amber-900 leading-relaxed">
              <strong className="text-amber-900">💡 자연적 이온화:</strong> {element.name}는 자연적으로{' '}
              {element.ionType === 'cation' ? (
                <>
                  <strong>{Math.abs(element.commonIonCharge)}개의 전자를 잃어서</strong> {element.symbol}
                  <sup>{Math.abs(element.commonIonCharge)}+</sup> 이온이 됩니다.
                </>
              ) : (
                <>
                  <strong>{Math.abs(element.commonIonCharge)}개의 전자를 얻어서</strong> {element.symbol}
                  <sup>{Math.abs(element.commonIonCharge)}-</sup> 이온이 됩니다.
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
