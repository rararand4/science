import React from 'react';
import { Element } from '../types/Element';

interface LewisDotStructureProps {
  element: Element;
}

export function LewisDotStructure({ element }: LewisDotStructureProps) {
  if (element.ionType === 'noble') {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-4 bg-green-50 rounded-lg border border-green-200">
        <div className="text-lg font-bold text-green-800">{element.symbol}</div>
        <p className="text-xs text-green-700 mt-2">
          비활성 기체는 최외각 전자가 모두 채워져 있어 안정적이며, 루이스 구조를 잘 형성하지 않습니다.
        </p>
        <div className="text-xs text-gray-600 mt-1">
          원자가 전자: {element.electronConfig[element.electronConfig.length - 1] || 0}개
        </div>
      </div>
    );
  }

  const valenceElectrons = element.electronConfig[element.electronConfig.length - 1] || 0;

  const getElectronPositions = (count: number) => {
    const positions: Array<{ x: number; y: number }> = [];

    if (count >= 1) positions.push({ x: 50, y: 20 });
    if (count >= 2) positions.push({ x: 80, y: 50 });
    if (count >= 3) positions.push({ x: 50, y: 80 });
    if (count >= 4) positions.push({ x: 20, y: 50 });

    if (count >= 5) positions.push({ x: 55, y: 20 });
    if (count >= 6) positions.push({ x: 80, y: 55 });
    if (count >= 7) positions.push({ x: 55, y: 80 });
    if (count >= 8) positions.push({ x: 20, y: 55 });

    return positions;
  };

  const electronPositions = getElectronPositions(Math.min(valenceElectrons, 8));

  const getIonColor = () => {
    switch (element.ionType) {
      case 'cation':
        return '#3b82f6';
      case 'anion':
        return '#ef4444';
      case 'noble':
        return '#10b981';
      default:
        return '#f59e0b';
    }
  };

  const color = getIonColor();

  return (
    <div className="flex flex-col items-center">
      <svg width="100" height="100" viewBox="0 0 100 100">
        <text
          x="50"
          y="50"
          textAnchor="middle"
          dominantBaseline="middle"
          className="text-2xl font-bold"
          fill={color}
        >
          {element.symbol}
        </text>

        {electronPositions.map((pos, index) => (
          <circle
            key={index}
            cx={pos.x}
            cy={pos.y}
            r="2.5"
            fill={color}
          />
        ))}
      </svg>
      <div className="text-xs text-gray-600 mt-1">
        원자가 전자: {valenceElectrons}개
      </div>
    </div>
  );
}
