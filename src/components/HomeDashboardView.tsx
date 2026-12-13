import React, { useState } from 'react';
import {
  BookOpen,
  CalendarCheck,
  CalendarOff,
  CalendarRange,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  Share2,
  Table2,
} from 'lucide-react';
import {
  AcademicSettings,
  ActiveTab,
  CompiledPlan,
  ExportHistoryItem,
  LeaveDate,
  SemesterConfig,
  SemesterId,
} from '../types/termgrid';
import { SemesterTabs } from './SemesterTabs';
import { StatusBadge } from './StatusBadge';

interface HomeDashboardViewProps {
  activeSem: SemesterId;
  onSelectSem: (sem: SemesterId) => void;
  semester: SemesterConfig;
  plan: CompiledPlan;
  leaveDates: LeaveDate[];
  settings: AcademicSettings;
  recentExports: ExportHistoryItem[];
  onNavigateTab: (tab: ActiveTab) => void;
  onOpenTimeTableModal: () => void;
  onGenerateWorkbook: (semId: SemesterId) => string;
  onShareExportItem: (item: ExportHistoryItem) => Promise<void>;
}

export const HomeDashboardView: React.FC<HomeDashboardViewProps> = ({
  activeSem,
  onSelectSem,
  semester,
  plan,
  leaveDates,
  settings,
  recentExports,
  onNavigateTab,
  onOpenTimeTableModal,
  onGenerateWorkbook,
  onShareExportItem,
}) => {
  const [feedback, setFeedback] = useState<string | null>(null);

  const sylStatus = semester.syllabus.status;
  const sylReady = semester.syllabus.hasFile;

  const syllabusDesc = !sylReady
    ? `Upload ${semester.shortLabel} ${settings.department.replace(' Dept', '')} syllabus`
    : sylStatus === 'Needs Review'
    ? `${semester.syllabus.courseCode} ${semester.syllabus.courseTitle} · ${semester.syllabus.units.filter((u) => u.mapped).length} of ${semester.syllabus.units.length} Units mapped`
    : `${semester.syllabus.courseCode} ${semester.syllabus.courseTitle} · ${semester.syllabus.units.length} Units · ${semester.syllabus.topics.length} Topics`;

  const actionDesc = !sylReady
    ? 'Time Table & Leave Calendar loaded. Upload Syllabus to enable Excel export.'
    : sylStatus === 'Needs Review'
    ? `Confirm Unit 5 topic hours before exporting ${Array.from(new Set(semester.timeTable.slots.map((s) => s.dayLabel))).join('–')} Theory & Lab schedule.`
    : `Maps ${semester.syllabus.topics.length} syllabus topics across ${Array.from(new Set(semester.timeTable.slots.map((s) => s.dayLabel))).join(', ')} slots, skipping ${plan.excludedHolidaysCount} leave dates.`;

  const btnLabel = !sylReady
    ? 'Upload Syllabus First'
    : sylStatus === 'Needs Review'
    ? 'Review & Generate (.xlsx)'
    : 'Generate .xlsx Plan';

  const handleGenerate = () => {
    if (!sylReady) return;
    const summary = onGenerateWorkbook(activeSem);
    setFeedback(summary);
  };

  const handleSelectSem = (sem: SemesterId) => {
    setFeedback(null);
    onSelectSem(sem);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Segmented Semester Selector */}
      <section aria-label="Semester selector" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-headline text-xl font-semibold tracking-tight text-on-surface text-balance">
            Curricular Plan Hub
          </h2>
          <span className="font-mono text-xs text-on-surface-variant tabular-nums">
            {settings.dailyWindow}
          </span>
        </div>

        <SemesterTabs
          activeSem={activeSem}
          onSelectSem={handleSelectSem}
          panelId="panel-sem"
        />
      </section>

      {/* Active Semester Panel */}
      <div
        id="panel-sem"
        role="tabpanel"
        aria-labelledby={`tab-${activeSem}`}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left / Primary Column */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Top 2-Metric Summary Strip */}
          <section aria-label="Term metrics" className="grid grid-cols-2 gap-3 items-stretch">
            <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between gap-2 h-full">
              <header className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-on-surface-variant">
                  Teaching Days
                </h3>
                <CalendarCheck className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
              </header>
              <div className="flex flex-col gap-0.5">
                <p className="font-headline text-2xl font-semibold text-on-surface tabular-nums">
                  {plan.teachingDays}
                </p>
                <p className="text-xs text-on-surface-variant tabular-nums">
                  {plan.excludedHolidaysCount} holidays excluded
                </p>
              </div>
            </article>

            <article className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between gap-2 h-full">
              <header className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-on-surface-variant">
                  Planned Slots
                </h3>
                <Clock className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              </header>
              <div className="flex flex-col gap-0.5">
                <p className="font-headline text-2xl font-semibold text-on-surface tabular-nums">
                  {plan.plannedSlotsCount}
                </p>
                <p className="text-xs text-on-surface-variant tabular-nums">
                  {plan.theoryPerWeek} Theory · {plan.labPerWeek} Lab / wk
                </p>
              </div>
            </article>
          </section>

          {/* 3 Required Inputs */}
          <section aria-label="Plan inputs" className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-base font-semibold text-on-surface">
                Plan Inputs
              </h2>
              <span className="text-xs font-semibold text-secondary tabular-nums">
                {plan.readinessCount} of 3 ready
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              {/* Input 1: Time Table */}
              <button
                type="button"
                onClick={onOpenTimeTableModal}
                className="w-full text-left bg-surface-container-lowest border border-outline-variant hover:bg-surface-container-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-xl p-4 flex items-center justify-between gap-3 transition-colors duration-150 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-surface-container-low border border-outline-variant text-primary flex items-center justify-center shrink-0">
                    <CalendarRange className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-title text-base font-semibold text-on-surface">
                        Time Table
                      </h3>
                      <StatusBadge status={semester.timeTable.slots.length > 0 ? 'Ready' : 'Missing'} />
                    </div>
                    <p className="text-xs text-on-surface-variant truncate">
                      {semester.timeTable.fileName} · {semester.timeTable.sheetName}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-on-surface-variant shrink-0" aria-hidden="true" />
              </button>

              {/* Input 2: Syllabus */}
              <button
                type="button"
                onClick={() => onNavigateTab('inputs')}
                className="w-full text-left bg-surface-container-lowest border border-outline-variant hover:bg-surface-container-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-xl p-4 flex items-center justify-between gap-3 transition-colors duration-150 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-surface-container-low border border-outline-variant text-primary flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-title text-base font-semibold text-on-surface">
                        Syllabus
                      </h3>
                      <StatusBadge status={sylStatus} />
                    </div>
                    <p className="text-xs text-on-surface-variant truncate">
                      {syllabusDesc}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-on-surface-variant shrink-0" aria-hidden="true" />
              </button>

              {/* Input 3: Leave Calendar */}
              <button
                type="button"
                onClick={() => onNavigateTab('inputs')}
                className="w-full text-left bg-surface-container-lowest border border-outline-variant hover:bg-surface-container-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-xl p-4 flex items-center justify-between gap-3 transition-colors duration-150 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-surface-container-low border border-outline-variant text-primary flex items-center justify-center shrink-0">
                    <CalendarOff className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-title text-base font-semibold text-on-surface">
                        Leave Calendar
                      </h3>
                      <StatusBadge status={leaveDates.length > 0 ? 'Ready' : 'Missing'} />
                    </div>
                    <p className="text-xs text-on-surface-variant truncate">
                      University Holiday List · {leaveDates.length} Dates
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-on-surface-variant shrink-0" aria-hidden="true" />
              </button>
            </div>
          </section>
        </div>

        {/* Right / Action & Recent Column */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Generate Action Card */}
          <article className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex flex-col gap-3">
            <header className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <h3 className="font-title text-base font-semibold text-on-surface">
                  {semester.shortLabel} Curricular Plan
                </h3>
                <p className="text-xs text-on-surface-variant leading-relaxed text-pretty">
                  {actionDesc}
                </p>
              </div>
              <span className="font-mono text-xs text-on-surface-variant shrink-0">
                .xlsx
              </span>
            </header>

            <footer className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={!sylReady}
                onClick={handleGenerate}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 bg-primary text-on-primary hover:bg-primary-container active:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-45 disabled:cursor-not-allowed rounded-lg px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
              >
                <Table2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{btnLabel}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('plan')}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-lg px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
              >
                <span>Preview</span>
              </button>
            </footer>

            {feedback && (
              <p className="text-xs font-medium text-secondary">
                {feedback}
              </p>
            )}
          </article>

          {/* Recent Excel Plans */}
          <section aria-label="Recent exports" className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-base font-semibold text-on-surface">
                Recent Excel Plans
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab('exports')}
                className="text-xs font-semibold text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
              >
                {recentExports.length} files
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              {recentExports.slice(0, 2).map((item, idx) => (
                <div
                  key={item.id}
                  className="bg-surface-container-lowest border border-outline-variant rounded-xl p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        idx === 0
                          ? 'bg-secondary-container text-on-secondary-container'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <p className="text-sm font-semibold text-on-surface truncate">
                        {item.name}
                      </p>
                      <p className="font-mono text-xs text-on-surface-variant tabular-nums">
                        {item.dateLabel} · {item.sizeLabel} · {item.slotsCount} slots
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Share ${item.name}`}
                    onClick={() => onShareExportItem(item)}
                    className="inline-flex items-center justify-center w-10 h-10 bg-surface-container-low text-on-surface border border-outline-variant hover:bg-surface-container rounded-lg transition-colors duration-150 shrink-0 cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
