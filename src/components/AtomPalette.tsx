import React from 'react';
import { findElementBySymbol } from '../utils/elementUtils';

interface AtomPaletteProps {
  onAddAtom: (symbol: string) => void;
}

const commonCovalentElements = ['H', 'B', 'C', 'N', 'O', 'F', 'Si', 'P', 'S', 'Cl'];

export function AtomPalette({ onAddAtom }: AtomPaletteProps) {
  return (
    <div>
      <p className="text-sm text-gray-600 mb-3">
        아래 원소를 클릭하여 작업 공간에 추가하세요.
      </p>
      <div className="grid grid-cols-4 gap-2">
        {commonCovalentElements.map(symbol => {
          const element = findElementBySymbol(symbol);
          if (!element) return null;

          return (
            <button
              key={symbol}
              onClick={() => onAddAtom(symbol)}
              className="p-2 h-12 border rounded-lg flex flex-col items-center justify-center transition-all hover:shadow-md hover:border-blue-500 hover:scale-105"
              title={element.name}
            >
              <span className="text-lg font-bold">{symbol}</span>
              <span className="text-xs text-gray-500">{element.atomicNumber}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
