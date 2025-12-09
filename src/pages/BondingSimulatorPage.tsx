import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from "react";
import { ChevronLeft, Trash2, Undo2, Link } from "lucide-react";
import { AtomPalette } from "../components/AtomPalette";
import { DraggableAtom } from "../components/DraggableAtom";
import { Element } from "../types/Element";
import { findElementBySymbol } from "../utils/elementUtils";

interface BondingSimulatorPageProps {
  onBack: () => void;
}

interface Electron {
  id: number;
  x: number; // Position relative to atom's center
  y: number; // Position relative to atom's center
  isShared: boolean; // Is this electron part of a shared bond?
  bondId?: number; // The ID of the bond this electron belongs to
  initialX?: number;
  initialY?: number;
}

interface Bond {
  id: number;
  atom1Id: number;
  atom2Id: number;
  electronPairs: Array<{ electron1Id: number; electron2Id: number }>; // Tracks actual electron pairs
  type: "single" | "double" | "triple";
  midpointX: number; // For rendering shared electrons
  midpointY: number; // For rendering shared electrons
  lineX1: number; // Visual start X for line
  lineY1: number; // Visual start Y for line
  lineX2: number; // Visual end X for line
  lineY2: number; // Visual end Y for line
}

interface WorkspaceAtom {
  id: number;
  element: Element;
  x: number; // Position relative to workspace
  y: number; // Position relative to workspace
  electrons: Electron[];
  octetStatus?: "satisfied" | "deficient" | "exceeded"; // Octet rule status
}

interface Molecule {
  id: number;
  atomIds: number[];
  formula: string;
  isStable: boolean;
}

// Distance calculation helper
const getDistance = (
  p1: { x: number; y: number },
  p2: { x: number; y: number }
) => {
  return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
};

// This function generates initial positions for electrons around an atom's center (Lewis dot style)
const getInitialElectronPositions = (valenceElectrons: number): Electron[] => {
  const positions: Electron[] = [];
  const atomCenterOffset = 32; // Center of atom's div (w-16 h-16 means 64x64)
  const R_spread = 24; // Radius from atomCenter for general dot placement
  const R_pair_offset = 5; // Offset for paired dots from cardinal direction
  const dotRadius = 3; // Electron dot radius

  // Define 4 cardinal positions relative to the top-left of the atom div
  const cardinalPositions = [
    { x: atomCenterOffset, y: atomCenterOffset - R_spread }, // Top
    { x: atomCenterOffset + R_spread, y: atomCenterOffset }, // Right
    { x: atomCenterOffset, y: atomCenterOffset + R_spread }, // Bottom
    { x: atomCenterOffset - R_spread, y: atomCenterOffset }, // Left
  ];

  for (let i = 0; i < valenceElectrons; i++) {
    const sideIndex = i % 4; // 0:Top, 1:Right, 2:Bottom, 3:Left
    let currentX = cardinalPositions[sideIndex].x;
    let currentY = cardinalPositions[sideIndex].y;

    if (i >= 4) {
      // If it's the 5th, 6th, 7th, 8th electron, they form pairs
      // Adjust position for pairing to be next to the existing dot
      // For a pair, one dot is at (pos - offset), the other at (pos + offset)
      if (sideIndex === 0) {
        // Top
        currentX += i === 4 ? -R_pair_offset : R_pair_offset;
      } else if (sideIndex === 1) {
        // Right
        currentY += i === 5 ? -R_pair_offset : R_pair_offset;
      } else if (sideIndex === 2) {
        // Bottom
        currentX += i === 6 ? R_pair_offset : -R_pair_offset;
      } else {
        // Left (sideIndex === 3)
        currentY += i === 7 ? R_pair_offset : -R_pair_offset;
      }
    }

    // Store positions relative to atom's top-left corner
    positions.push({
      id: i,
      x: currentX - dotRadius,
      y: currentY - dotRadius,
      isShared: false,
      initialX: currentX - dotRadius,
      initialY: currentY - dotRadius,
    });
  }
  return positions;
};

// Define snap radius for atom-to-atom auto-bonding
const ATOM_BOND_SNAP_RADIUS = 100; // Pixels (distance between atom centers)

