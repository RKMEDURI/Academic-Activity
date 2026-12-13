import React from 'react';
import { SemesterId } from '../types/termgrid';

interface SemesterTabsProps {
  activeSem: SemesterId;
  onSelectSem: (sem: SemesterId) => void;
  panelId: string;
}

const SEMESTERS: { id: SemesterId; label: string }[] = [
  { id: 'sem1', label: 'Sem 1' },
  { id: 'sem3', label: 'Sem 3' },
  { id: 'sem5', label: 'Sem 5' },
];

export const SemesterTabs: React.FC<SemesterTabsProps> = ({
  activeSem,
  onSelectSem,
  panelId,
}) => {
  return (
    <div className="w-full">
      <div
        role="tablist"
        aria-label="Semester selector"
        className="grid grid-cols-3 gap-1 bg-surface-container p-1 rounded-lg border border-outline-variant/40"
      >
        {SEMESTERS.map((sem) => {
          const isSelected = activeSem === sem.id;
          return (
            <button
              key={sem.id}
              role="tab"
              id={`tab-${sem.id}`}
              aria-selected={isSelected}
              aria-controls={panelId}
              tabIndex={isSelected ? 0 : -1}
              type="button"
              onClick={() => onSelectSem(sem.id)}
              className={`min-h-[40px] rounded-md py-2 px-3 text-center text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                isSelected
                  ? 'bg-surface-container-lowest text-on-surface border border-outline-variant shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface border border-transparent'
              }`}
            >
              {sem.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
