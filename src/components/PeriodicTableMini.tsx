import React from 'react';
import { Element } from '../types/Element';
import { getAllElements } from '../utils/elementUtils';

interface PeriodicTableMiniProps {
  onElementSelect: (atomicNumber: number, symbol: string) => void;
  highlightedType?: Element['ionType'] | 'all';
}

export function PeriodicTableMini({ onElementSelect, highlightedType = 'all' }: PeriodicTableMiniProps) {
  const elements = getAllElements();

  const getElementColor = (element: Element) => {
    if (highlightedType !== 'all' && element.ionType !== highlightedType) {
      return 'bg-gray-100 text-gray-400 border-gray-200';
    }

    switch (element.ionType) {
      case 'cation':
        return 'bg-blue-50 text-blue-700 border-blue-300 hover:bg-blue-100';
      case 'anion':
        return 'bg-purple-50 text-purple-700 border-purple-300 hover:bg-purple-100';
      case 'noble':
        return 'bg-green-50 text-green-700 border-green-300 hover:bg-green-100';
      case 'neutral':
        return 'bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100';
    }
  };

  // Filter for elements up to 20 for the mini table
  const miniElements = elements.filter(e => e.atomicNumber <= 20);

  return (
    <div className="bg-white p-4 rounded-lg border border-gray-200">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">원소 주기율표 (1-20번)</h3>
      <div className="grid grid-cols-18 gap-1">
        {miniElements.map(element => {
          const isHighlighted = highlightedType === 'all' || element.ionType === highlightedType;
          return (
            <button
              key={element.atomicNumber}
              onClick={() => onElementSelect(0, element.symbol)}
              className={`min-w-0 h-9 text-xs font-bold border rounded transition-all ${getElementColor(element)} ${
                isHighlighted ? 'shadow-sm' : 'opacity-40'
              }`}
              style={{
                gridColumnStart: element.group,
                gridRowStart: element.period,
              }}
              title={`${element.name} (${element.symbol})`}
            >
              {element.symbol}
            </button>
          );
        })}
      </div>

      <div className="mt-3 pt-3 border-t border-gray-200">
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-blue-200 border border-blue-300 rounded"></div>
            <span className="text-gray-600">양이온</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-purple-200 border border-purple-300 rounded"></div>
            <span className="text-gray-600">음이온</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-green-200 border border-green-300 rounded"></div>
            <span className="text-gray-600">비활성 기체</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-amber-200 border border-amber-300 rounded"></div>
            <span className="text-gray-600">중성</span>
          </div>
        </div>
      </div>
    </div>
  );
}
