import React, { useState, useEffect } from "react";
import { Atom, Zap, Link2, Layers, Eye, EyeOff } from "lucide-react";

interface BondingVisualizerProps {
  element: string;
  bondType?: "covalent" | "ionic" | "metallic"; // 선택적으로 결합 타입 지정
  selectedExample?: string; // 선택된 화합물 예시 (예: "Fe₂O₃ (산화철(III) - 녹)")
}

// 원소별 가능한 모든 결합 정보
const elementBondingInfo: Record<
  string,
  Array<{
    bondType: "covalent" | "ionic" | "metallic";
    example: string;
    description: string;
    partner?: string;
  }>
> = {
  // 비금속 원소들
  H: [
    {
      bondType: "covalent",
      example: "H₂ (수소 분자)",
      description:
        "두 수소 원자가 단일결합(H-H)으로 전자를 공유하여 안정한 분자를 만듭니다",
      partner: "H",
    },
    {
      bondType: "covalent",
      example: "H₂O (물)",
      description:
        "산소 원자에 수소 2개가 굽은형 구조로 공유결합하여 물 분자를 형성합니다",
      partner: "O",
    },
    {
      bondType: "covalent",
      example: "HCl (염화수소)",
      description:
        "수소와 염소가 극성 공유결합을 형성하며, 물에 녹으면 강산인 염산이 됩니다",
      partner: "Cl",
    },
  ],
  C: [
    {
      bondType: "covalent",
      example: "CH₄ (메테인)",
      description:
        "탄소 중심에 수소 4개가 정사면체 구조로 공유결합합니다(C-H 단일결합)",
      partner: "H",
    },
    {
      bondType: "covalent",
      example: "CO₂ (이산화탄소)",
      description:
        "탄소 중심에 산소 2개가 직선형으로 이중결합을 형성합니다(O=C=O)",
      partner: "O",
    },
    {
      bondType: "covalent",
      example: "C₂H₆ (에테인)",
      description:
        "두 개의 탄소가 단일결합으로 연결되고 각 탄소에 수소 3개씩 결합합니다",
      partner: "C",
    },
  ],
  N: [
    {
      bondType: "covalent",
      example: "N₂ (질소 분자)",
      description:
        "두 질소 원자가 삼중결합(N≡N)을 형성하여 매우 안정한 분자를 만듭니다",
      partner: "N",
    },
    {
      bondType: "covalent",
      example: "NH₃ (암모니아)",
      description:
        "질소 원자 중심에 수소 3개가 결합하여 삼각뿔 구조를 형성합니다",
      partner: "H",
    },
    {
      bondType: "ionic",
      example: "NH₄NO₃ (질산암모늄)",
      description:
        "NH₄⁺ 양이온과 NO₃⁻ 음이온 사이의 이온결합으로 형성된 비료입니다",
    },
  ],
  O: [
    {
      bondType: "covalent",
      example: "O₂ (산소 분자)",
      description:
        "두 산소 원자가 이중결합(O=O)을 형성하여 우리가 호흡하는 산소 기체를 만듭니다",
      partner: "O",
    },
    {
      bondType: "covalent",
      example: "H₂O (물)",
      description:
        "산소 원자 중심에 수소 2개가 굽은형 구조(약 104.5°)로 결합합니다",
      partner: "H",
    },
    {
      bondType: "covalent",
      example: "CO₂ (이산화탄소)",
      description:
        "탄소 중심에 산소 2개가 직선형으로 이중결합을 형성합니다(O=C=O)",
      partner: "C",
    },
    {
      bondType: "ionic",
      example: "MgO (산화마그네슘)",
      description: "Mg²⁺ 이온과 O²⁻ 이온 사이의 강한 이온결합으로 형성됩니다",
    },
  ],
  F: [
    {
      bondType: "covalent",
      example: "F₂ (플루오린 분자)",
      description:
        "두 플루오린 원자가 단일 공유결합으로 매우 반응성이 높은 분자를 만듭니다",
      partner: "F",
    },
    {
      bondType: "ionic",
      example: "NaF (플루오르화나트륨)",
      description:
        "Na⁺ 이온과 F⁻ 이온 사이의 강한 이온결합으로 충치 예방에 사용됩니다",
    },
    {
      bondType: "covalent",
      example: "HF (플루오르화수소)",
      description:
        "수소와 플루오린의 극성 공유결합으로 매우 강한 산성을 띱니다",
      partner: "H",
    },
  ],
  Cl: [
    {
      bondType: "covalent",
      example: "Cl₂ (염소 분자)",
      description: "두 염소 원자가 단일 공유결합으로 황록색 기체를 만듭니다",
      partner: "Cl",
    },
    {
      bondType: "ionic",
      example: "NaCl (염화나트륨)",
      description:
        "Na⁺ 이온과 Cl⁻ 이온 사이의 이온결합으로 우리가 먹는 식염입니다",
    },
    {
      bondType: "covalent",
      example: "HCl (염화수소)",
      description: "수소와 염소의 극성 공유결합으로 물에 녹으면 염산이 됩니다",
      partner: "H",
    },
  ],
  S: [
    {
      bondType: "covalent",
      example: "S₈ (황 고리)",
      description:
        "황 원자 8개가 왕관 모양의 고리 구조로 공유결합하여 노란색 고체를 만듭니다",
      partner: "S",
    },
    {
      bondType: "covalent",
      example: "H₂S (황화수소)",
      description:
        "황과 수소가 공유결합하여 썩은 달걀 냄새가 나는 기체를 만듭니다",
      partner: "H",
    },
    {
      bondType: "ionic",
      example: "Na₂S (황화나트륨)",
      description: "Na⁺ 이온과 S²⁻ 이온 사이의 이온결합으로 형성됩니다",
    },
  ],
  P: [
    {
      bondType: "covalent",
      example: "P₄ (백린)",
      description:
        "인 원자 4개가 정사면체 구조로 공유결합하여 매우 반응성이 높은 분자를 만듭니다",
      partner: "P",
    },
    {
      bondType: "covalent",
      example: "PH₃ (포스핀)",
      description: "인과 수소가 공유결합하여 삼각뿔 구조를 형성합니다",
      partner: "H",
    },
    {
      bondType: "ionic",
      example: "Na₃P (인화나트륨)",
      description: "Na⁺ 이온과 P³⁻ 이온 사이의 이온결합으로 형성됩니다",
    },
  ],
  B: [
    {
      bondType: "covalent",
      example: "BF₃ (삼플루오르화붕소)",
      description:
        "붕소 원자를 중심으로 플루오린 3개가 평면 삼각형 구조로 공유결합합니다",
      partner: "F",
    },
    {
      bondType: "covalent",
      example: "BCl₃ (삼염화붕소)",
      description: "붕소와 염소 3개가 평면 삼각형 구조로 공유결합합니다",
      partner: "Cl",
    },
    {
      bondType: "covalent",
      example: "B₂H₆ (디보레인)",
      description: "붕소 2개와 수소 6개가 독특한 3중심 2전자 결합을 형성합니다",
      partner: "H",
    },
  ],

  // 알칼리 금속 - 여러 결합 타입 가능
  Li: [
    {
      bondType: "metallic",
      example: "Li(s) (리튬 금속)",
      description:
        "리튬 원자들의 최외각 전자(2s¹)가 자유전자 바다를 형성하여 금속 결정을 만듭니다",
      partner: "Li",
    },
    {
      bondType: "ionic",
      example: "LiF (플루오르화리튬)",
      description:
        "Li⁺ 이온과 F⁻ 이온 사이의 강한 이온결합으로 높은 녹는점을 가집니다",
    },
    {
      bondType: "ionic",
      example: "Li₂O (산화리튬)",
      description: "2개의 Li⁺ 이온과 O²⁻ 이온 사이의 이온결합으로 형성됩니다",
    },
  ],
  Na: [
    {
      bondType: "metallic",
      example: "Na(s) (나트륨 금속)",
      description:
        "나트륨 원자들의 최외각 전자가 자유롭게 이동하며 전자 바다를 형성합니다",
      partner: "Na",
    },
    {
      bondType: "ionic",
      example: "NaCl (염화나트륨)",
      description:
        "Na⁺ 이온과 Cl⁻ 이온 사이의 이온결합으로 우리가 먹는 식염입니다",
    },
    {
      bondType: "ionic",
      example: "NaOH (수산화나트륨)",
      description:
        "Na⁺ 이온과 OH⁻ 이온 사이의 이온결합으로 강한 염기성을 띱니다",
    },
  ],
  K: [
    {
      bondType: "metallic",
      example: "K(s) (칼륨 금속)",
      description:
        "칼륨 원자들의 자유전자가 금속결합을 형성하며 매우 무르고 반응성이 높습니다",
      partner: "K",
    },
    {
      bondType: "ionic",
      example: "KCl (염화칼륨)",
      description:
        "K⁺ 이온과 Cl⁻ 이온 사이의 이온결합으로 비료와 식품첨가물로 사용됩니다",
    },
    {
      bondType: "ionic",
      example: "KNO₃ (질산칼륨)",
      description:
        "K⁺ 이온과 NO₃⁻ 이온 사이의 이온결합으로 화약과 비료의 원료입니다",
    },
  ],

  // 알칼리 토금속 - 여러 결합 타입 가능
  Mg: [
    {
      bondType: "metallic",
      example: "Mg(s) (마그네슘 금속)",
      description:
        "마그네슘 원자들의 자유전자가 금속결합을 형성하여 가벼운 구조 재료를 만듭니다",
      partner: "Mg",
    },
    {
      bondType: "ionic",
      example: "MgO (산화마그네슘)",
      description:
        "Mg²⁺ 이온과 O²⁻ 이온 사이의 강한 이온결합으로 내열 재료로 사용됩니다",
    },
    {
      bondType: "ionic",
      example: "MgCl₂ (염화마그네슘)",
      description:
        "Mg²⁺ 이온과 Cl⁻ 이온 사이의 이온결합으로 제설제로 사용됩니다",
    },
  ],
  Ca: [
    {
      bondType: "metallic",
      example: "Ca(s) (칼슘 금속)",
      description: "칼슘 원자들의 자유전자가 금속결합을 형성합니다",
      partner: "Ca",
    },
    {
      bondType: "ionic",
      example: "CaCO₃ (탄산칼슘)",
      description:
        "Ca²⁺ 이온과 CO₃²⁻ 이온 사이의 이온결합으로 석회석, 대리석, 조개껍질의 주성분입니다",
    },
    {
      bondType: "ionic",
      example: "CaO (산화칼슘)",
      description:
        "Ca²⁺ 이온과 O²⁻ 이온 사이의 이온결합으로 생석회라고 불립니다",
    },
  ],

  // 전이금속 - 여러 결합 타입 가능
  Fe: [
    {
      bondType: "metallic",
      example: "Fe(s) (철 금속)",
      description:
        "철 원자들이 최외각 전자를 공유하며 강한 금속 결정 구조를 형성합니다",
      partner: "Fe",
    },
    {
      bondType: "ionic",
      example: "FeCl₂ (염화철(II))",
      description: "Fe²⁺ 이온과 Cl⁻ 이온 사이의 이온결합으로 형성됩니다",
    },
    {
      bondType: "ionic",
      example: "Fe₂O₃ (산화철(III))",
      description:
        "Fe³⁺ 이온과 O²⁻ 이온 사이의 이온결합으로 녹(rust)의 주성분입니다",
    },
  ],
  Cu: [
    {
      bondType: "metallic",
      example: "Cu(s) (구리 금속)",
      description:
        "구리 원자들이 자유전자를 공유하여 뛰어난 전기 전도성을 가진 금속을 형성합니다",
      partner: "Cu",
    },
    {
      bondType: "ionic",
      example: "CuO (산화구리(II))",
      description:
        "Cu²⁺ 이온과 O²⁻ 이온 사이의 이온결합으로 검은색 분말을 형성합니다",
    },
    {
      bondType: "ionic",
      example: "CuSO₄ (황산구리(II))",
      description:
        "Cu²⁺ 이온과 SO₄²⁻ 이온 사이의 이온결합으로 아름다운 청색 결정을 만듭니다",
    },
  ],
  Zn: [
    {
      bondType: "metallic",
      example: "Zn(s) (아연 금속)",
      description:
        "아연 원자들이 자유전자를 공유하며 금속 결정을 형성하고 부식 방지에 사용됩니다",
      partner: "Zn",
    },
    {
      bondType: "ionic",
      example: "ZnO (산화아연)",
      description:
        "Zn²⁺ 이온과 O²⁻ 이온 사이의 이온결합으로 흰색 분말(아연화)을 형성합니다",
    },
    {
      bondType: "ionic",
      example: "ZnSO₄ (황산아연)",
      description:
        "Zn²⁺ 이온과 SO₄²⁻ 이온 사이의 이온결합으로 비료와 건강보조제로 사용됩니다",
    },
  ],
  Al: [
    {
      bondType: "metallic",
      example: "Al(s) (알루미늄 금속)",
      description:
        "알루미늄 원자들이 자유전자를 공유하여 가볍고 강한 금속 재료를 형성합니다",
      partner: "Al",
    },
    {
      bondType: "ionic",
      example: "Al₂O₃ (산화알루미늄)",
      description:
        "Al³⁺ 이온과 O²⁻ 이온 사이의 강한 이온결합으로 강옥, 루비, 사파이어를 형성합니다",
    },
    {
      bondType: "ionic",
      example: "AlCl₃ (염화알루미늄)",
      description: "Al³⁺ 이온과 Cl⁻ 이온 사이의 이온결합으로 촉매로 사용됩니다",
    },
  ],

  // 비활성 기체 - 안정한 전자배치로 결합하지 않음
  He: [
    {
      bondType: "covalent",
      example: "He (헬륨 원자)",
      description:
        "헬륨은 최외각 전자가 가득 차 있어 매우 안정하며, 다른 원자와 결합하지 않고 단원자 상태로 존재합니다",
      partner: "He",
    },
  ],
  Ne: [
    {
      bondType: "covalent",
      example: "Ne (네온 원자)",
      description:
        "네온은 최외각 전자가 8개(옥텟 규칙)로 가득 차 있어 화학적으로 매우 안정하며, 다른 원자와 결합하지 않습니다",
      partner: "Ne",
    },
  ],
  Ar: [
    {
      bondType: "covalent",
      example: "Ar (아르곤 원자)",
      description:
        "아르곤은 최외각 전자 8개를 가진 비활성 기체로, 화학 반응을 거의 하지 않고 단원자 기체로 존재합니다",
      partner: "Ar",
    },
  ],
};

