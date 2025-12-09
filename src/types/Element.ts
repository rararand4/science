export interface Element {
  atomicNumber: number;
  symbol: string;
  name: string;
  protons: number;
  neutrons: number;
  group: number;
  period: number;
  commonIonCharge: number;
  ionType: 'cation' | 'anion' | 'noble' | 'neutral';
  electronConfig: number[];
}

export interface SimulationLog {
  id: number;
  atomicNumber: number;
  symbol: string;
  simulationType: string;
  timestamp: string;
}
