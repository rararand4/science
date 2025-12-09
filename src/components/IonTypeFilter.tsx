import React from 'react';
import { Element } from '../types/Element';
import { getElementsByIonType } from '../utils/elementUtils';
import { Plus, Minus, Circle, Sparkles } from 'lucide-react';
import { PeriodicTableMini } from './PeriodicTableMini';

interface IonTypeFilterProps {
  selectedType: Element['ionType'] | 'all';
  onTypeSelect: (type: Element['ionType'] | 'all') => void;
  counts: {
    cation: number;
    anion: number;
    noble: number;
    neutral: number;
  };
  onElementSelect: (atomicNumber: number, symbol: string) => void;
}

export function IonTypeFilter({ selectedType, onTypeSelect, counts, onElementSelect }: IonTypeFilterProps) {
  const ionTypes: Array<{ type: Element['ionType'] | 'all'; label: string; icon: React.ReactNode; colorClass: string; hoverClass: string; textClass: string }> = [
    {
      type: 'all',
      label: '전체',
      icon: <Sparkles className="h-4 w-4" />,
      colorClass: 'border-slate-500 bg-slate-50',
      hoverClass: 'hover:bg-slate-100',
      textClass: 'text-slate-600'
    },
    {
      type: 'cation',
      label: '양이온',
      icon: <Plus className="h-4 w-4" />,
      colorClass: 'border-blue-500 bg-blue-50',
      hoverClass: 'hover:bg-blue-100',
      textClass: 'text-blue-600'
    },
    {
      type: 'anion',
      label: '음이온',
      icon: <Minus className="h-4 w-4" />,
      colorClass: 'border-red-500 bg-red-50',
      hoverClass: 'hover:bg-red-100',
      textClass: 'text-red-600'
    },
    {
      type: 'noble',
      label: '비활성 기체',
      icon: <Circle className="h-4 w-4" />,
      colorClass: 'border-green-500 bg-green-50',
      hoverClass: 'hover:bg-green-100',
      textClass: 'text-green-600'
    },
    {
      type: 'neutral',
      label: '중성',
      icon: <Circle className="h-4 w-4" />,
      colorClass: 'border-amber-500 bg-amber-50',
      hoverClass: 'hover:bg-amber-100',
      textClass: 'text-amber-600'
    },
  ];

  const getElements = (type: Element['ionType'] | 'all') => {
    if (type === 'all') return [];
    return getElementsByIonType(type);
  };

  const displayElements = selectedType !== 'all' ? getElements(selectedType) : [];

  const getElementColor = (ionType: Element['ionType']) => {
    switch (ionType) {
      case 'cation': return 'bg-blue-50 hover:bg-blue-100 border-blue-300 text-blue-700';
      case 'anion': return 'bg-red-50 hover:bg-red-100 border-red-300 text-red-700';
      case 'noble': return 'bg-green-50 hover:bg-green-100 border-green-300 text-green-700';
      default: return 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-700';
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md border">
      <h2 className="text-xl font-bold text-gray-800 mb-4">이온 타입별 검색</h2>

      <div className="grid grid-cols-2 gap-2 mb-4">
        {ionTypes.map(({ type, label, icon, colorClass, hoverClass, textClass }) => {
          const count = type === 'all' ? Object.values(counts).reduce((a, b) => a + b, 0) : counts[type as Element['ionType']];
          const isSelected = selectedType === type;

          return (
            <button
              key={type}
              onClick={() => onTypeSelect(type)}
              className={`flex items-center justify-between px-3 py-2 rounded-lg border-2 transition-all ${
                isSelected
                  ? `${colorClass} shadow-sm`
                  : `border-gray-200 ${hoverClass}`
              }`}
            >
              <div className="flex items-center space-x-2">
                <div className={`${isSelected ? textClass : 'text-gray-600'}`}>
                  {icon}
                </div>
                <span className={`text-sm font-medium ${isSelected ? textClass : 'text-gray-700'}`}>
                  {label}
                </span>
              </div>
              <span className={`text-xs font-semibold ${isSelected ? textClass : 'text-gray-500'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="border-t pt-4 mt-4">
        <PeriodicTableMini
          onElementSelect={onElementSelect}
          highlightedType={selectedType}
        />
      </div>

      {displayElements.length > 0 && (
        <div className="border-t pt-4 mt-4">
          <h3 className="text-sm font-medium text-gray-700 mb-2">
            {selectedType !== 'all' ? `${ionTypes.find(t => t.type === selectedType)?.label} 원소 목록` : '원소 목록'} ({displayElements.length}개)
          </h3>
          <div className="grid grid-cols-5 gap-2 max-h-32 overflow-y-auto">
            {displayElements.map((element) => (
              <button
                key={element.atomicNumber}
                onClick={() => onElementSelect(0, element.symbol)}
                className={`flex flex-col items-center justify-center p-2 rounded border transition-all shadow-sm ${getElementColor(element.ionType)}`}
                title={element.name}
              >
                <span className="font-bold text-sm">{element.symbol}</span>
                <span className="text-xs opacity-80">{element.atomicNumber}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
