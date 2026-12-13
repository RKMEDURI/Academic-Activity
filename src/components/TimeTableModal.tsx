import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { FileUp, Plus, Trash2, X } from 'lucide-react';
import { SemesterConfig, WeeklySlot } from '../types/termgrid';

interface TimeTableModalProps {
  isOpen: boolean;
  semester: SemesterConfig;
  onClose: () => void;
  onUpdateSlots: (fileName: string, slots: WeeklySlot[]) => void;
}

const DAYS = [
  { dow: 1, label: 'Mon' },
  { dow: 2, label: 'Tue' },
  { dow: 3, label: 'Wed' },
  { dow: 4, label: 'Thu' },
  { dow: 5, label: 'Fri' },
  { dow: 6, label: 'Sat' },
];

export const TimeTableModal: React.FC<TimeTableModalProps> = ({
  isOpen,
  semester,
  onClose,
  onUpdateSlots,
}) => {
  const [slots, setSlots] = useState<WeeklySlot[]>(semester.timeTable.slots);
  const [fileName, setFileName] = useState(semester.timeTable.fileName);
  const [newDow, setNewDow] = useState<number>(4);
  const [newPeriod, setNewPeriod] = useState('P-IV');
  const [newTime, setNewTime] = useState('15:00–15:45');
  const [newType, setNewType] = useState<'theory' | 'lab'>('theory');

  if (!isOpen) return null;

  const handleAddSlot = () => {
    const dayObj = DAYS.find((d) => d.dow === newDow) ?? DAYS[0];
    const next: WeeklySlot = {
      id: `slot-${Date.now()}`,
      dayOfWeek: dayObj.dow,
      dayLabel: dayObj.label,
      period: newPeriod.trim() || 'P-IV',
      timeRange: newTime.trim() || '15:00–15:45',
      type: newType,
    };
    setSlots((prev) => [...prev, next]);
  };

  const handleRemoveSlot = (id: string) => {
    setSlots((prev) => prev.filter((s) => s.id !== id));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const buffer = await file.arrayBuffer();
    const wb = XLSX.read(buffer, { type: 'array' });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
    const parsed: WeeklySlot[] = [];

    rows.forEach((row, idx) => {
      const dayRaw = String(row.Day ?? row.day ?? '').trim().slice(0, 3).toLowerCase();
      const matchedDay = DAYS.find((d) => d.label.toLowerCase() === dayRaw);
      if (matchedDay) {
        const typeRaw = String(row.Type ?? row.type ?? '').toLowerCase();
        parsed.push({
          id: `xl-slot-${idx}-${Date.now()}`,
          dayOfWeek: matchedDay.dow,
          dayLabel: matchedDay.label,
          period: String(row.Period ?? row.period ?? 'P-IV'),
          timeRange: String(row.Time ?? row.time ?? row.Timing ?? '15:00–15:45'),
          type: typeRaw.includes('lab') || typeRaw.includes('prac') ? 'lab' : 'theory',
        });
      }
    });

    if (parsed.length > 0) {
      setSlots(parsed);
    }
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tt-modal-title"
    >
      <div className="w-full sm:max-w-lg bg-surface-container-lowest border border-outline-variant rounded-t-2xl sm:rounded-2xl p-5 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 border-b border-outline-variant pb-3">
          <div className="flex flex-col">
            <h2 id="tt-modal-title" className="font-headline text-lg font-semibold text-on-surface">
              {semester.shortLabel} Time Table Slots
            </h2>
            <p className="font-mono text-xs text-on-surface-variant truncate">
              {fileName} · {slots.length} weekly slots
            </p>
          </div>
          <button
            type="button"
            aria-label="Close time table editor"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-surface-container-low border border-outline-variant text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Upload .xlsx/.csv Timetable */}
        <label
          htmlFor="tt-upload-input"
          className="bg-surface-container-low border border-dashed border-outline hover:bg-surface-container rounded-xl p-3 flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <FileUp className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold text-on-surface">
              Import Time Table (.xlsx / .csv)
            </span>
          </div>
          <span className="text-xs font-semibold text-primary">Browse</span>
          <input
            id="tt-upload-input"
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileUpload}
            className="sr-only"
          />
        </label>

        {/* Slot list */}
        <div className="flex flex-col gap-2 max-h-56 overflow-y-auto pr-1">
          {slots.map((slot) => (
            <div
              key={slot.id}
              className="bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-mono text-xs font-semibold text-on-surface w-8">
                  {slot.dayLabel}
                </span>
                <span className="font-mono text-xs text-on-surface-variant">
                  {slot.period}
                </span>
                <span className="font-mono text-xs text-on-surface tabular-nums">
                  {slot.timeRange}
                </span>
                <span
                  className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                    slot.type === 'lab'
                      ? 'bg-secondary-container text-on-secondary-container'
                      : 'bg-surface-container text-on-surface'
                  }`}
                >
                  {slot.type === 'lab' ? 'Practical' : 'Theory'}
                </span>
              </div>
              <button
                type="button"
                aria-label={`Remove ${slot.dayLabel} ${slot.period}`}
                onClick={() => handleRemoveSlot(slot.id)}
                className="text-on-surface-variant hover:text-error p-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>

        {/* Add new weekly slot */}
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-3 flex flex-col gap-2">
          <span className="text-xs font-semibold text-on-surface-variant">
            Add Weekly Slot
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <select
              aria-label="Day of week"
              value={newDow}
              onChange={(e) => setNewDow(Number(e.target.value))}
              className="bg-surface-container-lowest border border-outline-variant rounded-md px-2 py-1.5 text-xs text-on-surface"
            >
              {DAYS.map((d) => (
                <option key={d.dow} value={d.dow}>
                  {d.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              aria-label="Period"
              value={newPeriod}
              onChange={(e) => setNewPeriod(e.target.value)}
              placeholder="P-IV"
              className="bg-surface-container-lowest border border-outline-variant rounded-md px-2 py-1.5 font-mono text-xs text-on-surface"
            />
            <input
              type="text"
              aria-label="Time range"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              placeholder="15:00–15:45"
              className="bg-surface-container-lowest border border-outline-variant rounded-md px-2 py-1.5 font-mono text-xs text-on-surface"
            />
            <select
              aria-label="Slot type"
              value={newType}
              onChange={(e) => setNewType(e.target.value as 'theory' | 'lab')}
              className="bg-surface-container-lowest border border-outline-variant rounded-md px-2 py-1.5 text-xs text-on-surface"
            >
              <option value="theory">Theory</option>
              <option value="lab">Practical</option>
            </select>
          </div>
          <button
            type="button"
            onClick={handleAddSlot}
            className="min-h-[36px] inline-flex items-center justify-center gap-1 bg-surface-container-lowest border border-outline-variant hover:bg-surface-container rounded-lg text-xs font-semibold text-primary cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Weekly Slot</span>
          </button>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline-variant">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateSlots(fileName, slots);
              onClose();
            }}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container cursor-pointer"
          >
            Apply Time Table
          </button>
        </div>
      </div>
    </div>
  );
};
