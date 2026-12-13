import React, { useRef, useState } from 'react';
import {
  BookOpen,
  CalendarOff,
  CalendarRange,
  Check,
  FileUp,
  Plus,
  Table2,
  Trash2,
} from 'lucide-react';
import {
  AcademicSettings,
  ActiveTab,
  CompiledPlan,
  LeaveDate,
  SemesterConfig,
  SemesterId,
} from '../types/termgrid';
import { formatFullDate } from '../utils/planCompiler';
import { SemesterTabs } from './SemesterTabs';
import { StatusBadge } from './StatusBadge';

interface InputsManagerViewProps {
  activeSem: SemesterId;
  onSelectSem: (sem: SemesterId) => void;
  semester: SemesterConfig;
  plan: CompiledPlan;
  leaveDates: LeaveDate[];
  settings: AcademicSettings;
  onUploadSyllabus: (semId: SemesterId, file: File) => Promise<void>;
  onRemoveSyllabus: (semId: SemesterId) => void;
  onConfirmSem3Review: (semId: SemesterId) => void;
  onLoadSampleSem5: () => void;
  onUploadLeaveCalendar: (file: File) => Promise<number>;
  onAddLeaveDate: (date: string, label: string) => void;
  onRemoveLeaveDate: (id: string) => void;
  onOpenTimeTableModal: () => void;
  onGenerateWorkbook: (semId: SemesterId) => string;
  onNavigateTab: (tab: ActiveTab) => void;
}

