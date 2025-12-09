import React, { useEffect, useState } from 'react';
import { Element } from '../types/Element';

interface AtomVisualizationProps {
  element: Element;
  isAnimating: boolean;
  onAnimationComplete: () => void;
}

interface AnimatingElectron {
  shellIndex: number;
  electronIndex: number;
  isLeaving?: boolean;
  isEntering?: boolean;
}

export function AtomVisualization({ element, isAnimating, onAnimationComplete }: AtomVisualizationProps) {
  const [currentConfig, setCurrentConfig] = useState<number[]>(element.electronConfig);
  const [isIonized, setIsIonized] = useState(false);
  const [animatingElectrons, setAnimatingElectrons] = useState<AnimatingElectron[]>([]);
  const [animationStep, setAnimationStep] = useState(0);

  useEffect(() => {
    setCurrentConfig(element.electronConfig);
    setIsIonized(false);
    setAnimatingElectrons([]);
    setAnimationStep(0);
  }, [element]);

  useEffect(() => {
    if (isAnimating && !isIonized && element.ionType !== 'noble' && element.ionType !== 'neutral') {
      const totalChanges = Math.abs(element.commonIonCharge);

      if (animationStep < totalChanges) {
        const timer = setTimeout(() => {
          if (element.ionType === 'cation') {
            const newConfig = [...currentConfig];
            const lastShellIndex = newConfig.length - 1;
            const electronIndex = newConfig[lastShellIndex] - 1;

            setAnimatingElectrons([{
              shellIndex: lastShellIndex,
              electronIndex,
              isLeaving: true
            }]);

            setTimeout(() => {
              if (newConfig[lastShellIndex] > 0) {
                newConfig[lastShellIndex]--;
              }
              if (newConfig[lastShellIndex] === 0 && newConfig.length > 1) {
                newConfig.pop();
              }
              setCurrentConfig(newConfig);
              setAnimatingElectrons([]);
              setAnimationStep(prev => prev + 1);
            }, 800);

          } else if (element.ionType === 'anion') {
            const newConfig = [...currentConfig];
            const lastShellIndex = newConfig.length - 1;
            const electronIndex = newConfig[lastShellIndex];

            setAnimatingElectrons([{
              shellIndex: lastShellIndex,
              electronIndex,
              isEntering: true
            }]);

            setTimeout(() => {
              newConfig[lastShellIndex]++;
              setCurrentConfig(newConfig);
              setAnimatingElectrons([]);
              setAnimationStep(prev => prev + 1);
            }, 800);
          }
        }, 600);

        return () => clearTimeout(timer);
      } else if (animationStep === totalChanges && !isIonized) {
        setIsIonized(true);
        onAnimationComplete();
      }
    }
  }, [isAnimating, isIonized, element, animationStep, currentConfig, onAnimationComplete]);

  const getIonColor = () => {
    switch (element.ionType) {
      case 'cation':
        return { primary: '#3b82f6', secondary: '#60a5fa', glow: '#93c5fd' };
      case 'anion':
        return { primary: '#ef4444', secondary: '#f87171', glow: '#fca5a5' };
      case 'noble':
        return { primary: '#10b981', secondary: '#34d399', glow: '#6ee7b7' };
      default:
        return { primary: '#f59e0b', secondary: '#fbbf24', glow: '#fcd34d' };
    }
  };

  const colors = getIonColor();

  const renderElectrons = (shellIndex: number, electronCount: number) => {
    const electrons = [];
    const radius = 60 + shellIndex * 50;
    const animationDuration = 3 + shellIndex * 1;

    for (let i = 0; i < electronCount; i++) {
      const angle = (i / electronCount) * 2 * Math.PI;
      const x = 200 + radius * Math.cos(angle);
      const y = 200 + radius * Math.sin(angle);

      const isAnimating = animatingElectrons.some(
        ae => ae.shellIndex === shellIndex && ae.electronIndex === i
      );

      electrons.push(
        <g key={`${shellIndex}-${i}`}>
          <circle
            cx={x}
            cy={y}
            r="8"
            fill={colors.primary}
            opacity="0.3"
          >
            <animateTransform
              attributeName="transform"
              type="rotate"
              from={`0 200 200`}
              to={`360 200 200`}
              dur={`${animationDuration}s`}
              repeatCount="indefinite"
            />
          </circle>
          <circle
            cx={x}
            cy={y}
            r="5"
            fill={colors.secondary}
            className={isAnimating ? '' : ''}
          >
            <animateTransform
              attributeName="transform"
              type="rotate"
              from={`0 200 200`}
              to={`360 200 200`}
              dur={`${animationDuration}s`}
              repeatCount="indefinite"
            />
          </circle>
        </g>
      );
    }

    return electrons;
  };

  const renderAnimatingElectrons = () => {
    return animatingElectrons.map((ae, idx) => {
      const radius = 60 + ae.shellIndex * 50;
      const totalElectrons = currentConfig[ae.shellIndex] + (ae.isEntering ? 0 : 1);
      const angle = (ae.electronIndex / totalElectrons) * 2 * Math.PI;
      const x = 200 + radius * Math.cos(angle);
      const y = 200 + radius * Math.sin(angle);
      const animationDuration = 3 + ae.shellIndex * 1;

      if (ae.isLeaving) {
        return (
          <g key={`leaving-${idx}`}>
            <circle
              cx={x}
              cy={y}
              r="8"
              fill={colors.primary}
              opacity="0.3"
            >
              <animateTransform
                attributeName="transform"
                type="rotate"
                from={`0 200 200`}
                to={`360 200 200`}
                dur={`${animationDuration}s`}
                repeatCount="indefinite"
              />
              <animate
                attributeName="opacity"
                from="0.3"
                to="0"
                dur="0.8s"
                fill="freeze"
              />
              <animate
                attributeName="r"
                from="8"
                to="15"
                dur="0.8s"
                fill="freeze"
              />
            </circle>
            <circle
              cx={x}
              cy={y}
              r="5"
              fill={colors.secondary}
            >
              <animateTransform
                attributeName="transform"
                type="rotate"
                from={`0 200 200`}
                to={`360 200 200`}
                dur={`${animationDuration}s`}
                repeatCount="indefinite"
              />
              <animate
                attributeName="opacity"
                from="1"
                to="0"
                dur="0.8s"
                fill="freeze"
              />
              <animate
                attributeName="r"
                from="5"
                to="12"
                dur="0.8s"
                fill="freeze"
              />
            </circle>
          </g>
        );
      } else if (ae.isEntering) {
        const startX = 200 + (radius + 100) * Math.cos(angle);
        const startY = 200 + (radius + 100) * Math.sin(angle);

        return (
          <g key={`entering-${idx}`}>
            <circle
              cx={startX}
              cy={startY}
              r="15"
              fill={colors.primary}
              opacity="0"
            >
              <animate
                attributeName="cx"
                from={startX}
                to={x}
                dur="0.8s"
                fill="freeze"
              />
              <animate
                attributeName="cy"
                from={startY}
                to={y}
                dur="0.8s"
                fill="freeze"
              />
              <animate
                attributeName="opacity"
                from="0"
                to="0.3"
                dur="0.8s"
                fill="freeze"
              />
              <animate
                attributeName="r"
                from="15"
                to="8"
                dur="0.8s"
                fill="freeze"
              />
              <animateTransform
                attributeName="transform"
                type="rotate"
                from={`0 200 200`}
                to={`360 200 200`}
                dur={`${animationDuration}s`}
                repeatCount="indefinite"
              />
            </circle>
            <circle
              cx={startX}
              cy={startY}
              r="12"
              fill={colors.secondary}
              opacity="0"
            >
              <animate
                attributeName="cx"
                from={startX}
                to={x}
                dur="0.8s"
                fill="freeze"
              />
              <animate
                attributeName="cy"
                from={startY}
                to={y}
                dur="0.8s"
                fill="freeze"
              />
              <animate
                attributeName="opacity"
                from="0"
                to="1"
                dur="0.8s"
                fill="freeze"
              />
              <animate
                attributeName="r"
                from="12"
                to="5"
                dur="0.8s"
                fill="freeze"
              />
              <animateTransform
                attributeName="transform"
                type="rotate"
                from={`0 200 200`}
                to={`360 200 200`}
                dur={`${animationDuration}s`}
                repeatCount="indefinite"
              />
            </circle>
          </g>
        );
      }
      return null;
    });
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

  return (
    <div className="p-8">
      <div className="flex flex-col items-center">
        <svg width="400" height="400" viewBox="0 0 400 400" className="mb-4">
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

          <circle cx="200" cy="200" r="40" fill={nucleusColor.glow} opacity="0.3" />
          <circle cx="200" cy="200" r="30" fill="url(#nucleusGradient)" filter="url(#glow)" />

          <text x="200" y="195" textAnchor="middle" dy=".3em" className="text-xl font-bold fill-white">
            {element.protons}p
          </text>
          <text x="200" y="215" textAnchor="middle" dy=".3em" className="text-base font-medium fill-white opacity-90">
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
                  className="text-xs font-semibold fill-gray-600"
                >
                  {shellLabel}
                </text>
                <text
                  x={200 + radius * 0.707}
                  y={200 - radius * 0.707 + 12}
                  textAnchor="middle"
                  className="text-xs font-medium"
                  fill={colors.primary}
                >
                  {electronCount}e⁻
                </text>
              </g>
            );
          })}

          {renderAnimatingElectrons()}
        </svg>

        <div className="text-center space-y-2">
          <div className="text-3xl font-bold">
            {element.symbol}
            {chargeDisplay && <sup className="text-xl" style={{ color: colors.primary }}>{chargeDisplay}</sup>}
          </div>
          <div className="text-sm text-gray-600">
            전자 배치: {currentConfig.join(', ')} (총 {totalElectrons}개)
          </div>
          {isAnimating && !isIonized && (
            <div className="text-sm font-medium text-amber-600">
              {element.ionType === 'cation' ? '전자 방출 중...' : '전자 흡수 중...'}
            </div>
          )}
          {isIonized && (
            <div className="text-sm font-medium" style={{ color: colors.primary }}>
              {element.ionType === 'cation' ? '양이온' : '음이온'} 형성 완료
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
