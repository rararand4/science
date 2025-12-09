import React, { useState, useEffect } from "react";
import {
  ChevronLeft,
  Atom,
  Zap,
  Link,
  Info,
  TrendingUp,
  Layers,
} from "lucide-react";
import {
  extendedElements,
  categoryDescriptions,
  bondingTypeDescriptions,
  ExtendedElement,
} from "../utils/extendedElementData";
import { BondingVisualizer } from "../components/BondingVisualizer";

interface Props {
  onBack: () => void;
}

type ViewMode = "table" | "bonding" | "compare";

export function PeriodicTablePage({ onBack }: Props) {
  const [selectedElement, setSelectedElement] =
    useState<ExtendedElement | null>(null);
  const [compareElement, setCompareElement] = useState<ExtendedElement | null>(
    null
  );
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [filterCategory, setFilterCategory] = useState<
    ExtendedElement["category"] | "all"
  >("all");

  const handleElementClick = (element: ExtendedElement) => {
    if (viewMode === "compare" && selectedElement) {
      setCompareElement(element);
    } else if (viewMode === "bonding") {
      // 결합 모드에서는 단일 원소 선택
      setSelectedElement(element);
    } else {
      setSelectedElement(element);
      setCompareElement(null);
    }
  };

  const getGridPosition = (element: ExtendedElement) => {
    return {
      gridRow: element.period,
      gridColumn: element.group,
    };
  };

  const filteredElements =
    filterCategory === "all"
      ? extendedElements
      : extendedElements.filter((el) => el.category === filterCategory);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-indigo-900 text-white">
      {/* Header */}
      <div className="bg-black/30 backdrop-blur-lg border-b border-white/10">
        <div className="max-w-[1800px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={onBack}
                className="p-2 hover:bg-white/10 rounded-lg transition-all"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg">
                  <Atom className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold">주기율표 탐색기</h1>
                  <p className="text-sm text-gray-300">
                    원소의 특성과 화학결합을 탐구해보세요
                  </p>
                </div>
              </div>
            </div>

            {/* View Mode Selector */}
            <div className="flex gap-2">
              <button
                onClick={() => setViewMode("table")}
                className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-2 ${
                  viewMode === "table"
                    ? "bg-purple-600 text-white"
                    : "bg-white/10 text-gray-300 hover:bg-white/20"
                }`}
              >
                <Layers className="h-4 w-4" />
                주기율표
              </button>
              <button
                onClick={() => setViewMode("bonding")}
                className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-2 ${
                  viewMode === "bonding"
                    ? "bg-purple-600 text-white"
                    : "bg-white/10 text-gray-300 hover:bg-white/20"
                }`}
              >
                <Link className="h-4 w-4" />
                결합 탐색
              </button>
              <button
                onClick={() => setViewMode("compare")}
                className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-2 ${
                  viewMode === "compare"
                    ? "bg-purple-600 text-white"
                    : "bg-white/10 text-gray-300 hover:bg-white/20"
                }`}
              >
                <TrendingUp className="h-4 w-4" />
                원소 비교
              </button>
            </div>
          </div>

          {/* Category Filter */}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={() => setFilterCategory("all")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                filterCategory === "all"
                  ? "bg-white text-purple-900"
                  : "bg-white/10 hover:bg-white/20"
              }`}
            >
              전체
            </button>
            <button
              onClick={() => setFilterCategory("alkali-metal")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                filterCategory === "alkali-metal"
                  ? "bg-orange-500 text-white"
                  : "bg-orange-500/30 hover:bg-orange-500/50"
              }`}
            >
              알칼리 금속
            </button>
            <button
              onClick={() => setFilterCategory("alkaline-earth-metal")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                filterCategory === "alkaline-earth-metal"
                  ? "bg-yellow-500 text-white"
                  : "bg-yellow-500/30 hover:bg-yellow-500/50"
              }`}
            >
              알칼리 토금속
            </button>
            <button
              onClick={() => setFilterCategory("transition-metal")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                filterCategory === "transition-metal"
                  ? "bg-blue-500 text-white"
                  : "bg-blue-500/30 hover:bg-blue-500/50"
              }`}
            >
              전이 금속
            </button>
            <button
              onClick={() => setFilterCategory("nonmetal")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                filterCategory === "nonmetal"
                  ? "bg-red-500 text-white"
                  : "bg-red-500/30 hover:bg-red-500/50"
              }`}
            >
              비금속
            </button>
            <button
              onClick={() => setFilterCategory("halogen")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                filterCategory === "halogen"
                  ? "bg-purple-500 text-white"
                  : "bg-purple-500/30 hover:bg-purple-500/50"
              }`}
            >
              할로겐
            </button>
            <button
              onClick={() => setFilterCategory("noble-gas")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                filterCategory === "noble-gas"
                  ? "bg-cyan-500 text-white"
                  : "bg-cyan-500/30 hover:bg-cyan-500/50"
              }`}
            >
              비활성 기체
            </button>
            <button
              onClick={() => setFilterCategory("metalloid")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                filterCategory === "metalloid"
                  ? "bg-green-500 text-white"
                  : "bg-green-500/30 hover:bg-green-500/50"
              }`}
            >
              준금속
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-[1800px] mx-auto px-6 py-8">
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Periodic Table */}
          <div className="xl:col-span-2">
            <div className="bg-white/5 backdrop-blur-lg rounded-xl border border-white/10 p-6">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Atom className="h-5 w-5 text-purple-400" />
                주기율표
              </h2>

              {/* Periodic Table Grid */}
              <div
                className="grid gap-1"
                style={{
                  gridTemplateColumns: "repeat(18, minmax(0, 1fr))",
                  gridTemplateRows: "repeat(7, minmax(0, 1fr))",
                }}
              >
                {filteredElements.map((element) => {
                  const position = getGridPosition(element);
                  const isSelected = selectedElement?.symbol === element.symbol;
                  const isCompare = compareElement?.symbol === element.symbol;

                  return (
                    <button
                      key={element.symbol}
                      onClick={() => handleElementClick(element)}
                      className={`relative p-2 rounded-lg transition-all transform hover:scale-105 hover:z-10 ${
                        isSelected
                          ? "ring-4 ring-yellow-400 scale-105 z-10"
                          : isCompare
                          ? "ring-4 ring-green-400 scale-105 z-10"
                          : "hover:ring-2 hover:ring-white/50"
                      }`}
                      style={{
                        ...position,
                        backgroundColor: element.color,
                        opacity:
                          filterCategory === "all" ||
                          filterCategory === element.category
                            ? 1
                            : 0.3,
                      }}
                    >
                      <div className="text-[10px] font-bold text-white/80">
                        {element.atomicNumber}
                      </div>
                      <div className="text-lg font-black text-white">
                        {element.symbol}
                      </div>
                      <div className="text-[9px] text-white/90 font-medium truncate">
                        {element.name}
                      </div>
                      <div className="text-[8px] text-white/70">
                        {element.atomicMass.toFixed(2)}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-2">
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: "#FFB74D" }}
                  />
                  <span className="text-xs">알칼리 금속</span>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: "#FFD54F" }}
                  />
                  <span className="text-xs">알칼리 토금속</span>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: "#64B5F6" }}
                  />
                  <span className="text-xs">전이 금속</span>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: "#FF6B6B" }}
                  />
                  <span className="text-xs">비금속</span>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: "#AB47BC" }}
                  />
                  <span className="text-xs">할로겐</span>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: "#C0E8FF" }}
                  />
                  <span className="text-xs">비활성 기체</span>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: "#81C784" }}
                  />
                  <span className="text-xs">준금속</span>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: "#90A4AE" }}
                  />
                  <span className="text-xs">전이후 금속</span>
                </div>
              </div>
            </div>
          </div>

          {/* Element Detail Panel */}
          <div className="xl:col-span-1">
            {viewMode === "table" && selectedElement && (
              <ElementDetailPanel element={selectedElement} />
            )}
            {viewMode === "bonding" && selectedElement && (
              <BondingInfoPanel element={selectedElement} />
            )}
            {viewMode === "compare" && selectedElement && (
              <ComparePanel
                element1={selectedElement}
                element2={compareElement}
              />
            )}
            {!selectedElement && viewMode === "table" && (
              <div className="bg-white/5 backdrop-blur-lg rounded-xl border border-white/10 p-6 text-center">
                <Info className="h-12 w-12 text-purple-400 mx-auto mb-4" />
                <p className="text-gray-300">
                  원소를 선택하여 자세한 정보를 확인하세요
                </p>
              </div>
            )}
            {!selectedElement && viewMode === "bonding" && (
              <div className="bg-white/5 backdrop-blur-lg rounded-xl border border-white/10 p-6 text-center">
                <Link className="h-12 w-12 text-purple-400 mx-auto mb-4" />
                <p className="text-gray-300 mb-2">
                  원소를 선택하여 대표적인 화학결합을 확인하세요
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Element Detail Panel Component
function ElementDetailPanel({ element }: { element: ExtendedElement }) {
  return (
    <div className="bg-white/5 backdrop-blur-lg rounded-xl border border-white/10 p-6 space-y-4">
      <div className="text-center">
        <div
          className="w-24 h-24 mx-auto rounded-2xl flex flex-col items-center justify-center mb-4"
          style={{ backgroundColor: element.color }}
        >
          <div className="text-sm font-bold text-white/80">
            {element.atomicNumber}
          </div>
          <div className="text-4xl font-black text-white">{element.symbol}</div>
        </div>
        <h3 className="text-2xl font-bold">{element.name}</h3>
        <p className="text-gray-300">{element.atomicMass.toFixed(3)} u</p>
      </div>

      <div className="space-y-3 pt-4 border-t border-white/10">
        <div className="flex justify-between">
          <span className="text-gray-400">원자 번호:</span>
          <span className="font-bold">{element.atomicNumber}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">주기:</span>
          <span className="font-bold">{element.period}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">족:</span>
          <span className="font-bold">{element.group}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">블록:</span>
          <span className="font-bold uppercase">{element.block}-block</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">카테고리:</span>
          <span className="font-bold text-sm">
            {categoryDescriptions[element.category]}
          </span>
        </div>
      </div>

      <div className="space-y-3 pt-4 border-t border-white/10">
        <div className="flex justify-between">
          <span className="text-gray-400">전기음성도:</span>
          <span className="font-bold">
            {element.electronegativity ?? "N/A"}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">이온화 에너지:</span>
          <span className="font-bold">{element.ionizationEnergy} eV</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">전자 친화도:</span>
          <span className="font-bold">
            {element.electronAffinity ?? "N/A"} eV
          </span>
        </div>
        <div className="flex justify-between items-start">
          <span className="text-gray-400">산화수:</span>
          <span className="font-bold">
            {element.oxidationStates.join(", ")}
          </span>
        </div>
      </div>

      <div className="pt-4 border-t border-white/10">
        <div className="text-sm text-gray-400 mb-2">결합 유형:</div>
        <div className="flex flex-wrap gap-2">
          {element.bondingTypes.map((type) => (
            <span
              key={type}
              className="px-3 py-1 bg-purple-500/30 rounded-full text-xs font-semibold"
            >
              {type === "covalent"
                ? "공유결합"
                : type === "ionic"
                ? "이온결합"
                : "금속결합"}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// Bonding Info Panel Component - 단일 원소의 결합 정보 표시
function BondingInfoPanel({ element }: { element: ExtendedElement }) {
  const [selectedBondType, setSelectedBondType] = useState<
    "covalent" | "ionic" | "metallic"
  >(element.bondingTypes[0]);
  const [selectedCompound, setSelectedCompound] = useState<string | null>(null);

  // BondingVisualizer의 elementBondingInfo와 동기화된 데이터
  const getAllCompounds = (): Array<{
    bondType: "covalent" | "ionic" | "metallic";
    compounds: Array<{
      formula: string;
      name: string;
    }>;
  }> => {
    const symbol = element.symbol;

    // 각 원소별 화합물 매핑 (BondingVisualizer와 동일)
    type CompoundData = Array<{
      bondType: "covalent" | "ionic" | "metallic";
      compounds: Array<{
        formula: string;
        name: string;
      }>;
    }>;

    const compoundMap: Record<string, CompoundData> = {
      Li: [
        {
          bondType: "metallic",
          compounds: [{ formula: "Li(s)", name: "리튬 금속" }],
        },
        {
          bondType: "ionic",
          compounds: [
            { formula: "LiF", name: "플루오르화 리튬" },
            { formula: "LiCl", name: "염화리튬" },
            { formula: "Li₂O", name: "산화리튬" },
          ],
        },
        {
          bondType: "covalent",
          compounds: [{ formula: "n-BuLi", name: "부틸리튬 (유기금속)" }],
        },
      ],
      Na: [
        {
          bondType: "metallic",
          compounds: [{ formula: "Na(s)", name: "나트륨 금속" }],
        },
        {
          bondType: "ionic",
          compounds: [
            { formula: "NaCl", name: "염화나트륨 (식염)" },
            { formula: "NaOH", name: "수산화나트륨" },
            { formula: "Na₂CO₃", name: "탄산나트륨" },
          ],
        },
      ],
      K: [
        {
          bondType: "metallic",
          compounds: [{ formula: "K(s)", name: "칼륨 금속" }],
        },
        {
          bondType: "ionic",
          compounds: [
            { formula: "KCl", name: "염화칼륨" },
            { formula: "KNO₃", name: "질산칼륨" },
          ],
        },
      ],
      Mg: [
        {
          bondType: "metallic",
          compounds: [{ formula: "Mg(s)", name: "마그네슘 금속" }],
        },
        {
          bondType: "ionic",
          compounds: [
            { formula: "MgO", name: "산화마그네슘" },
            { formula: "MgCl₂", name: "염화마그네슘" },
          ],
        },
        {
          bondType: "covalent",
          compounds: [{ formula: "MgH₂", name: "수소화마그네슘" }],
        },
      ],
      Ca: [
        {
          bondType: "metallic",
          compounds: [{ formula: "Ca(s)", name: "칼슘 금속" }],
        },
        {
          bondType: "ionic",
          compounds: [
            { formula: "CaCl₂", name: "염화칼슘" },
            { formula: "CaCO₃", name: "탄산칼슘 (석회석)" },
            { formula: "CaO", name: "산화칼슘 (생석회)" },
          ],
        },
      ],
      Fe: [
        {
          bondType: "metallic",
          compounds: [{ formula: "Fe(s)", name: "철 금속" }],
        },
        {
          bondType: "ionic",
          compounds: [
            { formula: "FeCl₂", name: "염화철(II)" },
            { formula: "FeCl₃", name: "염화철(III)" },
            { formula: "FeO", name: "산화철(II)" },
            { formula: "Fe₂O₃", name: "산화철(III) - 녹" },
          ],
        },
        {
          bondType: "covalent",
          compounds: [{ formula: "Fe(CO)₅", name: "펜타카보닐철 (배위결합)" }],
        },
      ],
      Cu: [
        {
          bondType: "metallic",
          compounds: [{ formula: "Cu(s)", name: "구리 금속" }],
        },
        {
          bondType: "ionic",
          compounds: [
            { formula: "CuCl₂", name: "염화구리(II)" },
            { formula: "CuO", name: "산화구리(II)" },
            { formula: "CuSO₄", name: "황산구리(II) - 청색 결정" },
          ],
        },
        {
          bondType: "covalent",
          compounds: [{ formula: "Cu(NH₃)₄²⁺", name: "테트라암민구리" }],
        },
      ],
      Zn: [
        {
          bondType: "metallic",
          compounds: [{ formula: "Zn(s)", name: "아연 금속" }],
        },
        {
          bondType: "ionic",
          compounds: [
            { formula: "ZnCl₂", name: "염화아연" },
            { formula: "ZnO", name: "산화아연" },
            { formula: "ZnSO₄", name: "황산아연" },
          ],
        },
        {
          bondType: "covalent",
          compounds: [{ formula: "ZnEt₂", name: "디에틸아연 (유기금속)" }],
        },
      ],
      Al: [
        {
          bondType: "metallic",
          compounds: [{ formula: "Al(s)", name: "알루미늄 금속" }],
        },
        {
          bondType: "ionic",
          compounds: [
            { formula: "AlCl₃", name: "염화알루미늄" },
            { formula: "Al₂O₃", name: "산화알루미늄 (강옥)" },
          ],
        },
        {
          bondType: "covalent",
          compounds: [{ formula: "AlH₃", name: "수소화알루미늄" }],
        },
      ],
      // 비금속 원소들
      H: [
        {
          bondType: "covalent",
          compounds: [
            { formula: "H₂", name: "수소 분자" },
            { formula: "H₂O", name: "물" },
          ],
        },
        {
          bondType: "ionic",
          compounds: [{ formula: "HCl", name: "염화수소" }],
        },
      ],
      C: [
        {
          bondType: "covalent",
          compounds: [
            { formula: "CH₄", name: "메테인" },
            { formula: "CO₂", name: "이산화탄소" },
            { formula: "C₆H₆", name: "벤젠" },
          ],
        },
      ],
      N: [
        {
          bondType: "covalent",
          compounds: [
            { formula: "N₂", name: "질소 분자" },
            { formula: "NH₃", name: "암모니아" },
          ],
        },
        {
          bondType: "ionic",
          compounds: [{ formula: "NH₄Cl", name: "염화암모늄" }],
        },
      ],
      O: [
        {
          bondType: "covalent",
          compounds: [
            { formula: "O₂", name: "산소 분자" },
            { formula: "H₂O", name: "물" },
            { formula: "CO₂", name: "이산화탄소" },
          ],
        },
      ],
      F: [
        {
          bondType: "covalent",
          compounds: [
            { formula: "F₂", name: "플루오린 분자" },
            { formula: "HF", name: "플루오르화수소" },
          ],
        },
        {
          bondType: "ionic",
          compounds: [{ formula: "NaF", name: "플루오르화나트륨" }],
        },
      ],
      Cl: [
        {
          bondType: "covalent",
          compounds: [
            { formula: "Cl₂", name: "염소 분자" },
            { formula: "HCl", name: "염화수소" },
          ],
        },
        {
          bondType: "ionic",
          compounds: [{ formula: "NaCl", name: "염화나트륨 (식염)" }],
        },
      ],
      S: [
        {
          bondType: "covalent",
          compounds: [
            { formula: "S₈", name: "황 고리" },
            { formula: "H₂S", name: "황화수소" },
          ],
        },
        {
          bondType: "ionic",
          compounds: [{ formula: "Na₂S", name: "황화나트륨" }],
        },
      ],
      P: [
        {
          bondType: "covalent",
          compounds: [
            { formula: "P₄", name: "백린" },
            { formula: "PH₃", name: "포스핀" },
          ],
        },
        {
          bondType: "ionic",
          compounds: [{ formula: "Na₃P", name: "인화나트륨" }],
        },
      ],
    };

    const result = compoundMap[symbol] || [
      {
        bondType: "covalent" as const,
        compounds:
          element.commonBonds?.map((bond) => ({
            formula: bond,
            name: bond,
          })) || [],
      },
    ];

    return result;
  };

  const allCompounds = getAllCompounds();
  const currentCompounds =
    allCompounds.find((b) => b.bondType === selectedBondType)?.compounds || [];

  // 결합 타입이 변경되면 해당 타입의 첫 번째 화합물을 자동 선택
  useEffect(() => {
    if (currentCompounds.length > 0) {
      setSelectedCompound(currentCompounds[0].formula);
    }
  }, [selectedBondType]);

  return (
    <div className="bg-white/5 backdrop-blur-lg rounded-xl border border-white/10 p-6 space-y-4">
      <div>
        <div className="flex items-center gap-3 mb-4">
          <div
            className={`w-12 h-12 rounded-lg flex items-center justify-center text-lg font-bold ${element.color}`}
          >
            {element.symbol}
          </div>
          <div>
            <h3 className="font-bold text-xl">{element.name}</h3>
            <p className="text-sm text-gray-400">{element.symbol}</p>
          </div>
        </div>
      </div>

      {element.bondingTypes.length > 1 && (
        <div>
          <h4 className="font-semibold text-purple-300 mb-2">결합 유형 선택</h4>
          <div className="flex flex-wrap gap-2">
            {element.bondingTypes.map((bondType) => (
              <button
                key={bondType}
                onClick={() => setSelectedBondType(bondType)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-all ${
                  selectedBondType === bondType
                    ? "bg-purple-600 text-white"
                    : "bg-white/10 text-gray-300 hover:bg-white/20"
                }`}
              >
                {bondType === "covalent" && (
                  <Link className="h-4 w-4 text-yellow-400" />
                )}
                {bondType === "ionic" && (
                  <Zap className="h-4 w-4 text-orange-400" />
                )}
                {bondType === "metallic" && (
                  <Layers className="h-4 w-4 text-gray-400" />
                )}
                <span>
                  {bondType === "covalent" && "공유결합"}
                  {bondType === "ionic" && "이온결합"}
                  {bondType === "metallic" && "금속결합"}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {currentCompounds.length > 0 && (
        <div>
          <h4 className="font-semibold text-purple-300 mb-2">
            {selectedBondType === "covalent" && "공유결합 화합물"}
            {selectedBondType === "ionic" && "이온결합 화합물"}
            {selectedBondType === "metallic" && "금속 결정"}
          </h4>
          <div className="space-y-1 text-sm text-gray-300">
            {currentCompounds.map((compound, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedCompound(compound.formula)}
                className={`w-full text-left rounded p-2 transition-colors ${
                  selectedCompound === compound.formula
                    ? "bg-purple-500/30 ring-2 ring-purple-400"
                    : "bg-white/5 hover:bg-white/10"
                }`}
              >
                <div className="font-medium">{compound.formula}</div>
                <div className="text-xs text-gray-400">{compound.name}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="pt-4 border-t border-white/10">
        <BondingVisualizer
          element={element.symbol}
          bondType={selectedBondType}
          selectedExample={selectedCompound || undefined}
        />
      </div>
    </div>
  );
}

// Compare Panel Component
function ComparePanel({
  element1,
  element2,
}: {
  element1: ExtendedElement;
  element2: ExtendedElement | null;
}) {
  if (!element2) {
    return (
      <div className="bg-white/5 backdrop-blur-lg rounded-xl border border-white/10 p-6">
        <div className="flex items-center gap-3 mb-4">
          <TrendingUp className="h-6 w-6 text-purple-400" />
          <h3 className="text-xl font-bold">원소 비교</h3>
        </div>
        <div
          className="p-4 rounded-lg text-center mb-4"
          style={{ backgroundColor: element1.color }}
        >
          <div className="text-2xl font-black text-white">
            {element1.symbol}
          </div>
          <div className="text-sm text-white/90">{element1.name}</div>
        </div>
        <div className="text-center text-gray-300">
          비교할 두 번째 원소를 선택하세요
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/5 backdrop-blur-lg rounded-xl border border-white/10 p-6 space-y-4">
      <div className="flex items-center gap-3 mb-4">
        <TrendingUp className="h-6 w-6 text-purple-400" />
        <h3 className="text-xl font-bold">원소 비교</h3>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div
          className="p-3 rounded-lg text-center"
          style={{ backgroundColor: element1.color }}
        >
          <div className="text-2xl font-black text-white">
            {element1.symbol}
          </div>
          <div className="text-xs text-white/90">{element1.name}</div>
        </div>
        <div
          className="p-3 rounded-lg text-center"
          style={{ backgroundColor: element2.color }}
        >
          <div className="text-2xl font-black text-white">
            {element2.symbol}
          </div>
          <div className="text-xs text-white/90">{element2.name}</div>
        </div>
      </div>

      <div className="space-y-3 text-sm">
        <div className="bg-white/5 p-3 rounded-lg">
          <div className="text-gray-400 mb-2">원자 질량</div>
          <div className="grid grid-cols-2 gap-2">
            <div className="font-bold">{element1.atomicMass.toFixed(3)} u</div>
            <div className="font-bold">{element2.atomicMass.toFixed(3)} u</div>
          </div>
        </div>

        <div className="bg-white/5 p-3 rounded-lg">
          <div className="text-gray-400 mb-2">전기음성도</div>
          <div className="grid grid-cols-2 gap-2">
            <div className="font-bold">
              {element1.electronegativity ?? "N/A"}
            </div>
            <div className="font-bold">
              {element2.electronegativity ?? "N/A"}
            </div>
          </div>
        </div>

        <div className="bg-white/5 p-3 rounded-lg">
          <div className="text-gray-400 mb-2">이온화 에너지</div>
          <div className="grid grid-cols-2 gap-2">
            <div className="font-bold">{element1.ionizationEnergy} eV</div>
            <div className="font-bold">{element2.ionizationEnergy} eV</div>
          </div>
        </div>

        <div className="bg-white/5 p-3 rounded-lg">
          <div className="text-gray-400 mb-2">결합 유형</div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              {element1.bondingTypes.map((t) => (
                <div
                  key={t}
                  className="bg-purple-500/30 px-2 py-1 rounded mb-1"
                >
                  {t === "covalent" ? "공유" : t === "ionic" ? "이온" : "금속"}
                </div>
              ))}
            </div>
            <div>
              {element2.bondingTypes.map((t) => (
                <div
                  key={t}
                  className="bg-purple-500/30 px-2 py-1 rounded mb-1"
                >
                  {t === "covalent" ? "공유" : t === "ionic" ? "이온" : "금속"}
                </div>
              ))}
            </div>
          </div>
        </div>

        {element1.electronegativity && element2.electronegativity && (
          <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 p-3 rounded-lg border border-purple-500/30">
            <div className="font-bold text-yellow-300 mb-1 text-xs">
              전기음성도 차이
            </div>
            <div className="text-xl font-black text-white">
              {Math.abs(
                element1.electronegativity - element2.electronegativity
              ).toFixed(2)}
            </div>
            <div className="text-xs text-gray-300 mt-1">
              {Math.abs(
                element1.electronegativity - element2.electronegativity
              ) > 1.7
                ? "→ 이온결합 형성 가능성 높음"
                : Math.abs(
                    element1.electronegativity - element2.electronegativity
                  ) > 0.5
                ? "→ 극성 공유결합 형성"
                : "→ 무극성 공유결합 형성"}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