export const InputsManagerView: React.FC<InputsManagerViewProps> = ({
  activeSem,
  onSelectSem,
  semester,
  plan,
  leaveDates,
  settings,
  onUploadSyllabus,
  onRemoveSyllabus,
  onConfirmSem3Review,
  onLoadSampleSem5,
  onUploadLeaveCalendar,
  onAddLeaveDate,
  onRemoveLeaveDate,
  onOpenTimeTableModal,
  onGenerateWorkbook,
  onNavigateTab,
}) => {
  const [showAddLeave, setShowAddLeave] = useState(false);
  const [newLeaveDate, setNewLeaveDate] = useState('2026-09-14');
  const [newLeaveLabel, setNewLeaveLabel] = useState('Faculty Leave');
  const [showAllLeaves, setShowAllLeaves] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const syllabusInputRef = useRef<HTMLInputElement>(null);
  const leaveInputRef = useRef<HTMLInputElement>(null);

  const syl = semester.syllabus;
  const totalHours = syl.units.reduce((acc, u) => acc + u.requiredHours, 0);

  const handleSyllabusFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await onUploadSyllabus(activeSem, file);
    setFeedback(`Parsed ${file.name} for ${semester.shortLabel}.`);
    e.target.value = '';
  };

  const handleLeaveFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const count = await onUploadLeaveCalendar(file);
    setFeedback(
      count > 0
        ? `Imported ${count} excluded dates from ${file.name}.`
        : `Updated leave calendar reference (${file.name}).`
    );
    e.target.value = '';
  };

  const handleSaveLeaveDate = () => {
    if (!newLeaveDate) return;
    onAddLeaveDate(newLeaveDate, newLeaveLabel.trim() || 'Faculty Leave');
    setShowAddLeave(false);
    setNewLeaveLabel('Faculty Leave');
    setFeedback(`Added excluded date ${formatFullDate(newLeaveDate)}.`);
  };

  const handleCompile = () => {
    if (!syl.hasFile) return;
    const msg = onGenerateWorkbook(activeSem);
    setFeedback(`${msg} Ready in Plan & Exports.`);
  };

  const visibleLeaves = showAllLeaves ? leaveDates : leaveDates.slice(0, 4);

  return (
    <div className="flex flex-col gap-6">
      {/* Page Heading & Semester Filter */}
      <section aria-label="Inputs header" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-headline text-xl font-semibold tracking-tight text-on-surface">
            Inputs &amp; Uploads
          </h2>
          <span className="font-mono text-xs text-on-surface-variant tabular-nums">
            3 sources
          </span>
        </div>

        <SemesterTabs
          activeSem={activeSem}
          onSelectSem={(sem) => {
            setFeedback(null);
            onSelectSem(sem);
          }}
          panelId="panel-inputs"
        />
      </section>

      <div
        id="panel-inputs"
        role="tabpanel"
        aria-labelledby={`tab-${activeSem}`}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left Column: Syllabus + Timetable */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* 1. Syllabus Upload Section */}
          <section aria-label="Syllabus upload" className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="font-headline text-base font-semibold text-on-surface">
                  Syllabus
                </h3>
                <StatusBadge status={syl.status} />
              </div>
              <span className="font-mono text-xs text-on-surface-variant">
                .pdf · .docx · .xlsx
              </span>
            </div>

            {/* Upload Dropzone */}
            <label
              htmlFor="syllabus-file-input"
              className="bg-surface-container-low border border-dashed border-outline hover:bg-surface-container rounded-xl p-4 flex items-center justify-between gap-3 cursor-pointer transition-colors duration-150"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-surface-container-lowest border border-outline-variant text-primary flex items-center justify-center shrink-0">
                  <FileUp className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-sm font-semibold text-on-surface">
                    {syl.hasFile ? 'Replace Syllabus File' : `Upload ${semester.shortLabel} Syllabus`}
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    Auto-extracts units, topics &amp; hours
                  </span>
                </div>
              </div>
              <span className="text-xs font-semibold text-primary shrink-0">
                Browse
              </span>
              <input
                ref={syllabusInputRef}
                id="syllabus-file-input"
                type="file"
                accept=".pdf,.docx,.xlsx,.xls,.csv,.txt"
                onChange={handleSyllabusFileChange}
                className="sr-only"
              />
            </label>

            {/* Quick actions for Review or Missing states */}
            {!syl.hasFile && (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex items-center justify-between gap-3">
                <div className="flex flex-col gap-0.5 min-w-0">
                  <p className="text-sm font-semibold text-on-surface">
                    No syllabus uploaded for {semester.shortLabel}
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Upload your own file above or load the CS-501 template.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onLoadSampleSem5();
                    setFeedback('Loaded CS-501 Operating Systems syllabus template.');
                  }}
                  className="min-h-[40px] px-3 py-2 bg-surface-container-low hover:bg-surface-container border border-outline-variant rounded-lg text-xs font-semibold text-primary whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  Load CS-501 Sample
                </button>
              </div>
            )}

            {/* Uploaded Syllabus File Card */}
            {syl.hasFile && (
              <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                      <BookOpen className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <p className="text-sm font-semibold text-on-surface truncate">
                        {syl.fileName}
                      </p>
                      <p className="font-mono text-xs text-on-surface-variant tabular-nums">
                        {syl.units.length} Units · {syl.topics.length} Topics · {totalHours} Hrs
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Remove syllabus file"
                    onClick={() => {
                      onRemoveSyllabus(activeSem);
                      setFeedback(`Removed syllabus for ${semester.shortLabel}.`);
                    }}
                    className="inline-flex items-center justify-center w-10 h-10 bg-surface-container-low text-on-surface-variant border border-outline-variant hover:text-error rounded-lg transition-colors duration-150 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {syl.units.slice(0, 4).map((u) => (
                    <span
                      key={u.code}
                      className="font-mono text-xs bg-surface-container text-on-surface rounded-md px-2 py-1 tabular-nums"
                    >
                      {u.code}: {u.title.split(' ')[0]} ({u.requiredHours}h)
                    </span>
                  ))}
                </div>

                {syl.status === 'Needs Review' && (
                  <div className="pt-2 border-t border-outline-variant/60 flex items-center justify-between gap-3">
                    <p className="text-xs text-on-surface-variant">
                      Unit 5 hours awaiting confirmation
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onConfirmSem3Review(activeSem);
                        setFeedback(`${semester.shortLabel} Unit 5 confirmed and marked Ready.`);
                      }}
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary text-on-secondary text-xs font-semibold hover:opacity-90 transition-opacity shrink-0 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Confirm Units</span>
                    </button>
                  </div>
                )}
              </article>
            )}
          </section>

          {/* 3. Linked Time Table */}
          <section aria-label="Linked timetable" className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-headline text-base font-semibold text-on-surface">
                Time Table
              </h3>
              <span className="text-xs font-semibold text-secondary">
                Linked
              </span>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-surface-container text-primary flex items-center justify-center shrink-0">
                  <CalendarRange className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="flex flex-col min-w-0">
                  <p className="text-sm font-semibold text-on-surface truncate">
                    {semester.timeTable.fileName}
                  </p>
                  <p className="font-mono text-xs text-on-surface-variant tabular-nums">
                    Sheet: {semester.timeTable.sheetName} · {semester.timeTable.slots.length} slots/wk
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenTimeTableModal}
                className="min-h-[40px] px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant hover:bg-surface-container text-xs font-semibold text-primary shrink-0 transition-colors cursor-pointer"
              >
                Change
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: Leave Calendar + Compile CTA */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* 2. Leave Calendar Upload Section */}
          <section aria-label="Leave calendar upload" className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="font-headline text-base font-semibold text-on-surface">
                  Leave Calendar
                </h3>
                <StatusBadge status={leaveDates.length > 0 ? 'Ready' : 'Missing'} />
              </div>
              <span className="font-mono text-xs text-on-surface-variant">
                .xlsx · .ics · .csv
              </span>
            </div>

            {/* Leave Calendar Dropzone */}
            <label
              htmlFor="leave-file-input"
              className="bg-surface-container-low border border-dashed border-outline hover:bg-surface-container rounded-xl p-4 flex items-center justify-between gap-3 cursor-pointer transition-colors duration-150"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-surface-container-lowest border border-outline-variant text-secondary flex items-center justify-center shrink-0">
                  <CalendarOff className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-sm font-semibold text-on-surface">
                    Upload Leave Calendar
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    Holidays, exam days &amp; faculty leave
                  </span>
                </div>
              </div>
              <span className="text-xs font-semibold text-primary shrink-0">
                Browse
              </span>
              <input
                ref={leaveInputRef}
                id="leave-file-input"
                type="file"
                accept=".xlsx,.xls,.ics,.csv"
                onChange={handleLeaveFileChange}
                className="sr-only"
              />
            </label>

            {/* Loaded Leave Calendar Summary & Quick-Add */}
            <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-col min-w-0">
                  <p className="text-sm font-semibold text-on-surface truncate">
                    {settings.leaveFileName}
                  </p>
                  <p className="font-mono text-xs text-on-surface-variant tabular-nums">
                    {leaveDates.length} excluded dates · {settings.academicYear.split('·')[1]?.trim() || 'Odd Sem'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddLeave((prev) => !prev)}
                  className="min-h-[38px] inline-flex items-center gap-1 bg-surface-container-low text-on-surface border border-outline-variant hover:bg-surface-container rounded-lg px-3 py-1.5 text-xs font-semibold shrink-0 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Date</span>
                </button>
              </div>

              {showAddLeave && (
                <div className="bg-surface-container-low border border-outline-variant rounded-lg p-3 flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={newLeaveDate}
                      onChange={(e) => setNewLeaveDate(e.target.value)}
                      aria-label="Leave date"
                      className="flex-1 bg-surface-container-lowest border border-outline-variant rounded-md px-2.5 py-1.5 font-mono text-xs text-on-surface"
                    />
                    <button
                      type="button"
                      onClick={handleSaveLeaveDate}
                      className="min-h-[34px] bg-primary text-on-primary rounded-md px-3 py-1.5 text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                  <input
                    type="text"
                    value={newLeaveLabel}
                    onChange={(e) => setNewLeaveLabel(e.target.value)}
                    placeholder="Reason (e.g. Faculty Leave)"
                    aria-label="Leave reason"
                    className="w-full bg-surface-container-lowest border border-outline-variant rounded-md px-2.5 py-1.5 text-xs text-on-surface"
                  />
                </div>
              )}

              <ul className="flex flex-col gap-2 border-t border-outline-variant pt-3">
                {visibleLeaves.map((lv) => (
                  <li
                    key={lv.id}
                    className="flex items-center justify-between gap-2 group"
                  >
                    <span className="font-mono text-xs text-on-surface tabular-nums">
                      {formatFullDate(lv.date)}
                    </span>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs text-on-surface-variant truncate">
                        {lv.label}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove ${lv.label}`}
                        onClick={() => onRemoveLeaveDate(lv.id)}
                        className="text-on-surface-variant hover:text-error transition-colors p-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              {leaveDates.length > 4 && (
                <button
                  type="button"
                  onClick={() => setShowAllLeaves((prev) => !prev)}
                  className="text-xs font-semibold text-primary text-left hover:underline cursor-pointer"
                >
                  {showAllLeaves ? 'Show fewer dates' : `View all ${leaveDates.length} excluded dates`}
                </button>
              )}
            </article>
          </section>

          {/* Primary Action: Compile Excel Plan */}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              disabled={!syl.hasFile}
              onClick={handleCompile}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 bg-primary text-on-primary hover:bg-primary-container active:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-45 disabled:cursor-not-allowed rounded-lg px-4 py-3 text-sm font-semibold transition-colors duration-150 cursor-pointer"
            >
              <Table2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {syl.hasFile
                  ? `Generate ${semester.shortLabel} Plan (.xlsx)`
                  : 'Upload Syllabus to Generate'}
              </span>
            </button>

            {feedback && (
              <div className="flex items-center justify-between gap-2 bg-secondary-container/60 text-on-secondary-container rounded-lg px-3 py-2 text-xs font-medium">
                <span>{feedback}</span>
                <button
                  type="button"
                  onClick={() => onNavigateTab('plan')}
                  className="font-semibold underline shrink-0 cursor-pointer"
                >
                  View Plan
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