// Helper to get max bonds for an element (for simplicity in this simulator)
const getMaxBonds = (element: Element): number => {
  switch (element.symbol) {
    case "H":
      return 1;
    case "C":
      return 4;
    case "N":
      return 3; // N can form 4, but usually 3 covalent bonds
    case "O":
      return 2;
    case "F":
    case "Cl":
    case "Br":
    case "I":
      return 1;
    case "P":
      return 3; // For simplicity, P often forms 3 or 5
    case "S":
      return 2; // For simplicity, S often forms 2, 4, or 6
    case "B":
      return 3; // Boron can have 3 bonds
    case "Si":
      return 4; // Silicon
    default:
      return 0; // Default for elements not typically forming covalent bonds in this context
  }
};

// Helper to check octet rule (simplified for common non-metals)
const checkOctet = (
  atom: WorkspaceAtom,
  allBonds: Bond[]
): {
  status: "satisfied" | "deficient" | "exceeded";
  electronCount: number;
} => {
  // Only apply to non-metals that typically follow octet (H wants 2, others want 8)
  const octetTarget = atom.element.symbol === "H" ? 2 : 8;
  if (
    ["H", "B", "C", "N", "O", "F", "Si", "P", "S", "Cl"].indexOf(
      atom.element.symbol
    ) === -1
  ) {
    return { status: "satisfied", electronCount: -1 }; // Not subject to octet rule in this context
  }

  let ownedElectrons = 0;
  // Count lone pair electrons
  ownedElectrons += atom.electrons.filter((e) => !e.isShared).length;

  // Count shared electrons (each bond counts as 2 electrons for the atom)
  const bondsForThisAtom = allBonds.filter(
    (b) => b.atom1Id === atom.id || b.atom2Id === atom.id
  );
  bondsForThisAtom.forEach((bond) => {
    ownedElectrons += bond.electronPairs.length * 2;
  });

  if (ownedElectrons === octetTarget) {
    return { status: "satisfied", electronCount: ownedElectrons };
  } else if (ownedElectrons < octetTarget) {
    return { status: "deficient", electronCount: ownedElectrons };
  } else {
    return { status: "exceeded", electronCount: ownedElectrons };
  }
};

// Helper to detect molecules (connected components)
const detectMolecules = (atoms: WorkspaceAtom[], bonds: Bond[]): Molecule[] => {
  const molecules: Molecule[] = [];
  const visitedAtomIds = new Set<number>();

  atoms.forEach((startAtom) => {
    if (visitedAtomIds.has(startAtom.id)) return;

    const currentMoleculeAtomIds: number[] = [];
    const queue: number[] = [startAtom.id];
    visitedAtomIds.add(startAtom.id);

    while (queue.length > 0) {
      const atomId = queue.shift()!;
      currentMoleculeAtomIds.push(atomId);

      bonds.forEach((bond) => {
        let neighborId: number | null = null;
        if (bond.atom1Id === atomId && !visitedAtomIds.has(bond.atom2Id)) {
          neighborId = bond.atom2Id;
        } else if (
          bond.atom2Id === atomId &&
          !visitedAtomIds.has(bond.atom1Id)
        ) {
          neighborId = bond.atom1Id;
        }

        if (neighborId !== null) {
          visitedAtomIds.add(neighborId);
          queue.push(neighborId);
        }
      });
    }
    if (currentMoleculeAtomIds.length > 0) {
      const formula = getMoleculeFormula(currentMoleculeAtomIds, atoms);
      const allOctetSatisfied = currentMoleculeAtomIds.every((atomId) => {
        const atom = atoms.find((a) => a.id === atomId);
        return atom && atom.octetStatus === "satisfied";
      });
      molecules.push({
        id: startAtom.id,
        atomIds: currentMoleculeAtomIds,
        formula,
        isStable: allOctetSatisfied,
      });
    }
  });
  // Add individual unbonded atoms as their own "molecules"
  atoms.forEach((atom) => {
    if (!visitedAtomIds.has(atom.id)) {
      molecules.push({
        id: atom.id,
        atomIds: [atom.id],
        formula: atom.element.symbol,
        isStable: atom.octetStatus === "satisfied",
      });
    }
  });

  return molecules;
};

