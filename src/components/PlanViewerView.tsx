import React, { useMemo, useState } from 'react';
import { Download, Search, Share2, Table2 } from 'lucide-react';
import {
  CompiledPlan,
  SemesterConfig,
  SemesterId,
  SlotType,
} from '../types/termgrid';
import { SemesterTabs } from './SemesterTabs';
import { StatusBadge } from './StatusBadge';

interface PlanViewerViewProps {
  activeSem: SemesterId;
  onSelectSem: (sem: SemesterId) => void;
  semester: SemesterConfig;
  plan: CompiledPlan;
  onExportWorkbook: (semId: SemesterId) => string;
  onShareWorkbook: (semId: SemesterId) => Promise<string>;
}

type FilterOption = 'all' | SlotType;

const FILTERS: { id: FilterOption; label: string }[] = [
  { id: 'all', label: 'All Slots' },
  { id: 'theory', label: 'Theory' },
  { id: 'lab', label: 'Practical' },
  { id: 'holiday', label: 'Leaves Skipped' },
];

export const PlanViewerView: React.FC<PlanViewerViewProps> = ({
  activeSem,
  onSelectSem,
  semester,
  plan,
  onExportWorkbook,
  onShareWorkbook,
}) => {
  const [filter, setFilter] = useState<FilterOption>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllRows, setShowAllRows] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return plan.rows.filter((r) => {
      const matchesType = filter === 'all' || r.type === filter;
      const matchesQuery =
        !q ||
        r.topic.toLowerCase().includes(q) ||
        r.dateFormatted.toLowerCase().includes(q) ||
        r.day.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [plan.rows, filter, searchQuery]);

  const visibleRows = showAllRows ? filteredRows : filteredRows.slice(0, 6);

  const handleSelectSem = (sem: SemesterId) => {
    setFeedback(null);
    setShowAllRows(false);
    onSelectSem(sem);
  };

  const handleExport = () => {
    const msg = onExportWorkbook(activeSem);
    setFeedback(msg);
  };

  const handleShare = async () => {
    const msg = await onShareWorkbook(activeSem);
    setFeedback(msg);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page Heading & Semester Selector */}
      <section aria-label="Plan viewer header" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-headline text-xl font-semibold tracking-tight text-on-surface">
            Curricular Plan
          </h2>
          <span className="font-mono text-xs text-secondary tabular-nums">
            {plan.plannedSlotsCount} rows · .xlsx
          </span>
        </div>

        <SemesterTabs
          activeSem={activeSem}
          onSelectSem={handleSelectSem}
          panelId="panel-plan"
        />
      </section>

      <div
        id="panel-plan"
        role="tabpanel"
        aria-labelledby={`tab-${activeSem}`}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left / Main Schedule Rows Column */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          {/* Workbook File Summary Bar */}
          <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                <Table2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="flex flex-col min-w-0">
                <p className="text-sm font-semibold text-on-surface truncate">
                  {plan.filename}
                </p>
                <p className="font-mono text-xs text-on-surface-variant tabular-nums truncate">
                  {semester.syllabus.hasFile
                    ? 'Sheet 1: Schedule · Sheet 2: Units'
                    : `Awaiting ${semester.shortLabel} Syllabus`}
                </p>
              </div>
            </div>
            <StatusBadge status={semester.syllabus.hasFile ? 'Compiled' : 'Draft'} />
          </article>

          {/* Slot Type Filter Strip & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <section
              aria-label="Filter schedule rows"
              className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0"
            >
              {FILTERS.map((f) => {
                const active = filter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setFilter(f.id);
                      setShowAllRows(false);
                    }}
                    className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </section>

            <div className="relative sm:w-56">
              <Search
                className="w-3.5 h-3.5 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter topics or dates"
                aria-label="Filter schedule topics or dates"
                className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg pl-8 pr-3 py-1.5 text-xs text-on-surface placeholder:text-on-surface-variant/70 focus:outline-2 focus:outline-primary"
              />
            </div>
          </div>

          {/* Generated Excel Schedule Preview */}
          <section aria-label="Generated schedule rows" className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-headline text-base font-semibold text-on-surface">
                Excel Row Preview
              </h3>
              <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                Showing {visibleRows.length} of {filteredRows.length}
              </span>
            </div>

            {visibleRows.length === 0 ? (
              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 text-center text-sm text-on-surface-variant">
                No schedule rows match this filter.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {visibleRows.map((row, i) => (
                  <article
                    key={`${row.dateIso}-${row.idx}-${i}`}
                    className="bg-surface-container-lowest border border-outline-variant rounded-xl p-3.5 flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                          #{row.idx}
                        </span>
                        <span className="font-mono text-xs text-on-surface tabular-nums font-medium">
                          {row.dateFormatted}
                        </span>
                        <span className="text-xs text-on-surface-variant truncate">
                          {row.day}
                        </span>
                      </div>
                      <StatusBadge status={row.typeLabel} />
                    </div>
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-sm font-semibold text-on-surface">
                        {row.topic}
                      </p>
                      <span className="font-mono text-xs text-on-surface-variant tabular-nums shrink-0">
                        {row.time}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {filteredRows.length > 6 && (
              <button
                type="button"
                onClick={() => setShowAllRows((prev) => !prev)}
                className="min-h-[40px] w-full bg-surface-container-low hover:bg-surface-container border border-outline-variant rounded-lg text-xs font-semibold text-on-surface transition-colors cursor-pointer"
              >
                {showAllRows
                  ? 'Collapse to first 6 rows'
                  : `Show all ${filteredRows.length} rows`}
              </button>
            )}
          </section>
        </div>

        {/* Right Column: Syllabus Coverage & Export Actions */}
        <div className="lg:col-span-4 flex flex-col gap-5 lg:sticky lg:top-20">
          {/* Unit Allocation Summary */}
          <section
            aria-label="Unit allocation"
            className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-headline text-base font-semibold text-on-surface">
                Syllabus Coverage
              </h3>
              <span className="text-xs font-semibold text-secondary tabular-nums">
                {plan.coverageLabel}
              </span>
            </div>

            {plan.unitCoverages.length === 0 ? (
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Upload a syllabus on the Inputs tab to map unit hours across the {plan.plannedSlotsCount} available semester slots.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {plan.unitCoverages.map((u) => {
                  const pct =
                    u.requiredHours > 0
                      ? Math.min(100, Math.round((u.mappedHours / u.requiredHours) * 100))
                      : 0;
                  return (
                    <div key={u.code} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-on-surface truncate">
                          {u.code} · {u.title}
                        </span>
                        <span className="font-mono text-xs text-on-surface-variant tabular-nums shrink-0">
                          {u.mappedHours} / {u.requiredHours} hrs
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-surface-container-high overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-200 ${
                            u.mapped ? 'bg-secondary' : 'bg-outline-variant'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Primary Export Actions */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 bg-primary text-on-primary hover:bg-primary-container active:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-lg px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Export .xlsx</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-lg px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
              >
                <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Share</span>
              </button>
            </div>

            {feedback && (
              <p className="text-xs font-medium text-secondary text-center">
                {feedback}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