export function BondingVisualizer({
  element,
  bondType: selectedBondType,
  selectedExample,
}: BondingVisualizerProps) {
  const [animationStep, setAnimationStep] = useState(0);
  const [showDescription, setShowDescription] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setAnimationStep((prev) => (prev + 1) % 100);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  const bondInfoList = elementBondingInfo[element] || [
    {
      bondType: "covalent" as const,
      example: "일반적인 화합물",
      description: "이 원소의 결합 정보가 없습니다",
      partner: "H",
    },
  ];

  // 1. 먼저 selectedExample이 있으면 그것과 매칭되는 것을 찾음
  // 2. 없으면 selectedBondType에 맞는 첫 번째 것을 찾음
  // 3. 그것도 없으면 전체 리스트의 첫 번째 것 사용
  let bondInfo;
  if (selectedExample) {
    // 선택된 화합물 예시로 찾기 (화학식만 비교)
    bondInfo = bondInfoList.find((info) =>
      info.example.startsWith(selectedExample.split(" ")[0])
    );
  }

  if (!bondInfo && selectedBondType) {
    // bondType으로 찾기
    bondInfo = bondInfoList.find((info) => info.bondType === selectedBondType);
  }

  if (!bondInfo) {
    // 기본값
    bondInfo = bondInfoList[0];
  }

  if (bondInfo.bondType === "covalent") {
    return (
      <CovalentBondVisualization
        element1={element}
        element2={bondInfo.partner || element}
        animationStep={animationStep}
        example={bondInfo.example}
        description={bondInfo.description}
        showDescription={showDescription}
        onToggleDescription={() => setShowDescription(!showDescription)}
      />
    );
  } else if (bondInfo.bondType === "ionic") {
    return (
      <IonicBondVisualization
        element={element}
        animationStep={animationStep}
        example={bondInfo.example}
        description={bondInfo.description}
        showDescription={showDescription}
        onToggleDescription={() => setShowDescription(!showDescription)}
      />
    );
  } else {
    return (
      <MetallicBondVisualization
        element={element}
        animationStep={animationStep}
        example={bondInfo.example}
        description={bondInfo.description}
        showDescription={showDescription}
        onToggleDescription={() => setShowDescription(!showDescription)}
      />
    );
  }
}

