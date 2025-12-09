import React, { useState, useEffect, useRef } from "react";
import { Element } from "../types/Element";
import { XCircle } from "lucide-react"; // Import a delete icon

interface Electron {
  id: number;
  x: number; // Position relative to atom's center
  y: number; // Position relative to atom's center
  isShared?: boolean;
  bondId?: number;
  initialX?: number;
  initialY?: number;
}

interface WorkspaceAtom {
  id: number;
  element: Element;
  x: number; // Position relative to workspace
  y: number; // Position relative to workspace
  electrons: Electron[];
  octetStatus?: "satisfied" | "deficient" | "exceeded"; // Octet rule status
}

interface DraggableAtomProps {
  atom: WorkspaceAtom;
  onAtomMove: (id: number, x: number, y: number) => void;
  onAtomDrop: (id: number, finalX: number, finalY: number) => void; // New prop for atom drop
  onDeleteAtom: (atomId: number) => void;
}

export function DraggableAtom({
  atom,
  onAtomMove,
  onAtomDrop,
  onDeleteAtom,
}: DraggableAtomProps) {
  const [isAtomDragging, setIsAtomDragging] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 }); // Offset for atom dragging
  const [showDeleteButton, setShowDeleteButton] = useState(false); // State for delete button visibility
  const atomRef = useRef<HTMLDivElement>(null);

  const valenceElectrons =
    atom.element.electronConfig[atom.element.electronConfig.length - 1] || 0;
  const isNobleGas = atom.element.ionType === "noble";

  const handleAtomMouseDown = (e: React.MouseEvent) => {
    // If delete button is clicked, don't drag the atom
    if ((e.target as HTMLElement).classList.contains("delete-button")) {
      return;
    }

    setIsAtomDragging(true);
    const rect = e.currentTarget.getBoundingClientRect();
    setOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
    e.preventDefault();
  };

  const handleAtomClick = (e: React.MouseEvent) => {
    // If it was a drag, don't trigger click action
    // Using a simple heuristic: if offset was non-zero, it was a drag
    if (Math.abs(offset.x) > 5 || Math.abs(offset.y) > 5) {
      return;
    }
    setShowDeleteButton((prev) => !prev); // Toggle delete button visibility on click
  };

  useEffect(() => {
    // Hide delete button automatically after some time
    let timer: NodeJS.Timeout;
    if (showDeleteButton) {
      timer = setTimeout(() => {
        setShowDeleteButton(false);
      }, 3000); // Hide after 3 seconds
    }
    return () => clearTimeout(timer);
  }, [showDeleteButton]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isAtomDragging) return;
      const parentRect =
        atomRef.current?.parentElement?.getBoundingClientRect();
      if (!parentRect) return;

      const x = e.clientX - parentRect.left - offset.x;
      const y = e.clientY - parentRect.top - offset.y;
      onAtomMove(atom.id, x, y);
      setShowDeleteButton(false); // Hide delete button if atom is dragged
    };

    const handleMouseUp = () => {
      if (isAtomDragging) {
        setIsAtomDragging(false);
        setOffset({ x: 0, y: 0 }); // Reset offset after mouse up
        // Call onAtomDrop when dragging ends
        onAtomDrop(atom.id, atom.x, atom.y); // Pass current atom position which was updated by onAtomMove
      }
    };

    if (isAtomDragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isAtomDragging, onAtomMove, onAtomDrop, atom.id, atom.x, atom.y, offset]); // Add atom.x, atom.y to dependencies

  const handleDeleteButtonClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent atom click from being triggered
    onDeleteAtom(atom.id);
  };

  // Determine border color based on octet status
  let borderColorClass = "border-blue-400"; // Default
  if (atom.octetStatus === "satisfied") {
    borderColorClass = "border-green-500";
  } else if (atom.octetStatus === "deficient") {
    borderColorClass = "border-yellow-500";
  } else if (atom.octetStatus === "exceeded") {
    borderColorClass = "border-red-500";
  }
  if (isAtomDragging) {
    // Dragging takes precedence for visual feedback
    borderColorClass = "border-blue-700";
  }

  return (
    <div
      ref={atomRef}
      onMouseDown={handleAtomMouseDown} // Start drag
      onClick={handleAtomClick} // Toggle delete button on click (after potential drag)
      className={`absolute w-16 h-16 bg-blue-100 ${borderColorClass} border-2 rounded-full flex items-center justify-center text-xl font-bold transition-transform duration-100 ease-in-out ${
        isAtomDragging
          ? "cursor-grabbing scale-110 shadow-lg z-10"
          : "cursor-grab"
      } relative`}
      style={{
        left: `${atom.x}px`,
        top: `${atom.y}px`,
        // pointerEvents: isElectronGloballyDragging ? 'none' : 'auto', // Removed, no global electron drag
      }}
    >
      {atom.element.symbol}
      {!isNobleGas &&
        atom.electrons.map((electron) => {
          if (electron.isShared) return null; // Don't render shared electrons on the atom

          return (
            <div
              key={electron.id}
              className={`electron-dot absolute w-2 h-2 bg-gray-800 rounded-full`}
              style={{
                left: `${electron.x}px`,
                top: `${electron.y}px`,
                transform: "translate(-50%, -50%)", // Center the dot
                // cursor: 'grab', // Removed, no electron drag
                // pointerEvents: isAtomDragging ? 'none' : 'auto', // Removed, no electron drag
              }}
              // onMouseDown={(e) => handleElectronMouseDown(electron.id, e)} // Removed, no electron drag
              // onMouseUp={onElectronDragEnd} // Removed, no electron drag
            />
          );
        })}
      {showDeleteButton && (
        <button
          className="delete-button absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm shadow-md hover:bg-red-600 z-20"
          onClick={handleDeleteButtonClick}
        >
          <XCircle size={16} />
        </button>
      )}
    </div>
  );
}
