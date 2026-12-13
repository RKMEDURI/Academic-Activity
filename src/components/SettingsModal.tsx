import React, { useState } from 'react';
import { Moon, RotateCcw, Sun, X } from 'lucide-react';
import { AcademicSettings } from '../types/termgrid';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AcademicSettings;
  onClose: () => void;
  onSave: (next: AcademicSettings) => void;
  onResetDefaults: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  onClose,
  onSave,
  onResetDefaults,
}) => {
  const [draft, setDraft] = useState<AcademicSettings>(settings);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full sm:max-w-md bg-surface-container-lowest border border-outline-variant rounded-t-2xl sm:rounded-2xl p-5 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 border-b border-outline-variant pb-3">
          <h2 id="settings-modal-title" className="font-headline text-lg font-semibold text-on-surface">
            Academic Calendar Settings
          </h2>
          <button
            type="button"
            aria-label="Close settings"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-surface-container-low border border-outline-variant text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1">
            <label htmlFor="cfg-ay" className="text-xs font-semibold text-on-surface-variant">
              Academic Term Label
            </label>
            <input
              id="cfg-ay"
              type="text"
              value={draft.academicYear}
              onChange={(e) => setDraft({ ...draft, academicYear: e.target.value })}
              className="bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm text-on-surface"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="cfg-dept" className="text-xs font-semibold text-on-surface-variant">
                Department
              </label>
              <input
                id="cfg-dept"
                type="text"
                value={draft.department}
                onChange={(e) => setDraft({ ...draft, department: e.target.value })}
                className="bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm text-on-surface"
                required
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="cfg-win" className="text-xs font-semibold text-on-surface-variant">
                Daily Hours
              </label>
              <input
                id="cfg-win"
                type="text"
                value={draft.dailyWindow}
                onChange={(e) => setDraft({ ...draft, dailyWindow: e.target.value })}
                className="bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 font-mono text-xs text-on-surface tabular-nums"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="cfg-start" className="text-xs font-semibold text-on-surface-variant">
                Term Start Date
              </label>
              <input
                id="cfg-start"
                type="date"
                value={draft.termStart}
                onChange={(e) => setDraft({ ...draft, termStart: e.target.value })}
                className="bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 font-mono text-xs text-on-surface tabular-nums"
                required
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="cfg-end" className="text-xs font-semibold text-on-surface-variant">
                Term End Date
              </label>
              <input
                id="cfg-end"
                type="date"
                value={draft.termEnd}
                onChange={(e) => setDraft({ ...draft, termEnd: e.target.value })}
                className="bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 font-mono text-xs text-on-surface tabular-nums"
                required
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 bg-surface-container-low border border-outline-variant rounded-lg p-3">
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-on-surface">
                Appearance
              </span>
              <span className="text-xs text-on-surface-variant">
                Switch between light and dark surface
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDraft({ ...draft, darkMode: !draft.darkMode })}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container cursor-pointer"
            >
              {draft.darkMode ? (
                <>
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-outline-variant">
            <button
              type="button"
              onClick={() => {
                onResetDefaults();
                onClose();
              }}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-error cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Demo Data</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[40px] px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