// 공유결합 시각화 (예: H₂, H₂O, O₂)
function CovalentBondVisualization({
  element1,
  element2,
  animationStep,
  example,
  description,
  showDescription,
  onToggleDescription,
}: {
  element1: string;
  element2: string;
  animationStep: number;
  example: string;
  description: string;
  showDescription: boolean;
  onToggleDescription: () => void;
}) {
  // 화학식 파싱하여 총 원자 수 계산
  const parseFormula = (formula: string) => {
    const cleanFormula = formula.split(" ")[0];
    const regex = /([A-Z][a-z]?)([₀-₉0-9]*)/g;
    const atoms: { symbol: string; count: number }[] = [];
    let totalAtoms = 0;
    let match;

    while ((match = regex.exec(cleanFormula)) !== null) {
      if (match[1]) {
        let count = 1;
        if (match[2]) {
          const subscriptMap: Record<string, string> = {
            "₀": "0",
            "₁": "1",
            "₂": "2",
            "₃": "3",
            "₄": "4",
            "₅": "5",
            "₆": "6",
            "₇": "7",
            "₈": "8",
            "₉": "9",
          };
          const normalNum = match[2]
            .split("")
            .map((c) => subscriptMap[c] || c)
            .join("");
          count = parseInt(normalNum) || 1;
        }
        atoms.push({ symbol: match[1], count });
        totalAtoms += count;
      }
    }
    return { atoms, totalAtoms };
  };

  const { atoms, totalAtoms } = parseFormula(example);
  const isSimpleMode = totalAtoms > 4; // 4개 초과면 간단한 표시

  // 중심 원자와 주변 원자 구분 (첫 번째가 중심, 나머지가 주변)
  const centerAtom = atoms[0] || { symbol: element1, count: 1 };
  const surroundingAtoms = atoms.slice(1);

  // 주변 원자들을 평탄화 (NH₃이면 H가 3개)
  const flatSurroundingAtoms: string[] = [];
  surroundingAtoms.forEach((atom) => {
    for (let i = 0; i < atom.count; i++) {
      flatSurroundingAtoms.push(atom.symbol);
    }
  });

  // 분자 구조 상세 설명 함수
  const getMolecularStructureDescription = (formula: string): string => {
    const descriptions: Record<string, string> = {
      "CH₄":
        "메테인은 탄소 원자를 중심으로 4개의 수소가 정사면체 구조로 배치됩니다. 결합각은 약 109.5°입니다.",
      "C₂H₆":
        "에테인은 2개의 탄소가 단일결합으로 연결되고, 각 탄소에 수소 3개씩 결합하여 자유롭게 회전할 수 있습니다.",
      "CO₂":
        "이산화탄소는 탄소를 중심으로 산소 2개가 직선형(180°)으로 배치되며, 이중결합을 형성합니다.",
      "H₂O":
        "물 분자는 산소를 중심으로 수소 2개가 굽은형 구조로 배치되며, 결합각은 약 104.5°입니다.",
      "NH₃":
        "암모니아는 질소를 중심으로 수소 3개가 삼각뿔 구조로 배치되며, 결합각은 약 107°입니다.",
      "P₄": "백린은 4개의 인 원자가 정사면체 구조를 형성하며 매우 반응성이 높고 독성이 있습니다.",
      "S₈": "황은 8개의 원자가 왕관 모양의 고리 구조를 형성하여 안정한 노란색 고체가 됩니다.",
      "BF₃":
        "삼플루오르화붕소는 붕소를 중심으로 플루오린 3개가 평면 삼각형 구조로 배치되며, 결합각은 120°입니다.",
      "BCl₃":
        "삼염화붕소는 붕소를 중심으로 염소 3개가 평면 삼각형 구조로 배치됩니다.",
      "N₂": "질소 분자는 2개의 질소 원자가 삼중결합(N≡N)으로 매우 강하게 결합되어 있어 안정합니다.",
      "O₂": "산소 분자는 2개의 산소 원자가 이중결합(O=O)으로 결합되어 있으며 상온에서 기체입니다.",
      "H₂": "수소 분자는 2개의 수소 원자가 단일결합(H-H)으로 결합된 가장 가벼운 분자입니다.",
      HCl: "염화수소는 수소와 염소가 극성 공유결합을 형성하며, 물에 녹으면 염산이 됩니다.",
    };

    const cleanFormula = formula.split(" ")[0];
    return (
      descriptions[cleanFormula] ||
      "여러 원자들이 공유결합하여 안정한 분자 구조를 형성합니다."
    );
  };

  // 전자 궤도 애니메이션
  const angle1 = (animationStep * 3.6 * Math.PI) / 180;
  const angle2 = ((animationStep * 3.6 + 180) * Math.PI) / 180;

  // 원소별 원래 전자 수 (최외각 전자만)
  const getValenceElectrons = (element: string) => {
    const valenceMap: Record<string, number> = {
      H: 1,
      He: 2,
      Li: 1,
      Be: 2,
      B: 3,
      C: 4,
      N: 5,
      O: 6,
      F: 7,
      Ne: 8,
      Na: 1,
      Mg: 2,
      Al: 3,
      Si: 4,
      P: 5,
      S: 6,
      Cl: 7,
      Ar: 8,
    };
    return valenceMap[element] || 4;
  };

  const valence1 = getValenceElectrons(element1);
  const valence2 = getValenceElectrons(element2);

  // 공유 전자쌍 수 (보통 1쌍 = 단일결합)
  const sharedPairs = 1;

  // 각 원자에 남아있는 비공유 전자 수
  const nonShared1 = valence1 - sharedPairs;
  const nonShared2 = valence2 - sharedPairs;

  return (
    <div className="relative w-full h-[400px] bg-gradient-to-br from-blue-950 to-purple-950 rounded-xl overflow-hidden">
      <svg width="100%" height="100%" viewBox="0 0 400 400">
        {isSimpleMode ? (
          // 간단한 표시 모드 (총 원자 수 > 4)
          <>
            {/* 중앙에 분자 구조 간단 표시 */}
            <g transform="translate(200, 200)">
              {/* 중앙 원자 (대표 원소) */}
              <circle cx="0" cy="0" r="35" fill="url(#gradient1)" />
              <text
                x="0"
                y="10"
                textAnchor="middle"
                fill="white"
                fontSize="18"
                fontWeight="bold"
              >
                {element1}
              </text>
              <text
                x="0"
                y="-40"
                textAnchor="middle"
                fill="white"
                fontSize="14"
                opacity="0.8"
              >
                {example.split(" ")[0]}
              </text>

              {/* 주변 원자들 (원형 배치) */}
              {[0, 72, 144, 216, 288].map((angle, i) => {
                const rad = (angle * Math.PI) / 180;
                const x = Math.cos(rad) * 80;
                const y = Math.sin(rad) * 80;
                return (
                  <g key={i}>
                    <circle
                      cx={x}
                      cy={y}
                      r="20"
                      fill="url(#gradient2)"
                      opacity="0.7"
                    />
                    <text
                      x={x}
                      y={y + 6}
                      textAnchor="middle"
                      fill="white"
                      fontSize="14"
                      fontWeight="bold"
                    >
                      {element2}
                    </text>
                  </g>
                );
              })}

              {/* 전자 구름 효과 */}
              <circle
                cx="0"
                cy="0"
                r="100"
                fill="none"
                stroke="rgba(147, 51, 234, 0.3)"
                strokeWidth="2"
                strokeDasharray="5,5"
              >
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  from="0 0 0"
                  to="360 0 0"
                  dur="8s"
                  repeatCount="indefinite"
                />
              </circle>
            </g>
          </>
        ) : (
          // 상세 표시 모드 (총 원자 수 <= 4) - 실제 개수만큼 표시
          <>
            {/* 중심 원자 */}
            <g transform="translate(200, 200)">
              {/* 원자핵 */}
              <circle cx="0" cy="0" r="30" fill="url(#gradient1)" />
              <text
                x="0"
                y="10"
                textAnchor="middle"
                fill="white"
                fontSize="20"
                fontWeight="bold"
              >
                {centerAtom.symbol}
              </text>

              {/* 전자 궤도 */}
              <circle
                cx="0"
                cy="0"
                r="50"
                fill="none"
                stroke="rgba(96, 165, 250, 0.3)"
                strokeWidth="1"
                strokeDasharray="3,3"
              />

              {/* 중심 원자의 전자들 */}
              {Array.from({
                length: getValenceElectrons(centerAtom.symbol),
              }).map((_, i) => {
                const angle =
                  angle1 +
                  (i * 2 * Math.PI) / getValenceElectrons(centerAtom.symbol);
                return (
                  <circle
                    key={i}
                    cx={50 * Math.cos(angle)}
                    cy={50 * Math.sin(angle)}
                    r="4"
                    fill="#60A5FA"
                  >
                    <animate
                      attributeName="opacity"
                      values="1;0.5;1"
                      dur="1.5s"
                      repeatCount="indefinite"
                      begin={`${i * 0.2}s`}
                    />
                  </circle>
                );
              })}
            </g>

            {/* 주변 원자들 - 실제 개수만큼 표시 */}
            {flatSurroundingAtoms.length > 0 ? (
              flatSurroundingAtoms.map((atomSymbol, idx) => {
                // 원자들을 원형으로 배치
                const angleStep = (2 * Math.PI) / flatSurroundingAtoms.length;
                const angle = idx * angleStep - Math.PI / 2; // -90도부터 시작 (위쪽부터)
                const distance = 100;
                const x = 200 + Math.cos(angle) * distance;
                const y = 200 + Math.sin(angle) * distance;

                return (
                  <g key={idx} transform={`translate(${x}, ${y})`}>
                    {/* 원자핵 */}
                    <circle cx="0" cy="0" r="25" fill="url(#gradient2)" />
                    <text
                      x="0"
                      y="8"
                      textAnchor="middle"
                      fill="white"
                      fontSize="18"
                      fontWeight="bold"
                    >
                      {atomSymbol}
                    </text>

                    {/* 전자 궤도 */}
                    <circle
                      cx="0"
                      cy="0"
                      r="40"
                      fill="none"
                      stroke="rgba(96, 165, 250, 0.3)"
                      strokeWidth="1"
                      strokeDasharray="3,3"
                    />

                    {/* 주변 원자의 전자들 */}
                    {Array.from({
                      length: getValenceElectrons(atomSymbol),
                    }).map((_, i) => {
                      const electronAngle =
                        angle2 +
                        (i * 2 * Math.PI) / getValenceElectrons(atomSymbol);
                      return (
                        <circle
                          key={i}
                          cx={40 * Math.cos(electronAngle)}
                          cy={40 * Math.sin(electronAngle)}
                          r="4"
                          fill="#60A5FA"
                        >
                          <animate
                            attributeName="opacity"
                            values="1;0.5;1"
                            dur="1.5s"
                            repeatCount="indefinite"
                            begin={`${i * 0.2}s`}
                          />
                        </circle>
                      );
                    })}
                  </g>
                );
              })
            ) : // 같은 원자 2개인 경우 (H₂, O₂, N₂ 등) 또는 단원자인 경우 (He, Ne, Ar)
            element1 === element2 &&
              (element1 === "He" || element1 === "Ne" || element1 === "Ar") ? (
              // 비활성 기체 - 단원자만 표시
              <></>
            ) : (
              // 이원자 분자 (H₂, O₂, N₂ 등)
              <g transform="translate(280, 200)">
                {/* 원자핵 */}
                <circle cx="0" cy="0" r="30" fill="url(#gradient2)" />
                <text
                  x="0"
                  y="10"
                  textAnchor="middle"
                  fill="white"
                  fontSize="20"
                  fontWeight="bold"
                >
                  {element2}
                </text>

                {/* 전자 궤도 */}
                <circle
                  cx="0"
                  cy="0"
                  r="50"
                  fill="none"
                  stroke="rgba(96, 165, 250, 0.3)"
                  strokeWidth="1"
                  strokeDasharray="3,3"
                />

                {/* 두 번째 원자의 전자들 */}
                {Array.from({ length: getValenceElectrons(element2) }).map(
                  (_, i) => {
                    const angle =
                      angle2 +
                      (i * 2 * Math.PI) / getValenceElectrons(element2);
                    return (
                      <circle
                        key={i}
                        cx={50 * Math.cos(angle)}
                        cy={50 * Math.sin(angle)}
                        r="4"
                        fill="#60A5FA"
                      >
                        <animate
                          attributeName="opacity"
                          values="1;0.5;1"
                          dur="1.5s"
                          repeatCount="indefinite"
                          begin={`${i * 0.2}s`}
                        />
                      </circle>
                    );
                  }
                )}
              </g>
            )}
          </>
        )}

        {/* Gradients */}
        <defs>
          <radialGradient id="gradient1">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#6366F1" />
          </radialGradient>
          <radialGradient id="gradient2">
            <stop offset="0%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </radialGradient>
        </defs>
      </svg>

      {/* 토글 버튼 */}
      <button
        onClick={onToggleDescription}
        className="absolute top-4 right-4 bg-black/50 hover:bg-black/70 backdrop-blur-lg rounded-lg p-2 transition-colors"
        title={showDescription ? "설명 숨기기" : "설명 보기"}
      >
        {showDescription ? (
          <EyeOff className="h-5 w-5 text-white" />
        ) : (
          <Eye className="h-5 w-5 text-white" />
        )}
      </button>

      {/* 설명 */}
      {showDescription && (
        <div className="absolute bottom-4 left-4 right-4 bg-black/50 backdrop-blur-lg rounded-lg p-4">
          <div className="flex items-center gap-2 text-yellow-300 font-bold mb-2">
            <Link2 className="h-5 w-5" />
            공유결합 (Covalent Bond)
          </div>
          <div className="text-lg font-bold text-white mb-1">{example}</div>
          <p className="text-sm text-gray-200">{description}</p>
          {isSimpleMode ? (
            <div className="mt-2 text-xs text-gray-300 space-y-1">
              <div className="font-semibold text-yellow-300">
                💡 복잡한 분자 구조 (총 {totalAtoms}개 원자)
              </div>
              <div className="mt-2 space-y-1">
                {atoms.map((atom, idx) => (
                  <div key={idx}>
                    • {atom.symbol}: {atom.count}개
                  </div>
                ))}
              </div>
              <div className="mt-2 pt-2 border-t border-gray-600">
                <div className="font-semibold mb-1">구조 설명:</div>
                <div>{getMolecularStructureDescription(example)}</div>
              </div>
            </div>
          ) : flatSurroundingAtoms.length === 0 ? (
            element1 === "He" || element1 === "Ne" || element1 === "Ar" ? (
              <div className="mt-2 text-xs text-gray-400">
                💡 비활성 기체 - 최외각 전자가 가득 차서 매우 안정하며 단원자로
                존재
              </div>
            ) : (
              <div className="mt-2 text-xs text-gray-400">
                💡 동일한 원자 간의 결합 (이중/삼중결합)
              </div>
            )
          ) : (
            <div className="mt-2 text-xs text-gray-400 space-y-1">
              <div>
                • {centerAtom.symbol}: 원자가전자{" "}
                {getValenceElectrons(centerAtom.symbol)}개 (파란색)
              </div>
              {flatSurroundingAtoms.length > 0 && (
                <div>
                  • {flatSurroundingAtoms[0]}: 원자가전자{" "}
                  {getValenceElectrons(flatSurroundingAtoms[0])}개 (파란색)
                </div>
              )}
              <div className="pt-1 border-t border-gray-600">
                💡 노란색: 공유 전자쌍 (결합 형성)
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// 이온결합 시각화 (예: NaCl, FeCl₂, Fe₂O₃)
function IonicBondVisualization({
  element,
  animationStep,
  example,
  description,
  showDescription,
  onToggleDescription,
}: {
  element: string;
  animationStep: number;
  example: string;
  description: string;
  showDescription: boolean;
  onToggleDescription: () => void;
}) {
  const progress = (animationStep % 50) / 50;

  // 화학식에서 원소와 개수 파싱
  const parseFormula = (formula: string) => {
    // "FeCl₂ (염화철(II))" -> "FeCl₂"만 추출
    const cleanFormula = formula.split(" ")[0];

    // Fe₂O₃, FeCl₂, NaCl 등을 파싱
    const regex = /([A-Z][a-z]?)([₀-₉0-9]*)/g;
    const elements: { symbol: string; count: number }[] = [];
    let match;

    while ((match = regex.exec(cleanFormula)) !== null) {
      if (match[1]) {
        let count = 1;
        if (match[2]) {
          // 아래첨자 숫자를 일반 숫자로 변환
          const subscriptMap: Record<string, string> = {
            "₀": "0",
            "₁": "1",
            "₂": "2",
            "₃": "3",
            "₄": "4",
            "₅": "5",
            "₆": "6",
            "₇": "7",
            "₈": "8",
            "₉": "9",
          };
          const normalNum = match[2]
            .split("")
            .map((c) => subscriptMap[c] || c)
            .join("");
          count = parseInt(normalNum) || 1;
        }
        elements.push({ symbol: match[1], count });
      }
    }

    return elements;
  };

  const parsedElements = parseFormula(example);

  // 양이온(금속)과 음이온(비금속) 구분
  const metals = ["Li", "Na", "K", "Mg", "Ca", "Al", "Fe", "Cu", "Zn"];
  const cations = parsedElements.filter((e) => metals.includes(e.symbol));
  const anions = parsedElements.filter((e) => !metals.includes(e.symbol));

  // 총 음이온 개수
  const totalAnions = anions.reduce((sum, a) => sum + a.count, 0);

  return (
    <div className="relative w-full h-[400px] bg-gradient-to-br from-orange-950 to-red-950 rounded-xl overflow-hidden">
      <svg width="100%" height="100%" viewBox="0 0 600 400">
        {/* 정전기적 인력 표시 */}
        <g>
          {[...Array(8)].map((_, i) => (
            <line
              key={i}
              x1="150"
              y1="200"
              x2="450"
              y2="200"
              stroke="rgba(251, 191, 36, 0.2)"
              strokeWidth="2"
              strokeDasharray="5,5"
              transform={`rotate(${i * 45} 300 200)`}
            >
              <animate
                attributeName="stroke-opacity"
                values="0.2;0.6;0.2"
                dur="2s"
                repeatCount="indefinite"
                begin={`${i * 0.25}s`}
              />
            </line>
          ))}
        </g>

        {/* 양이온들 (금속 원소) - 왼쪽 */}
        {cations.map((cation, idx) => (
          <g
            key={`cation-${idx}`}
            transform={`translate(150, ${
              200 + (idx - cations.length / 2 + 0.5) * 80
            })`}
          >
            {[...Array(cation.count)].map((_, i) => (
              <g key={i} transform={`translate(${i * 60}, 0)`}>
                {/* 원자핵 */}
                <circle
                  cx="0"
                  cy="0"
                  r="30"
                  fill="url(#gradientCation)"
                  stroke="#FCD34D"
                  strokeWidth="3"
                />
                <text
                  x="0"
                  y="-5"
                  textAnchor="middle"
                  fill="white"
                  fontSize="18"
                  fontWeight="bold"
                >
                  {cation.symbol}
                </text>
                <text
                  x="0"
                  y="12"
                  textAnchor="middle"
                  fill="#FCD34D"
                  fontSize="20"
                  fontWeight="bold"
                >
                  +
                </text>

                {/* 전자 궤도 (적음) */}
                <circle
                  cx="0"
                  cy="0"
                  r="40"
                  fill="none"
                  stroke="rgba(251, 191, 36, 0.3)"
                  strokeWidth="1"
                  strokeDasharray="2,2"
                />

                {/* 양이온 주변 전기장 */}
                <circle
                  cx="0"
                  cy="0"
                  r="50"
                  fill="none"
                  stroke="rgba(251, 191, 36, 0.2)"
                  strokeWidth="1"
                >
                  <animate
                    attributeName="r"
                    values="50;60;50"
                    dur="2s"
                    repeatCount="indefinite"
                  />
                  <animate
                    attributeName="stroke-opacity"
                    values="0.2;0.4;0.2"
                    dur="2s"
                    repeatCount="indefinite"
                  />
                </circle>
              </g>
            ))}
          </g>
        ))}

        {/* 음이온들 (비금속) - 오른쪽 */}
        {anions.map((anion, anionIdx) => (
          <g key={`anion-type-${anionIdx}`}>
            {[...Array(anion.count)].map((_, i) => {
              // 음이온들을 원형이나 격자 형태로 배치
              const totalIdx =
                anions.slice(0, anionIdx).reduce((sum, a) => sum + a.count, 0) +
                i;
              const angle = (totalIdx * 2 * Math.PI) / totalAnions;
              const radius = totalAnions > 2 ? 80 : 50;
              const centerX = 450;
              const centerY = 200;
              const x = centerX + Math.cos(angle) * radius;
              const y = centerY + Math.sin(angle) * radius;

              return (
                <g
                  key={`anion-${totalIdx}`}
                  transform={`translate(${x}, ${y})`}
                >
                  {/* 원자핵 */}
                  <circle
                    cx="0"
                    cy="0"
                    r="30"
                    fill="url(#gradientAnion)"
                    stroke="#60A5FA"
                    strokeWidth="3"
                  />
                  <text
                    x="0"
                    y="-5"
                    textAnchor="middle"
                    fill="white"
                    fontSize="16"
                    fontWeight="bold"
                  >
                    {anion.symbol}
                  </text>
                  <text
                    x="0"
                    y="12"
                    textAnchor="middle"
                    fill="#60A5FA"
                    fontSize="20"
                    fontWeight="bold"
                  >
                    −
                  </text>

                  {/* 전자 궤도 (많음) */}
                  <circle
                    cx="0"
                    cy="0"
                    r="45"
                    fill="none"
                    stroke="rgba(96, 165, 250, 0.4)"
                    strokeWidth="2"
                    strokeDasharray="3,3"
                  />

                  {/* 전자들 */}
                  {[...Array(4)].map((_, electronIdx) => {
                    const electronAngle =
                      (electronIdx * 2 * Math.PI) / 4 + animationStep * 0.05;
                    return (
                      <circle
                        key={electronIdx}
                        cx={Math.cos(electronAngle) * 45}
                        cy={Math.sin(electronAngle) * 45}
                        r="3"
                        fill="#60A5FA"
                      >
                        <animateTransform
                          attributeName="transform"
                          type="rotate"
                          from={`0 0 0`}
                          to={`360 0 0`}
                          dur="3s"
                          repeatCount="indefinite"
                        />
                      </circle>
                    );
                  })}

                  {/* 음이온 주변 전기장 */}
                  <circle
                    cx="0"
                    cy="0"
                    r="55"
                    fill="none"
                    stroke="rgba(96, 165, 250, 0.2)"
                    strokeWidth="1"
                  >
                    <animate
                      attributeName="r"
                      values="55;65;55"
                      dur="2s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="stroke-opacity"
                      values="0.2;0.4;0.2"
                      dur="2s"
                      repeatCount="indefinite"
                    />
                  </circle>
                </g>
              );
            })}
          </g>
        ))}

        {/* Gradients */}
        <defs>
          <radialGradient id="gradientCation">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#D97706" />
          </radialGradient>
          <radialGradient id="gradientAnion">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </radialGradient>
        </defs>
      </svg>

      {/* 토글 버튼 */}
      <button
        onClick={onToggleDescription}
        className="absolute top-4 right-4 bg-black/50 hover:bg-black/70 backdrop-blur-lg rounded-lg p-2 transition-colors"
        title={showDescription ? "설명 숨기기" : "설명 보기"}
      >
        {showDescription ? (
          <EyeOff className="h-5 w-5 text-white" />
        ) : (
          <Eye className="h-5 w-5 text-white" />
        )}
      </button>

      {/* 설명 */}
      {showDescription && (
        <div className="absolute bottom-4 left-4 right-4 bg-black/50 backdrop-blur-lg rounded-lg p-4">
          <div className="flex items-center gap-2 text-orange-300 font-bold mb-2">
            <Zap className="h-5 w-5" />
            이온결합 (Ionic Bond)
          </div>
          <div className="text-lg font-bold text-white mb-1">{example}</div>
          <p className="text-sm text-gray-200">{description}</p>
          <div className="mt-2 text-xs text-gray-400 space-y-1">
            {cations.map((c, i) => (
              <div key={i}>
                • {c.symbol} {c.count > 1 ? `× ${c.count}개` : ""}: 전자를 잃어
                양이온(+) 형성
              </div>
            ))}
            {anions.map((a, i) => (
              <div key={i}>
                • {a.symbol} {a.count > 1 ? `× ${a.count}개` : ""}: 전자를 얻어
                음이온(-) 형성
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// 금속결합 시각화
function MetallicBondVisualization({
  element,
  animationStep,
  example,
  description,
  showDescription,
  onToggleDescription,
}: {
  element: string;
  animationStep: number;
  example: string;
  description: string;
  showDescription: boolean;
  onToggleDescription: () => void;
}) {
  // 자유전자들의 위치 (랜덤하게 움직임)
  const freeElectrons = Array.from({ length: 15 }, (_, i) => ({
    id: i,
    x: 100 + (i % 5) * 50 + Math.sin(animationStep * 0.1 + i) * 20,
    y: 100 + Math.floor(i / 5) * 50 + Math.cos(animationStep * 0.1 + i) * 20,
  }));

  return (
    <div className="relative w-full h-[400px] bg-gradient-to-br from-gray-900 to-slate-900 rounded-xl overflow-hidden">
      <svg width="100%" height="100%" viewBox="0 0 400 400">
        {/* 자유전자 바다 표시 */}
        <rect
          x="50"
          y="50"
          width="300"
          height="300"
          fill="rgba(59, 130, 246, 0.1)"
          stroke="rgba(59, 130, 246, 0.3)"
          strokeWidth="2"
          strokeDasharray="5,5"
          rx="10"
        />

        {/* 금속 원자들 (격자 구조) */}
        {[...Array(9)].map((_, i) => {
          const row = Math.floor(i / 3);
          const col = i % 3;
          const x = 120 + col * 80;
          const y = 120 + row * 80;

          return (
            <g key={i} transform={`translate(${x}, ${y})`}>
              {/* 원자핵 */}
              <circle cx="0" cy="0" r="20" fill="url(#gradientMetal)">
                <animate
                  attributeName="r"
                  values="20;22;20"
                  dur="2s"
                  repeatCount="indefinite"
                  begin={`${i * 0.2}s`}
                />
              </circle>
              <text
                x="0"
                y="6"
                textAnchor="middle"
                fill="white"
                fontSize="14"
                fontWeight="bold"
              >
                {element}
              </text>

              {/* 양이온 표시 */}
              <text
                x="12"
                y="-8"
                textAnchor="middle"
                fill="#FCD34D"
                fontSize="12"
                fontWeight="bold"
              >
                +
              </text>

              {/* 원자 주변 장 */}
              <circle
                cx="0"
                cy="0"
                r="30"
                fill="none"
                stroke="rgba(148, 163, 184, 0.2)"
                strokeWidth="1"
              >
                <animate
                  attributeName="r"
                  values="30;35;30"
                  dur="3s"
                  repeatCount="indefinite"
                  begin={`${i * 0.3}s`}
                />
                <animate
                  attributeName="opacity"
                  values="0.2;0.4;0.2"
                  dur="3s"
                  repeatCount="indefinite"
                  begin={`${i * 0.3}s`}
                />
              </circle>
            </g>
          );
        })}

        {/* 자유전자들 (움직이는 전자 바다) */}
        {freeElectrons.map((electron) => (
          <g key={electron.id}>
            <circle cx={electron.x} cy={electron.y} r="5" fill="#60A5FA">
              <animate
                attributeName="opacity"
                values="0.6;1;0.6"
                dur="1.5s"
                repeatCount="indefinite"
                begin={`${electron.id * 0.1}s`}
              />
            </circle>
            <circle
              cx={electron.x}
              cy={electron.y}
              r="10"
              fill="none"
              stroke="#60A5FA"
              strokeWidth="1"
            >
              <animate
                attributeName="r"
                values="10;15;10"
                dur="1.5s"
                repeatCount="indefinite"
                begin={`${electron.id * 0.1}s`}
              />
              <animate
                attributeName="opacity"
                values="0.4;0;0.4"
                dur="1.5s"
                repeatCount="indefinite"
                begin={`${electron.id * 0.1}s`}
              />
            </circle>
          </g>
        ))}

        {/* 전자 흐름 표시 */}
        <path
          d="M 80 200 Q 200 150 320 200 Q 200 250 80 200"
          fill="none"
          stroke="rgba(96, 165, 250, 0.4)"
          strokeWidth="2"
          strokeDasharray="8,8"
        >
          <animate
            attributeName="stroke-dashoffset"
            from="0"
            to="16"
            dur="1s"
            repeatCount="indefinite"
          />
        </path>

        {/* Gradients */}
        <defs>
          <radialGradient id="gradientMetal">
            <stop offset="0%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#64748B" />
          </radialGradient>
        </defs>
      </svg>

      {/* 토글 버튼 */}
      <button
        onClick={onToggleDescription}
        className="absolute top-4 right-4 bg-black/50 hover:bg-black/70 backdrop-blur-lg rounded-lg p-2 transition-colors"
        title={showDescription ? "설명 숨기기" : "설명 보기"}
      >
        {showDescription ? (
          <EyeOff className="h-5 w-5 text-white" />
        ) : (
          <Eye className="h-5 w-5 text-white" />
        )}
      </button>

      {/* 설명 */}
      {showDescription && (
        <div className="absolute bottom-4 left-4 right-4 bg-black/50 backdrop-blur-lg rounded-lg p-4">
          <div className="flex items-center gap-2 text-gray-300 font-bold mb-2">
            <Layers className="h-5 w-5" />
            금속결합 (Metallic Bond)
          </div>
          <div className="text-lg font-bold text-white mb-1">{example}</div>
          <p className="text-sm text-gray-200">{description}</p>
          <div className="mt-2 text-xs text-gray-400">
            금속 원자들이{" "}
            <span className="text-blue-300 font-bold">자유전자</span>를 공유하며
            전기 전도성과 연성을 갖습니다.
          </div>
        </div>
      )}
    </div>
  );
}

// 다원자 분자 시각화 (H₂O, NH₃, CH₄ 등)
function MultiAtomVisualization({
  elements,
  bondType,
  animationStep,
}: {
  elements: string[];
  bondType: "covalent" | "ionic" | "metallic";
  animationStep: number;
}) {
  // 분자 구조 결정
  const getMoleculeLayout = () => {
    const centerElement = elements[0];
    const surroundingElements = elements.slice(1);

    // 중심 원자 위치
    const centerX = 200;
    const centerY = 200;

    // 주변 원자 위치 계산
    const positions = surroundingElements.map((_, idx) => {
      const angle = (idx * 360) / surroundingElements.length;
      const distance = 80;
      return {
        x: centerX + distance * Math.cos((angle * Math.PI) / 180),
        y: centerY + distance * Math.sin((angle * Math.PI) / 180),
        angle: angle,
      };
    });

    return { centerElement, centerX, centerY, surroundingElements, positions };
  };

  const layout = getMoleculeLayout();
  const angle1 = (animationStep * 3.6 * Math.PI) / 180;

  // 분자 이름 결정
  const getMoleculeName = () => {
    const formula = elements.join("");
    if (formula === "HHO" || formula === "HOH") return "물 (H₂O)";
    if (
      formula === "NHH H" ||
      (elements.filter((e) => e === "H").length === 3 && elements.includes("N"))
    )
      return "암모니아 (NH₃)";
    if (
      elements.filter((e) => e === "H").length === 4 &&
      elements.includes("C")
    )
      return "메테인 (CH₄)";
    if (formula === "COO") return "이산화탄소 (CO₂)";
    return `${elements.join("-")} 분자`;
  };

  const getElementColor = (symbol: string) => {
    const colors: Record<string, string> = {
      H: "#60A5FA", // 파란색
      O: "#EF4444", // 빨간색
      N: "#8B5CF6", // 보라색
      C: "#10B981", // 초록색
      Cl: "#F59E0B", // 주황색
      F: "#EC4899", // 분홍색
      S: "#F59E0B", // 황색
      P: "#A855F7", // 자주색
    };
    return colors[symbol] || "#64B5F6";
  };

  return (
    <div className="relative w-full h-[400px] bg-gradient-to-br from-indigo-950 to-purple-950 rounded-xl overflow-hidden">
      <svg width="100%" height="100%" viewBox="0 0 400 400">
        {/* 결합선들 */}
        {layout.positions.map((pos, idx) => (
          <g key={`bond-${idx}`}>
            <line
              x1={layout.centerX}
              y1={layout.centerY}
              x2={pos.x}
              y2={pos.y}
              stroke="rgba(252, 211, 77, 0.6)"
              strokeWidth="4"
            >
              <animate
                attributeName="stroke-width"
                values="4;6;4"
                dur="2s"
                repeatCount="indefinite"
                begin={`${idx * 0.2}s`}
              />
            </line>

            {/* 공유 전자 */}
            <circle
              cx={(layout.centerX + pos.x) / 2}
              cy={(layout.centerY + pos.y) / 2}
              r="5"
              fill="#FCD34D"
            >
              <animate
                attributeName="cx"
                values={`${(layout.centerX + pos.x) / 2 - 10};${
                  (layout.centerX + pos.x) / 2 + 10
                };${(layout.centerX + pos.x) / 2 - 10}`}
                dur="2s"
                repeatCount="indefinite"
                begin={`${idx * 0.3}s`}
              />
              <animate
                attributeName="opacity"
                values="0.6;1;0.6"
                dur="2s"
                repeatCount="indefinite"
              />
            </circle>
          </g>
        ))}

        {/* 중심 원자 */}
        <g transform={`translate(${layout.centerX}, ${layout.centerY})`}>
          {/* 전자 궤도 */}
          <circle
            cx="0"
            cy="0"
            r="50"
            fill="none"
            stroke="rgba(255, 255, 255, 0.2)"
            strokeWidth="1"
            strokeDasharray="3,3"
          />

          {/* 원자핵 */}
          <circle
            cx="0"
            cy="0"
            r="30"
            fill={getElementColor(layout.centerElement)}
          >
            <animate
              attributeName="r"
              values="30;32;30"
              dur="2s"
              repeatCount="indefinite"
            />
          </circle>
          <text
            x="0"
            y="10"
            textAnchor="middle"
            fill="white"
            fontSize="24"
            fontWeight="bold"
          >
            {layout.centerElement}
          </text>

          {/* 전자 */}
          <circle
            cx={50 * Math.cos(angle1)}
            cy={50 * Math.sin(angle1)}
            r="5"
            fill="#60A5FA"
          >
            <animate
              attributeName="opacity"
              values="1;0.5;1"
              dur="1s"
              repeatCount="indefinite"
            />
          </circle>
        </g>

        {/* 주변 원자들 */}
        {layout.positions.map((pos, idx) => {
          const element = layout.surroundingElements[idx];
          const angle = (animationStep * 3.6 * Math.PI) / 180 + idx;

          return (
            <g key={`atom-${idx}`} transform={`translate(${pos.x}, ${pos.y})`}>
              {/* 전자 궤도 */}
              <circle
                cx="0"
                cy="0"
                r="35"
                fill="none"
                stroke="rgba(255, 255, 255, 0.2)"
                strokeWidth="1"
                strokeDasharray="2,2"
              />

              {/* 원자핵 */}
              <circle cx="0" cy="0" r="20" fill={getElementColor(element)}>
                <animate
                  attributeName="r"
                  values="20;22;20"
                  dur="2s"
                  repeatCount="indefinite"
                  begin={`${idx * 0.2}s`}
                />
              </circle>
              <text
                x="0"
                y="7"
                textAnchor="middle"
                fill="white"
                fontSize="16"
                fontWeight="bold"
              >
                {element}
              </text>

              {/* 전자 */}
              <circle
                cx={35 * Math.cos(angle)}
                cy={35 * Math.sin(angle)}
                r="4"
                fill="#60A5FA"
              >
                <animate
                  attributeName="opacity"
                  values="0.6;1;0.6"
                  dur="1.5s"
                  repeatCount="indefinite"
                  begin={`${idx * 0.25}s`}
                />
              </circle>
            </g>
          );
        })}

        {/* Gradients */}
        <defs>
          <radialGradient id="gradientMulti1">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#6366F1" />
          </radialGradient>
        </defs>
      </svg>

      {/* 설명 */}
      <div className="absolute bottom-4 left-4 right-4 bg-black/50 backdrop-blur-lg rounded-lg p-4">
        <div className="flex items-center gap-2 text-purple-300 font-bold mb-2">
          <Atom className="h-5 w-5" />
          다원자 분자
        </div>
        <p className="text-sm text-gray-200">
          <span className="text-purple-300 font-bold">{getMoleculeName()}</span>{" "}
          - {layout.surroundingElements.length}개의 원자가{" "}
          <span className="text-yellow-300 font-bold">공유결합</span>으로
          연결되어 있습니다.
        </p>
        <div className="mt-2 text-xs text-gray-400">
          구성 원소:{" "}
          {elements.map((e, i) => (
            <span key={i} className="text-white font-semibold">
              {e}
              {i < elements.length - 1 ? ", " : ""}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
