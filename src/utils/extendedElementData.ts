// 확장된 원소 데이터 (주기율표 전체 + 결합 정보)
export interface ExtendedElement {
  atomicNumber: number;
  symbol: string;
  name: string;
  atomicMass: number;
  group: number;
  period: number;
  block: "s" | "p" | "d" | "f";
  category:
    | "alkali-metal"
    | "alkaline-earth-metal"
    | "transition-metal"
    | "post-transition-metal"
    | "metalloid"
    | "nonmetal"
    | "halogen"
    | "noble-gas"
    | "lanthanide"
    | "actinide";
  electronegativity: number | null;
  ionizationEnergy: number; // eV
  electronAffinity: number | null; // eV
  oxidationStates: number[];
  bondingTypes: ("covalent" | "ionic" | "metallic")[];
  commonBonds: string[]; // 일반적으로 형성하는 결합 예시
  color: string; // 카테고리별 색상
}

export const extendedElements: ExtendedElement[] = [
  // Period 1
  {
    atomicNumber: 1,
    symbol: "H",
    name: "수소",
    atomicMass: 1.008,
    group: 1,
    period: 1,
    block: "s",
    category: "nonmetal",
    electronegativity: 2.2,
    ionizationEnergy: 13.6,
    electronAffinity: 0.75,
    oxidationStates: [-1, 1],
    bondingTypes: ["covalent", "ionic"],
    commonBonds: ["H₂ (공유결합)", "H₂O (공유결합)", "HCl (공유결합)"],
    color: "#FF6B6B",
  },
  {
    atomicNumber: 2,
    symbol: "He",
    name: "헬륨",
    atomicMass: 4.003,
    group: 18,
    period: 1,
    block: "s",
    category: "noble-gas",
    electronegativity: null,
    ionizationEnergy: 24.6,
    electronAffinity: null,
    oxidationStates: [0],
    bondingTypes: [],
    commonBonds: ["화학결합 형성 안함"],
    color: "#C0E8FF",
  },

  // Period 2
  {
    atomicNumber: 3,
    symbol: "Li",
    name: "리튬",
    atomicMass: 6.941,
    group: 1,
    period: 2,
    block: "s",
    category: "alkali-metal",
    electronegativity: 0.98,
    ionizationEnergy: 5.4,
    electronAffinity: 0.62,
    oxidationStates: [1],
    bondingTypes: ["ionic", "metallic"],
    commonBonds: ["LiCl (이온결합)", "Li₂O (이온결합)"],
    color: "#FFB74D",
  },
  {
    atomicNumber: 4,
    symbol: "Be",
    name: "베릴륨",
    atomicMass: 9.012,
    group: 2,
    period: 2,
    block: "s",
    category: "alkaline-earth-metal",
    electronegativity: 1.57,
    ionizationEnergy: 9.3,
    electronAffinity: null,
    oxidationStates: [2],
    bondingTypes: ["ionic", "metallic"],
    commonBonds: ["BeO (이온결합)", "BeCl₂ (이온결합)"],
    color: "#FFD54F",
  },
  {
    atomicNumber: 5,
    symbol: "B",
    name: "붕소",
    atomicMass: 10.81,
    group: 13,
    period: 2,
    block: "p",
    category: "metalloid",
    electronegativity: 2.04,
    ionizationEnergy: 8.3,
    electronAffinity: 0.28,
    oxidationStates: [3],
    bondingTypes: ["covalent"],
    commonBonds: ["B₂H₆ (공유결합)", "BF₃ (공유결합)"],
    color: "#81C784",
  },
  {
    atomicNumber: 6,
    symbol: "C",
    name: "탄소",
    atomicMass: 12.01,
    group: 14,
    period: 2,
    block: "p",
    category: "nonmetal",
    electronegativity: 2.55,
    ionizationEnergy: 11.3,
    electronAffinity: 1.26,
    oxidationStates: [-4, -3, -2, -1, 0, 1, 2, 3, 4],
    bondingTypes: ["covalent"],
    commonBonds: [
      "CO₂ (공유결합)",
      "CH₄ (공유결합)",
      "C=C (이중결합)",
      "C≡C (삼중결합)",
    ],
    color: "#FF6B6B",
  },
  {
    atomicNumber: 7,
    symbol: "N",
    name: "질소",
    atomicMass: 14.01,
    group: 15,
    period: 2,
    block: "p",
    category: "nonmetal",
    electronegativity: 3.04,
    ionizationEnergy: 14.5,
    electronAffinity: 0.07,
    oxidationStates: [-3, -2, -1, 0, 1, 2, 3, 4, 5],
    bondingTypes: ["covalent"],
    commonBonds: ["N₂ (삼중결합)", "NH₃ (공유결합)", "NO (공유결합)"],
    color: "#FF6B6B",
  },
  {
    atomicNumber: 8,
    symbol: "O",
    name: "산소",
    atomicMass: 16.0,
    group: 16,
    period: 2,
    block: "p",
    category: "nonmetal",
    electronegativity: 3.44,
    ionizationEnergy: 13.6,
    electronAffinity: 1.46,
    oxidationStates: [-2, -1, 0, 1, 2],
    bondingTypes: ["covalent", "ionic"],
    commonBonds: ["O₂ (이중결합)", "H₂O (공유결합)", "CO₂ (공유결합)"],
    color: "#FF6B6B",
  },
  {
    atomicNumber: 9,
    symbol: "F",
    name: "플루오린",
    atomicMass: 19.0,
    group: 17,
    period: 2,
    block: "p",
    category: "halogen",
    electronegativity: 3.98,
    ionizationEnergy: 17.4,
    electronAffinity: 3.4,
    oxidationStates: [-1],
    bondingTypes: ["covalent", "ionic"],
    commonBonds: ["F₂ (공유결합)", "HF (공유결합)", "NaF (이온결합)"],
    color: "#AB47BC",
  },
  {
    atomicNumber: 10,
    symbol: "Ne",
    name: "네온",
    atomicMass: 20.18,
    group: 18,
    period: 2,
    block: "p",
    category: "noble-gas",
    electronegativity: null,
    ionizationEnergy: 21.6,
    electronAffinity: null,
    oxidationStates: [0],
    bondingTypes: [],
    commonBonds: ["화학결합 형성 안함"],
    color: "#C0E8FF",
  },

  // Period 3
  {
    atomicNumber: 11,
    symbol: "Na",
    name: "나트륨",
    atomicMass: 22.99,
    group: 1,
    period: 3,
    block: "s",
    category: "alkali-metal",
    electronegativity: 0.93,
    ionizationEnergy: 5.1,
    electronAffinity: 0.55,
    oxidationStates: [1],
    bondingTypes: ["ionic", "metallic"],
    commonBonds: ["NaCl (이온결합)", "Na₂O (이온결합)", "Na 금속 (금속결합)"],
    color: "#FFB74D",
  },
  {
    atomicNumber: 12,
    symbol: "Mg",
    name: "마그네슘",
    atomicMass: 24.31,
    group: 2,
    period: 3,
    block: "s",
    category: "alkaline-earth-metal",
    electronegativity: 1.31,
    ionizationEnergy: 7.6,
    electronAffinity: null,
    oxidationStates: [2],
    bondingTypes: ["ionic", "metallic"],
    commonBonds: ["MgO (이온결합)", "MgCl₂ (이온결합)", "Mg 금속 (금속결합)"],
    color: "#FFD54F",
  },
  {
    atomicNumber: 13,
    symbol: "Al",
    name: "알루미늄",
    atomicMass: 26.98,
    group: 13,
    period: 3,
    block: "p",
    category: "post-transition-metal",
    electronegativity: 1.61,
    ionizationEnergy: 6.0,
    electronAffinity: 0.43,
    oxidationStates: [3],
    bondingTypes: ["ionic", "metallic"],
    commonBonds: ["Al₂O₃ (이온결합)", "Al 금속 (금속결합)"],
    color: "#90A4AE",
  },
  {
    atomicNumber: 14,
    symbol: "Si",
    name: "규소",
    atomicMass: 28.09,
    group: 14,
    period: 3,
    block: "p",
    category: "metalloid",
    electronegativity: 1.9,
    ionizationEnergy: 8.2,
    electronAffinity: 1.39,
    oxidationStates: [-4, 4],
    bondingTypes: ["covalent"],
    commonBonds: ["SiO₂ (공유결합)", "SiH₄ (공유결합)"],
    color: "#81C784",
  },
  {
    atomicNumber: 15,
    symbol: "P",
    name: "인",
    atomicMass: 30.97,
    group: 15,
    period: 3,
    block: "p",
    category: "nonmetal",
    electronegativity: 2.19,
    ionizationEnergy: 10.5,
    electronAffinity: 0.75,
    oxidationStates: [-3, 3, 5],
    bondingTypes: ["covalent"],
    commonBonds: ["P₄ (공유결합)", "PH₃ (공유결합)", "P₂O₅ (공유결합)"],
    color: "#FF6B6B",
  },
  {
    atomicNumber: 16,
    symbol: "S",
    name: "황",
    atomicMass: 32.07,
    group: 16,
    period: 3,
    block: "p",
    category: "nonmetal",
    electronegativity: 2.58,
    ionizationEnergy: 10.4,
    electronAffinity: 2.08,
    oxidationStates: [-2, 0, 2, 4, 6],
    bondingTypes: ["covalent", "ionic"],
    commonBonds: ["S₈ (공유결합)", "H₂S (공유결합)", "SO₂ (공유결합)"],
    color: "#FF6B6B",
  },
  {
    atomicNumber: 17,
    symbol: "Cl",
    name: "염소",
    atomicMass: 35.45,
    group: 17,
    period: 3,
    block: "p",
    category: "halogen",
    electronegativity: 3.16,
    ionizationEnergy: 13.0,
    electronAffinity: 3.61,
    oxidationStates: [-1, 1, 3, 5, 7],
    bondingTypes: ["covalent", "ionic"],
    commonBonds: ["Cl₂ (공유결합)", "HCl (공유결합)", "NaCl (이온결합)"],
    color: "#AB47BC",
  },
  {
    atomicNumber: 18,
    symbol: "Ar",
    name: "아르곤",
    atomicMass: 39.95,
    group: 18,
    period: 3,
    block: "p",
    category: "noble-gas",
    electronegativity: null,
    ionizationEnergy: 15.8,
    electronAffinity: null,
    oxidationStates: [0],
    bondingTypes: [],
    commonBonds: ["화학결합 형성 안함"],
    color: "#C0E8FF",
  },

  // Period 4 (일부)
  {
    atomicNumber: 19,
    symbol: "K",
    name: "칼륨",
    atomicMass: 39.1,
    group: 1,
    period: 4,
    block: "s",
    category: "alkali-metal",
    electronegativity: 0.82,
    ionizationEnergy: 4.3,
    electronAffinity: 0.5,
    oxidationStates: [1],
    bondingTypes: ["ionic", "metallic"],
    commonBonds: ["KCl (이온결합)", "K₂O (이온결합)", "K 금속 (금속결합)"],
    color: "#FFB74D",
  },
  {
    atomicNumber: 20,
    symbol: "Ca",
    name: "칼슘",
    atomicMass: 40.08,
    group: 2,
    period: 4,
    block: "s",
    category: "alkaline-earth-metal",
    electronegativity: 1.0,
    ionizationEnergy: 6.1,
    electronAffinity: 0.02,
    oxidationStates: [2],
    bondingTypes: ["ionic", "metallic"],
    commonBonds: ["CaO (이온결합)", "CaCl₂ (이온결합)", "Ca 금속 (금속결합)"],
    color: "#FFD54F",
  },
  {
    atomicNumber: 26,
    symbol: "Fe",
    name: "철",
    atomicMass: 55.85,
    group: 8,
    period: 4,
    block: "d",
    category: "transition-metal",
    electronegativity: 1.83,
    ionizationEnergy: 7.9,
    electronAffinity: 0.15,
    oxidationStates: [2, 3, 4, 6],
    bondingTypes: ["metallic", "ionic"],
    commonBonds: ["Fe 금속 (금속결합)", "FeO (이온결합)", "Fe₂O₃ (이온결합)"],
    color: "#64B5F6",
  },
  {
    atomicNumber: 29,
    symbol: "Cu",
    name: "구리",
    atomicMass: 63.55,
    group: 11,
    period: 4,
    block: "d",
    category: "transition-metal",
    electronegativity: 1.9,
    ionizationEnergy: 7.7,
    electronAffinity: 1.23,
    oxidationStates: [1, 2],
    bondingTypes: ["metallic"],
    commonBonds: ["Cu 금속 (금속결합)", "CuO (이온결합)"],
    color: "#64B5F6",
  },
  {
    atomicNumber: 30,
    symbol: "Zn",
    name: "아연",
    atomicMass: 65.39,
    group: 12,
    period: 4,
    block: "d",
    category: "transition-metal",
    electronegativity: 1.65,
    ionizationEnergy: 9.4,
    electronAffinity: null,
    oxidationStates: [2],
    bondingTypes: ["metallic", "ionic"],
    commonBonds: ["Zn 금속 (금속결합)", "ZnO (이온결합)"],
    color: "#64B5F6",
  },
];

