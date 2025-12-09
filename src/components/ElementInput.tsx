import React, { useState } from 'react';
import { Search } from 'lucide-react';

interface ElementInputProps {
  onElementSelect: (atomicNumber: number, symbol: string) => void;
}

export function ElementInput({ onElementSelect }: ElementInputProps) {
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();

    if (!trimmed) return;

    const atomicNumber = parseInt(trimmed);
    if (!isNaN(atomicNumber)) {
      onElementSelect(atomicNumber, '');
    } else {
      onElementSelect(0, trimmed);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="element-input" className="block text-sm font-medium text-gray-700 mb-2">
          원소기호 또는 원자번호 입력
        </label>
        <div className="relative">
          <input
            id="element-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="예: Na, 11, Cl, 17"
            className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all pr-12"
          />
          <button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-cyan-600 hover:bg-cyan-50 rounded-lg transition-colors"
          >
            <Search className="h-5 w-5" />
          </button>
        </div>
      </div>
    </form>
  );
}
