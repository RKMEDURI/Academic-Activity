import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  FolderX,
  RefreshCw,
  Share2,
  Trash2,
} from 'lucide-react';
import { ActiveTab, ExportHistoryItem, SemesterId } from '../types/termgrid';
import { StatusBadge } from './StatusBadge';

interface ExportsHistoryViewProps {
  exportsHistory: ExportHistoryItem[];
  onShareExportItem: (item: ExportHistoryItem) => Promise<void>;
  onDeleteExportItem: (id: string) => void;
  onRegenerateAll: () => string;
  onNavigateTab: (tab: ActiveTab) => void;
}

type ExportFilter = 'all' | SemesterId;

const FILTERS: { id: ExportFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'sem1', label: 'Sem 1' },
  { id: 'sem3', label: 'Sem 3' },
  { id: 'sem5', label: 'Sem 5' },
];

export const ExportsHistoryView: React.FC<ExportsHistoryViewProps> = ({
  exportsHistory,
  onShareExportItem,
  onDeleteExportItem,
  onRegenerateAll,
  onNavigateTab,
}) => {
  const [filter, setFilter] = useState<ExportFilter>('all');
  const [feedback, setFeedback] = useState<string | null>(null);

  const visibleFiles = useMemo(() => {
    return exportsHistory.filter((f) => filter === 'all' || f.sem === filter);
  }, [exportsHistory, filter]);

  const handleShare = async (item: ExportHistoryItem) => {
    await onShareExportItem(item);
    setFeedback(`Prepared & downloaded ${item.name}.`);
  };

  const handleDelete = (item: ExportHistoryItem) => {
    onDeleteExportItem(item.id);
    setFeedback(`Removed ${item.name} from history.`);
  };

  const handleRegenerateAll = () => {
    const msg = onRegenerateAll();
    setFeedback(msg);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page Heading & Filter Strip */}
      <section aria-label="Exports header" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-headline text-xl font-semibold tracking-tight text-on-surface">
            Exports History
          </h2>
          <span className="font-mono text-xs text-on-surface-variant tabular-nums">
            {visibleFiles.length} {visibleFiles.length === 1 ? 'file' : 'files'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setFilter(f.id);
                  setFeedback(null);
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
        </div>
      </section>

      {feedback && (
        <div
          role="status"
          className="bg-secondary-container text-on-secondary-container rounded-lg px-4 py-2.5 text-xs font-medium"
        >
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Exported Workbooks List */}
        <section aria-label="Exported workbooks" className="lg:col-span-8 flex flex-col gap-2.5">
          {visibleFiles.length === 0 ? (
            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 flex flex-col items-center gap-2 text-center">
              <FolderX className="w-7 h-7 text-on-surface-variant" aria-hidden="true" />
              <p className="font-title text-base font-semibold text-on-surface">
                No spreadsheets for this filter
              </p>
              <p className="text-xs text-on-surface-variant">
                Generate a new Curricular Plan from the Hub or Plan tab.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('hub')}
                className="mt-2 min-h-[38px] px-4 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-primary hover:bg-surface-container transition-colors cursor-pointer"
              >
                Go to Hub
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {visibleFiles.map((item) => (
                <article
                  key={item.id}
                  className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                      <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-on-surface truncate">
                          {item.name}
                        </p>
                        {item.badge && <StatusBadge status={item.badge} />}
                      </div>
                      <p className="font-mono text-xs text-on-surface-variant tabular-nums">
                        {item.dateLabel} · {item.sizeLabel} · {item.slotsCount} slots
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Share ${item.name}`}
                      onClick={() => handleShare(item)}
                      className="inline-flex items-center justify-center w-10 h-10 bg-surface-container-low text-on-surface border border-outline-variant hover:bg-surface-container rounded-lg transition-colors duration-150 cursor-pointer"
                    >
                      <Share2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${item.name}`}
                      onClick={() => handleDelete(item)}
                      className="inline-flex items-center justify-center w-10 h-10 bg-surface-container-low text-on-surface-variant border border-outline-variant hover:text-error rounded-lg transition-colors duration-150 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Batch Regenerate CTA Panel */}
        <aside className="lg:col-span-4 bg-surface-container-low border border-outline-variant rounded-xl p-4 flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h3 className="font-title text-base font-semibold text-on-surface">
              Batch Compilation
            </h3>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Rebuild individual ready semester schedules and compile a unified departmental workbook.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRegenerateAll}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 bg-primary text-on-primary hover:bg-primary-container active:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-lg px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Regenerate All Ready (.xlsx)</span>
          </button>
        </aside>
      </div>
    </div>
  );
};