// 카테고리별 설명
export const categoryDescriptions: Record<ExtendedElement["category"], string> =
  {
    "alkali-metal":
      "알칼리 금속 - 매우 반응성이 높으며 1가 양이온을 형성합니다.",
    "alkaline-earth-metal":
      "알칼리 토금속 - 2가 양이온을 형성하며 이온결합을 잘 만듭니다.",
    "transition-metal":
      "전이 금속 - 다양한 산화수를 가지며 금속결합을 형성합니다.",
    "post-transition-metal":
      "전이후 금속 - 금속 특성과 비금속 특성을 모두 가집니다.",
    metalloid: "준금속 - 금속과 비금속의 중간 특성을 가집니다.",
    nonmetal: "비금속 - 주로 공유결합을 형성합니다.",
    halogen: "할로겐 - 매우 반응성이 높으며 -1가 음이온을 형성합니다.",
    "noble-gas": "비활성 기체 - 화학결합을 거의 형성하지 않습니다.",
    lanthanide: "란타넘족 - 희토류 원소입니다.",
    actinide: "악티늄족 - 방사성 원소입니다.",
  };

// 결합 유형별 설명
export const bondingTypeDescriptions = {
  covalent:
    "공유결합 - 전자를 공유하여 결합합니다. 비금속 간에 주로 형성됩니다.",
  ionic:
    "이온결합 - 전자를 주고받아 양이온과 음이온이 정전기적 인력으로 결합합니다.",
  metallic: "금속결합 - 금속 원자들이 자유전자를 공유하여 결합합니다.",
};

export function getElementBySymbol(
  symbol: string
): ExtendedElement | undefined {
  return extendedElements.find((el) => el.symbol === symbol);
}

export function getElementByAtomicNumber(
  atomicNumber: number
): ExtendedElement | undefined {
  return extendedElements.find((el) => el.atomicNumber === atomicNumber);
}

export function getElementsByCategory(
  category: ExtendedElement["category"]
): ExtendedElement[] {
  return extendedElements.filter((el) => el.category === category);
}

export function getElementsByPeriod(period: number): ExtendedElement[] {
  return extendedElements.filter((el) => el.period === period);
}

export function getElementsByGroup(group: number): ExtendedElement[] {
  return extendedElements.filter((el) => el.group === group);
}