const getMoleculeFormula = (
  moleculeAtomIds: number[],
  allAtoms: WorkspaceAtom[]
): string => {
  const atomCounts: { [symbol: string]: number } = {};
  moleculeAtomIds.forEach((atomId) => {
    const atom = allAtoms.find((a) => a.id === atomId);
    if (atom) {
      atomCounts[atom.element.symbol] =
        (atomCounts[atom.element.symbol] || 0) + 1;
    }
  });

  const order = ["C", "H"];
  const sortedSymbols = Object.keys(atomCounts).sort((a, b) => {
    const aIndex = order.indexOf(a);
    const bIndex = order.indexOf(b);
    if (aIndex > -1 && bIndex > -1) return aIndex - bIndex;
    if (aIndex > -1) return -1;
    if (bIndex > -1) return 1;
    return a.localeCompare(b);
  });

  return sortedSymbols
    .map(
      (symbol) => `${symbol}${atomCounts[symbol] > 1 ? atomCounts[symbol] : ""}`
    )
    .join("");
};

export function BondingSimulatorPage({ onBack }: BondingSimulatorPageProps) {
  const [workspaceAtoms, setWorkspaceAtoms] = useState<WorkspaceAtom[]>([]);
  const [bonds, setBonds] = useState<Bond[]>([]);
  const [message, setMessage] = useState<string>("");

  const workspaceRef = useRef<HTMLDivElement>(null);

  const handleAddAtom = (symbol: string) => {
    const element = findElementBySymbol(symbol);
    if (element) {
      const valenceElectrons =
        element.electronConfig[element.electronConfig.length - 1] || 0;
      const electrons = getInitialElectronPositions(valenceElectrons);

      const newAtom: WorkspaceAtom = {
        id: Date.now() + Math.random(),
        element,
        x: 150 + Math.random() * 200,
        y: 150 + Math.random() * 200,
        electrons,
      };
      setWorkspaceAtoms((prevAtoms) => [...prevAtoms, newAtom]);
      setMessage(`${element.name} 원자가 추가되었습니다.`);
    }
  };

  const autoBondAtoms = useCallback(
    (atom1: WorkspaceAtom, atom2: WorkspaceAtom) => {
      let bondFormedOrUpgraded = false;
      let newMessage = "";

      // Pre-compute available (unshared) electrons so we can reference them after creating/updating bonds
      const availableElectrons1 = atom1.electrons.filter((e) => !e.isShared);
      const availableElectrons2 = atom2.electrons.filter((e) => !e.isShared);

      setBonds((prevBonds) => {
        let currentBonds = [...prevBonds];
        let existingBondIndex = currentBonds.findIndex(
          (b) =>
            (b.atom1Id === atom1.id && b.atom2Id === atom2.id) ||
            (b.atom1Id === atom2.id && b.atom2Id === atom1.id)
        );

        // Calculate available bonding spots
        const maxBonds1 = getMaxBonds(atom1.element);
        const maxBonds2 = getMaxBonds(atom2.element);
        const currentBondsCount1 = currentBonds
          .filter((b) => b.atom1Id === atom1.id || b.atom2Id === atom1.id)
          .reduce((sum, b) => sum + b.electronPairs.length, 0);
        const currentBondsCount2 = currentBonds
          .filter((b) => b.atom1Id === atom2.id || b.atom2Id === atom2.id)
          .reduce((sum, b) => sum + b.electronPairs.length, 0);

        if (
          currentBondsCount1 >= maxBonds1 ||
          currentBondsCount2 >= maxBonds2
        ) {
          newMessage = `${atom1.element.symbol} 또는 ${atom2.element.symbol}이(가) 최대 결합 수를 초과합니다.`;
          return prevBonds; // Cannot form more bonds
        }

        if (
          availableElectrons1.length === 0 ||
          availableElectrons2.length === 0
        ) {
          newMessage = "결합할 수 있는 전자가 없습니다.";
          return prevBonds; // No electrons to form a bond
        }

        // Get centers for bond line calculation
        const atom1Center = { x: atom1.x + 32, y: atom1.y + 32 };
        const atom2Center = { x: atom2.x + 32, y: atom2.y + 32 };
        const bondMidpointX = (atom1Center.x + atom2Center.x) / 2;
        const bondMidpointY = (atom1Center.y + atom2Center.y) / 2;

        if (existingBondIndex !== -1) {
          const existingBond = currentBonds[existingBondIndex];
          if (existingBond.electronPairs.length < 3) {
            // Max triple bond
            const electron1 = availableElectrons1[0];
            const electron2 = availableElectrons2[0];
            if (!electron1 || !electron2) return prevBonds;

            existingBond.electronPairs.push({
              electron1Id: electron1.id,
              electron2Id: electron2.id,
            });
            existingBond.type =
              existingBond.electronPairs.length === 1
                ? "single"
                : existingBond.electronPairs.length === 2
                ? "double"
                : "triple";
            existingBond.midpointX = bondMidpointX;
            existingBond.midpointY = bondMidpointY;
            existingBond.lineX1 = atom1Center.x;
            existingBond.lineY1 = atom1Center.y;
            existingBond.lineX2 = atom2Center.x;
            existingBond.lineY2 = atom2Center.y;
            newMessage = `다중 결합이 형성되었습니다! (${existingBond.type})`;
            bondFormedOrUpgraded = true;
          } else {
            newMessage = "삼중 결합을 초과할 수 없습니다.";
          }
        } else {
          // Create new single bond
          const electron1 = availableElectrons1[0];
          const electron2 = availableElectrons2[0];
          if (!electron1 || !electron2) return prevBonds;

          const newBond: Bond = {
            id: Date.now(),
            atom1Id: atom1.id,
            atom2Id: atom2.id,
            electronPairs: [
              { electron1Id: electron1.id, electron2Id: electron2.id },
            ],
            type: "single",
            midpointX: bondMidpointX,
            midpointY: bondMidpointY,
            lineX1: atom1Center.x,
            lineY1: atom1Center.y,
            lineX2: atom2Center.x,
            lineY2: atom2Center.y,
          };
          currentBonds.push(newBond);
          newMessage = `단일 결합이 형성되었습니다!`;
          bondFormedOrUpgraded = true;
        }
        setMessage(newMessage);
        return currentBonds;
      });

      if (bondFormedOrUpgraded) {
        setWorkspaceAtoms((prevAtoms) =>
          prevAtoms.map((atom) => {
            if (atom.id === atom1.id) {
              return {
                ...atom,
                electrons: atom.electrons.map((e) => {
                  if (
                    !e.isShared &&
                    availableElectrons1[0] &&
                    e.id === availableElectrons1[0].id
                  ) {
                    return {
                      ...e,
                      isShared: true,
                      bondId: bonds.find(
                        (b) =>
                          (b.atom1Id === atom1.id && b.atom2Id === atom2.id) ||
                          (b.atom1Id === atom2.id && b.atom2Id === atom1.id)
                      )?.id,
                    };
                  }
                  return e;
                }),
              };
            }
            if (atom.id === atom2.id) {
              return {
                ...atom,
                electrons: atom.electrons.map((e) => {
                  if (
                    !e.isShared &&
                    availableElectrons2[0] &&
                    e.id === availableElectrons2[0].id
                  ) {
                    return {
                      ...e,
                      isShared: true,
                      bondId: bonds.find(
                        (b) =>
                          (b.atom1Id === atom1.id && b.atom2Id === atom2.id) ||
                          (b.atom1Id === atom2.id && b.atom2Id === atom1.id)
                      )?.id,
                    };
                  }
                  return e;
                }),
              };
            }
            return atom;
          })
        );
      }
    },
    [bonds, workspaceAtoms]
  ); // Re-create autoBondAtoms if bonds or atoms change

  const handleAtomMove = (id: number, x: number, y: number) => {
    setWorkspaceAtoms((prevAtoms) =>
      prevAtoms.map((atom) => (atom.id === id ? { ...atom, x, y } : atom))
    );
  };

  const handleAtomDrop = (
    movedAtomId: number,
    finalX: number,
    finalY: number
  ) => {
    setWorkspaceAtoms((prevAtoms) =>
      prevAtoms.map((atom) =>
        atom.id === movedAtomId ? { ...atom, x: finalX, y: finalY } : atom
      )
    );

    const movedAtom = workspaceAtoms.find((a) => a.id === movedAtomId);
    if (!movedAtom) return;

    for (const targetAtom of workspaceAtoms) {
      if (targetAtom.id === movedAtomId) continue; // Don't bond with self

      const distance = getDistance(
        { x: movedAtom.x + 32, y: movedAtom.y + 32 }, // Center of moved atom
        { x: targetAtom.x + 32, y: targetAtom.y + 32 } // Center of target atom
      );

      if (distance < ATOM_BOND_SNAP_RADIUS) {
        autoBondAtoms(movedAtom, targetAtom);
      }
    }
  };

  // Derived state for atoms with octet status
  const atomsWithOctetStatus = useMemo(() => {
    return workspaceAtoms.map((atom) => {
      const { status } = checkOctet(atom, bonds);
      return { ...atom, octetStatus: status };
    });
  }, [workspaceAtoms, bonds]);

  // Derived state for molecules
  const molecules = useMemo(() => {
    const detectedMolecules = detectMolecules(atomsWithOctetStatus, bonds);
    return detectedMolecules.map((mol) => {
      const formula = getMoleculeFormula(mol.atomIds, atomsWithOctetStatus);
      const allOctetSatisfied = mol.atomIds.every((atomId) => {
        const atom = atomsWithOctetStatus.find((a) => a.id === atomId);
        return atom && atom.octetStatus === "satisfied";
      });
      return { ...mol, formula, isStable: allOctetSatisfied };
    });
  }, [atomsWithOctetStatus, bonds]);

  // No global electron drag
  const isElectronGloballyDragging = false;

  // UI Utility Functions
  const handleClearWorkspace = () => {
    setWorkspaceAtoms([]);
    setBonds([]);
    setMessage("작업 공간이 초기화되었습니다.");
  };

  const handleUndoLastAtom = () => {
    let lastAtomId: number | undefined;
    setWorkspaceAtoms((prevAtoms) => {
      if (prevAtoms.length === 0) return prevAtoms;
      lastAtomId = prevAtoms[prevAtoms.length - 1].id;
      // Also clean up bonds involving this atom
      setBonds((prevBonds) =>
        prevBonds.filter(
          (b) => b.atom1Id !== lastAtomId && b.atom2Id !== lastAtomId
        )
      );
      return prevAtoms.slice(0, -1);
    });
    setMessage("마지막 원자가 제거되었습니다.");
  };

  const handleDeleteAtom = (atomId: number) => {
    setWorkspaceAtoms((prevAtoms) =>
      prevAtoms.filter((atom) => atom.id !== atomId)
    );
    setBonds((prevBonds) =>
      prevBonds.filter((b) => b.atom1Id !== atomId && b.atom2Id !== atomId)
    );
    setMessage("원자가 제거되었습니다.");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-green-900 to-teal-900 text-white">
      {/* Header */}
      <div className="bg-black/30 backdrop-blur-lg border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={onBack}
                className="p-2 hover:bg-white/10 rounded-lg transition-all"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-green-500 to-teal-500 rounded-lg">
                  <Link className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold">공유 결합 시뮬레이터</h1>
                  <p className="text-sm text-gray-300">
                    원자를 배치하고 화학 결합을 관찰하세요
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <aside className="lg:col-span-1 bg-white p-4 rounded-xl shadow-md border">
            <h2 className="text-lg font-bold mb-4">원자 선택</h2>
            <AtomPalette onAddAtom={handleAddAtom} />

            <div className="mt-6 pt-4 border-t border-gray-200">
              <h2 className="text-lg font-bold mb-4">작업 공간 관리</h2>
              <div className="space-y-2">
                <button
                  onClick={handleUndoLastAtom}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-yellow-500 text-white rounded-lg font-semibold hover:bg-yellow-600 transition-colors"
                >
                  <Undo2 className="h-5 w-5" /> 마지막 원자 제거
                </button>
                <button
                  onClick={handleClearWorkspace}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg font-semibold hover:bg-red-600 transition-colors"
                >
                  <Trash2 className="h-5 w-5" /> 모두 지우기
                </button>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-200">
              <h2 className="text-lg font-bold mb-4">감지된 분자</h2>
              {molecules.length === 0 ? (
                <p className="text-sm text-gray-500">분자 없음</p>
              ) : (
                <div className="space-y-2">
                  {molecules.map((mol) => (
                    <div
                      key={mol.id}
                      className={`p-2 rounded-lg ${
                        mol.isStable
                          ? "bg-green-100 border-green-300"
                          : "bg-yellow-100 border-yellow-300"
                      } border text-sm`}
                    >
                      <p className="font-semibold text-gray-800">
                        {mol.formula}
                      </p>
                      <p
                        className={`text-xs ${
                          mol.isStable ? "text-green-600" : "text-yellow-600"
                        }`}
                      >
                        {mol.isStable ? "안정적" : "불안정"}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>

          <main
            ref={workspaceRef}
            className="lg:col-span-3 bg-white p-4 rounded-xl shadow-md border min-h-[600px] workspace-area relative overflow-hidden"
          >
            <h2 className="text-lg font-bold mb-4">작업 공간</h2>
            <div className="relative h-full w-full border-dashed border-2 border-gray-300 rounded-lg">
              {workspaceAtoms.length === 0 && (
                <div className="flex items-center justify-center h-full">
                  <p className="text-gray-500">
                    원자를 선택하여 작업 공간에 추가하세요.
                  </p>
                </div>
              )}
              <svg className="absolute inset-0 w-full h-full pointer-events-none">
                {bonds.map((bond) => {
                  const lineOffset = 5;
                  const dx = bond.lineX2 - bond.lineX1;
                  const dy = bond.lineY2 - bond.lineY1;
                  const length = Math.sqrt(dx * dx + dy * dy);
                  const normalX = length > 0 ? -dy / length : 0;
                  const normalY = length > 0 ? dx / length : 0;

                  const lines = [];
                  if (bond.type === "single") {
                    lines.push(
                      <line
                        key={`${bond.id}-1`}
                        x1={bond.lineX1}
                        y1={bond.lineY1}
                        x2={bond.lineX2}
                        y2={bond.lineY2}
                        stroke="currentColor"
                        strokeWidth="2"
                        className="text-gray-700"
                      />
                    );
                  } else if (bond.type === "double") {
                    lines.push(
                      <line
                        key={`${bond.id}-1`}
                        x1={bond.lineX1 + normalX * lineOffset}
                        y1={bond.lineY1 + normalY * lineOffset}
                        x2={bond.lineX2 + normalX * lineOffset}
                        y2={bond.lineY2 + normalY * lineOffset}
                        stroke="currentColor"
                        strokeWidth="2"
                        className="text-gray-700"
                      />
                    );
                    lines.push(
                      <line
                        key={`${bond.id}-2`}
                        x1={bond.lineX1 - normalX * lineOffset}
                        y1={bond.lineY1 - normalY * lineOffset}
                        x2={bond.lineX2 - normalX * lineOffset}
                        y2={bond.lineY2 - normalY * lineOffset}
                        stroke="currentColor"
                        strokeWidth="2"
                        className="text-gray-700"
                      />
                    );
                  } else if (bond.type === "triple") {
                    lines.push(
                      <line
                        key={`${bond.id}-1`}
                        x1={bond.lineX1}
                        y1={bond.lineY1}
                        x2={bond.lineX2}
                        y2={bond.lineY2}
                        stroke="currentColor"
                        strokeWidth="2"
                        className="text-gray-700"
                      />
                    );
                    lines.push(
                      <line
                        key={`${bond.id}-2`}
                        x1={bond.lineX1 + normalX * lineOffset}
                        y1={bond.lineY1 + normalY * lineOffset}
                        x2={bond.lineX2 + normalX * lineOffset}
                        y2={bond.lineY2 + normalY * lineOffset}
                        stroke="currentColor"
                        strokeWidth="2"
                        className="text-gray-700"
                      />
                    );
                    lines.push(
                      <line
                        key={`${bond.id}-3`}
                        x1={bond.lineX1 - normalX * lineOffset}
                        y1={bond.lineY1 - normalY * lineOffset}
                        x2={bond.lineX2 - normalX * lineOffset}
                        y2={bond.lineY2 - normalY * lineOffset}
                        stroke="currentColor"
                        strokeWidth="2"
                        className="text-gray-700"
                      />
                    );
                  }
                  return <g key={bond.id}>{lines}</g>;
                })}
              </svg>

              {atomsWithOctetStatus.map((atom) => (
                <DraggableAtom
                  key={atom.id}
                  atom={atom}
                  onAtomMove={handleAtomMove}
                  onAtomDrop={handleAtomDrop}
                  onDeleteAtom={handleDeleteAtom}
                />
              ))}
            </div>
            {message && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-sm px-4 py-2 rounded-lg shadow-lg animate-pulse">
                {message}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
