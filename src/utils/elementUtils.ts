import { Element } from '../types/Element';

const elementData: Record<number, Omit<Element, 'electronConfig'> & { electronConfigStr: string }> = {
  1: { atomicNumber: 1, symbol: 'H', name: '수소', protons: 1, neutrons: 0, group: 1, period: 1, commonIonCharge: 1, ionType: 'cation', electronConfigStr: '1' },
  2: { atomicNumber: 2, symbol: 'He', name: '헬륨', protons: 2, neutrons: 2, group: 18, period: 1, commonIonCharge: 0, ionType: 'noble', electronConfigStr: '2' },
  3: { atomicNumber: 3, symbol: 'Li', name: '리튬', protons: 3, neutrons: 4, group: 1, period: 2, commonIonCharge: 1, ionType: 'cation', electronConfigStr: '2,1' },
  4: { atomicNumber: 4, symbol: 'Be', name: '베릴륨', protons: 4, neutrons: 5, group: 2, period: 2, commonIonCharge: 2, ionType: 'cation', electronConfigStr: '2,2' },
  5: { atomicNumber: 5, symbol: 'B', name: '붕소', protons: 5, neutrons: 6, group: 13, period: 2, commonIonCharge: 3, ionType: 'cation', electronConfigStr: '2,3' },
  6: { atomicNumber: 6, symbol: 'C', name: '탄소', protons: 6, neutrons: 6, group: 14, period: 2, commonIonCharge: 0, ionType: 'neutral', electronConfigStr: '2,4' },
  7: { atomicNumber: 7, symbol: 'N', name: '질소', protons: 7, neutrons: 7, group: 15, period: 2, commonIonCharge: -3, ionType: 'anion', electronConfigStr: '2,5' },
  8: { atomicNumber: 8, symbol: 'O', name: '산소', protons: 8, neutrons: 8, group: 16, period: 2, commonIonCharge: -2, ionType: 'anion', electronConfigStr: '2,6' },
  9: { atomicNumber: 9, symbol: 'F', name: '플루오린', protons: 9, neutrons: 10, group: 17, period: 2, commonIonCharge: -1, ionType: 'anion', electronConfigStr: '2,7' },
  10: { atomicNumber: 10, symbol: 'Ne', name: '네온', protons: 10, neutrons: 10, group: 18, period: 2, commonIonCharge: 0, ionType: 'noble', electronConfigStr: '2,8' },
  11: { atomicNumber: 11, symbol: 'Na', name: '나트륨', protons: 11, neutrons: 12, group: 1, period: 3, commonIonCharge: 1, ionType: 'cation', electronConfigStr: '2,8,1' },
  12: { atomicNumber: 12, symbol: 'Mg', name: '마그네슘', protons: 12, neutrons: 12, group: 2, period: 3, commonIonCharge: 2, ionType: 'cation', electronConfigStr: '2,8,2' },
  13: { atomicNumber: 13, symbol: 'Al', name: '알루미늄', protons: 13, neutrons: 14, group: 13, period: 3, commonIonCharge: 3, ionType: 'cation', electronConfigStr: '2,8,3' },
  14: { atomicNumber: 14, symbol: 'Si', name: '규소', protons: 14, neutrons: 14, group: 14, period: 3, commonIonCharge: 0, ionType: 'neutral', electronConfigStr: '2,8,4' },
  15: { atomicNumber: 15, symbol: 'P', name: '인', protons: 15, neutrons: 16, group: 15, period: 3, commonIonCharge: -3, ionType: 'anion', electronConfigStr: '2,8,5' },
  16: { atomicNumber: 16, symbol: 'S', name: '황', protons: 16, neutrons: 16, group: 16, period: 3, commonIonCharge: -2, ionType: 'anion', electronConfigStr: '2,8,6' },
  17: { atomicNumber: 17, symbol: 'Cl', name: '염소', protons: 17, neutrons: 18, group: 17, period: 3, commonIonCharge: -1, ionType: 'anion', electronConfigStr: '2,8,7' },
  18: { atomicNumber: 18, symbol: 'Ar', name: '아르곤', protons: 18, neutrons: 22, group: 18, period: 3, commonIonCharge: 0, ionType: 'noble', electronConfigStr: '2,8,8' },
  19: { atomicNumber: 19, symbol: 'K', name: '칼륨', protons: 19, neutrons: 20, group: 1, period: 4, commonIonCharge: 1, ionType: 'cation', electronConfigStr: '2,8,8,1' },
  20: { atomicNumber: 20, symbol: 'Ca', name: '칼슘', protons: 20, neutrons: 20, group: 2, period: 4, commonIonCharge: 2, ionType: 'cation', electronConfigStr: '2,8,8,2' },
};

export function createElement(atomicNumber: number): Element | null {
  const data = elementData[atomicNumber];
  if (!data) return null;

  return {
    ...data,
    electronConfig: data.electronConfigStr.split(',').map(Number),
  };
}

export function findElementBySymbol(symbol: string): Element | null {
  const entry = Object.values(elementData).find(
    el => el.symbol.toLowerCase() === symbol.toLowerCase()
  );

  if (!entry) return null;

  return {
    ...entry,
    electronConfig: entry.electronConfigStr.split(',').map(Number),
  };
}

export function getElementsByIonType(ionType: Element['ionType']): Element[] {
  return Object.values(elementData)
    .filter(el => el.ionType === ionType)
    .map(el => ({
      ...el,
      electronConfig: el.electronConfigStr.split(',').map(Number),
    }));
}

export function getAllElements(): Element[] {
  return Object.values(elementData).map(el => ({
    ...el,
    electronConfig: el.electronConfigStr.split(',').map(Number),
  }));
}
