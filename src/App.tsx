import { useEffect, useMemo, useState } from 'react';
import {
  FolderOpen,
  Grid2x2,
  Home,
  SlidersHorizontal,
  Table2,
  Upload,
} from 'lucide-react';
import {
  DEFAULT_EXPORTS_HISTORY,
  DEFAULT_LEAVE_DATES,
  DEFAULT_SEMESTERS,
  DEFAULT_SETTINGS,
} from './data/defaultData';
import {
  AcademicSettings,
  ActiveTab,
  ExportHistoryItem,
  LeaveDate,
  SemesterConfig,
  SemesterId,
  WeeklySlot,
} from './types/termgrid';
import {
  compileSemesterPlan,
  formatShortDate,
  parseLeaveCalendarFile,
  parseSyllabusFile,
} from './utils/planCompiler';
import {
  buildCombinedWorkbook,
  buildSemesterWorkbook,
  shareOrDownloadWorkbook,
  triggerBlobDownload,
} from './utils/excelExporter';
import { HomeDashboardView } from './components/HomeDashboardView';
import { InputsManagerView } from './components/InputsManagerView';
import { PlanViewerView } from './components/PlanViewerView';
import { ExportsHistoryView } from './components/ExportsHistoryView';
import { SettingsModal } from './components/SettingsModal';
import { TimeTableModal } from './components/TimeTableModal';

const STORAGE_KEY = 'termgrid_workspace_v1';

interface PersistedState {
  settings: AcademicSettings;
  semesters: Record<SemesterId, SemesterConfig>;
  leaveDates: LeaveDate[];
  exportsHistory: ExportHistoryItem[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.settings && parsed.semesters && parsed.leaveDates && parsed.exportsHistory) {
        return {
          settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
          semesters: { ...DEFAULT_SEMESTERS, ...parsed.semesters },
          leaveDates: parsed.leaveDates,
          exportsHistory: parsed.exportsHistory,
        };
      }
    }
  } catch {
    // Fallback to default state
  }
  return {
    settings: DEFAULT_SETTINGS,
    semesters: DEFAULT_SEMESTERS,
    leaveDates: DEFAULT_LEAVE_DATES,
    exportsHistory: DEFAULT_EXPORTS_HISTORY,
  };
}

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'hub', label: 'Hub' },
  { id: 'inputs', label: 'Inputs' },
  { id: 'plan', label: 'Plan' },
  { id: 'exports', label: 'Exports' },
];

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const [activeTab, setActiveTab] = useState<ActiveTab>('hub');
  const [activeSem, setActiveSem] = useState<SemesterId>('sem1');

  const [settings, setSettings] = useState<AcademicSettings>(initial.settings);
  const [semesters, setSemesters] = useState<Record<SemesterId, SemesterConfig>>(initial.semesters);
  const [leaveDates, setLeaveDates] = useState<LeaveDate[]>(initial.leaveDates);
  const [exportsHistory, setExportsHistory] = useState<ExportHistoryItem[]>(initial.exportsHistory);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [ttModalOpen, setTtModalOpen] = useState(false);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.darkMode]);

  // Persist workspace state
  useEffect(() => {
    try {
      const payload: PersistedState = {
        settings,
        semesters,
        leaveDates,
        exportsHistory,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings, semesters, leaveDates, exportsHistory]);

  const currentSemester = semesters[activeSem];

  const compiledPlans = useMemo(() => {
    return {
      sem1: compileSemesterPlan(semesters.sem1, leaveDates, settings),
      sem3: compileSemesterPlan(semesters.sem3, leaveDates, settings),
      sem5: compileSemesterPlan(semesters.sem5, leaveDates, settings),
    };
  }, [semesters, leaveDates, settings]);

  const currentPlan = compiledPlans[activeSem];

  const recordExportItem = (
    sem: SemesterId | 'all',
    name: string,
    sizeLabel: string,
    slotsCount: number,
    badge: 'Latest' | 'Draft' | 'Bundle'
  ) => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const newItem: ExportHistoryItem = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sem,
      name,
      dateLabel: formatShortDate(todayIso),
      sizeLabel,
      slotsCount,
      badge,
      createdAt: Date.now(),
    };

    setExportsHistory((prev) => [
      newItem,
      ...prev.map((item) =>
        item.sem === sem && item.badge === 'Latest'
          ? { ...item, badge: undefined }
          : item
      ),
    ]);
  };

  const handleGenerateWorkbook = (semId: SemesterId): string => {
    const sem = semesters[semId];
    const plan = compiledPlans[semId];
    const result = buildSemesterWorkbook(plan, sem, leaveDates, settings);
    triggerBlobDownload(result.blob, result.filename);

    const badge = sem.syllabus.status === 'Ready' ? 'Latest' : 'Draft';
    recordExportItem(semId, result.filename, result.sizeLabel, result.slotsCount, badge);

    return `Compiled ${result.filename} (${result.slotsCount} rows · 3 sheets).`;
  };

  const handleShareWorkbook = async (semId: SemesterId): Promise<string> => {
    const sem = semesters[semId];
    const plan = compiledPlans[semId];
    const result = buildSemesterWorkbook(plan, sem, leaveDates, settings);
    const mode = await shareOrDownloadWorkbook(result.blob, result.filename);
    return mode === 'shared'
      ? `Shared ${result.filename}.`
      : `Downloaded ${result.filename} (${result.slotsCount} rows).`;
  };

  const handleShareExportItem = async (item: ExportHistoryItem): Promise<void> => {
    if (item.sem === 'all') {
      const readySems = Object.values(semesters).filter((s) => s.syllabus.hasFile);
      const res = buildCombinedWorkbook(
        readySems.length > 0 ? readySems : [semesters.sem1],
        leaveDates,
        settings
      );
      await shareOrDownloadWorkbook(res.blob, item.name);
      return;
    }

    const sem = semesters[item.sem];
    const plan = compiledPlans[item.sem];
    const res = buildSemesterWorkbook(plan, sem, leaveDates, settings);
    await shareOrDownloadWorkbook(res.blob, item.name);
  };

  const handleDeleteExportItem = (id: string) => {
    setExportsHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleRegenerateAll = (): string => {
    const readySems = (['sem1', 'sem3', 'sem5'] as SemesterId[])
      .map((id) => semesters[id])
      .filter((s) => s.syllabus.hasFile);

    if (readySems.length === 0) {
      return 'Upload at least one syllabus before batch regenerating.';
    }

    const combined = buildCombinedWorkbook(readySems, leaveDates, settings);
    triggerBlobDownload(combined.blob, combined.filename);
    recordExportItem('all', combined.filename, combined.sizeLabel, combined.slotsCount, 'Bundle');

    return `Rebuilt ${readySems.map((s) => s.shortLabel).join(' and ')} into ${combined.filename} (${combined.slotsCount} slots).`;
  };

  const handleUploadSyllabus = async (semId: SemesterId, file: File) => {
    const parsed = await parseSyllabusFile(file, semesters[semId].syllabus.courseCode);
    setSemesters((prev) => ({
      ...prev,
      [semId]: {
        ...prev[semId],
        syllabus: parsed,
      },
    }));
  };

  const handleRemoveSyllabus = (semId: SemesterId) => {
    setSemesters((prev) => ({
      ...prev,
      [semId]: {
        ...prev[semId],
        syllabus: {
          ...prev[semId].syllabus,
          status: 'Missing',
          hasFile: false,
          fileName: '',
          units: [],
          topics: [],
        },
      },
    }));
  };

  const handleConfirmSem3Review = (semId: SemesterId) => {
    setSemesters((prev) => {
      const target = prev[semId];
      const updatedUnits = target.syllabus.units.map((u) => ({
        ...u,
        title: u.title.replace(' (Pending)', ''),
        mapped: true,
      }));
      const hasU5Topics = target.syllabus.topics.some((t) => t.unitCode === 'U5');
      const updatedTopics = hasU5Topics
        ? target.syllabus.topics
        : [
            ...target.syllabus.topics,
            { id: `${semId}-t-u5`, unitCode: 'U5', title: 'U5 · QuickSort, Radix & Tries', hours: 6, type: 'theory' as const },
            { id: `${semId}-l-u5`, unitCode: 'U5', title: 'Lab 5 · Trie Autocomplete Lab', hours: 4, type: 'lab' as const },
          ];

      return {
        ...prev,
        [semId]: {
          ...target,
          syllabus: {
            ...target.syllabus,
            status: 'Ready',
            units: updatedUnits,
            topics: updatedTopics,
          },
        },
      };
    });
  };

  const handleLoadSampleSem5 = () => {
    setSemesters((prev) => ({
      ...prev,
      sem5: {
        ...prev.sem5,
        syllabus: {
          status: 'Ready',
          hasFile: true,
          fileName: 'CS-501_OS_Networks_2026.pdf',
          courseCode: 'CS-501',
          courseTitle: 'OS & Networks',
          units: [
            { code: 'U1', title: 'Process & Threads', requiredHours: 12, mapped: true },
            { code: 'U2', title: 'CPU Scheduling & Sync', requiredHours: 12, mapped: true },
            { code: 'U3', title: 'Memory & Virtualization', requiredHours: 12, mapped: true },
            { code: 'U4', title: 'TCP/IP & Socket Layers', requiredHours: 12, mapped: true },
            { code: 'U5', title: 'Distributed File Systems', requiredHours: 10, mapped: true },
          ],
          topics: [
            { id: 's5-t1', unitCode: 'U1', title: 'U1 · Kernel Architecture & Syscalls', hours: 6, type: 'theory' },
            { id: 's5-l1', unitCode: 'U1', title: 'Lab 1 · POSIX Fork & Pipe Lab', hours: 4, type: 'lab' },
            { id: 's5-t2', unitCode: 'U2', title: 'U2 · Mutexes, Semaphores & Deadlock', hours: 6, type: 'theory' },
            { id: 's5-l2', unitCode: 'U2', title: 'Lab 2 · Producer-Consumer Threads', hours: 4, type: 'lab' },
            { id: 's5-t3', unitCode: 'U3', title: 'U3 · Paging & Page Replacement', hours: 6, type: 'theory' },
            { id: 's5-l3', unitCode: 'U3', title: 'Lab 3 · Virtual Memory Simulator', hours: 4, type: 'lab' },
            { id: 's5-t4', unitCode: 'U4', title: 'U4 · Routing & Congestion Control', hours: 6, type: 'theory' },
            { id: 's5-l4', unitCode: 'U4', title: 'Lab 4 · TCP Socket Server Lab', hours: 4, type: 'lab' },
            { id: 's5-t5', unitCode: 'U5', title: 'U5 · Consensus & Replication', hours: 6, type: 'theory' },
          ],
        },
      },
    }));
  };

  const handleUploadLeaveCalendar = async (file: File): Promise<number> => {
    const parsed = await parseLeaveCalendarFile(file);
    setSettings((prev) => ({ ...prev, leaveFileName: file.name }));
    if (parsed.length > 0) {
      setLeaveDates(parsed);
    }
    return parsed.length;
  };

  const handleAddLeaveDate = (date: string, label: string) => {
    setLeaveDates((prev) => {
      const next = [
        ...prev,
        {
          id: `lv-${Date.now()}`,
          date,
          label,
          category: 'Faculty Leave' as const,
        },
      ];
      return next.sort((a, b) => a.date.localeCompare(b.date));
    });
  };

  const handleRemoveLeaveDate = (id: string) => {
    setLeaveDates((prev) => prev.filter((l) => l.id !== id));
  };

  const handleUpdateTimeTableSlots = (fileName: string, slots: WeeklySlot[]) => {
    setSemesters((prev) => ({
      ...prev,
      [activeSem]: {
        ...prev[activeSem],
        timeTable: {
          ...prev[activeSem].timeTable,
          fileName,
          slots,
        },
      },
    }));
  };

  const handleResetDefaults = () => {
    localStorage.removeItem(STORAGE_KEY);
    setSettings(DEFAULT_SETTINGS);
    setSemesters(DEFAULT_SEMESTERS);
    setLeaveDates(DEFAULT_LEAVE_DATES);
    setExportsHistory(DEFAULT_EXPORTS_HISTORY);
    setActiveSem('sem1');
    setActiveTab('hub');
  };

  const renderMobileNavIcon = (id: ActiveTab, isActive: boolean) => {
    const strokeWidth = isActive ? 2.25 : 1.75;
    switch (id) {
      case 'hub':
        return <Home className="w-5 h-5" strokeWidth={strokeWidth} aria-hidden="true" />;
      case 'inputs':
        return <Upload className="w-5 h-5" strokeWidth={strokeWidth} aria-hidden="true" />;
      case 'plan':
        return <Table2 className="w-5 h-5" strokeWidth={strokeWidth} aria-hidden="true" />;
      case 'exports':
        return <FolderOpen className="w-5 h-5" strokeWidth={strokeWidth} aria-hidden="true" />;
    }
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-sm border-b border-outline-variant">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 sm:gap-8">
          {/* Brand Zone */}
          <button
            type="button"
            onClick={() => setActiveTab('hub')}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-lg"
          >
            <div className="w-9 h-9 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0">
              <Grid2x2 className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-base font-semibold text-on-surface leading-tight whitespace-nowrap">
                TermGrid
              </span>
              <span className="font-mono text-[11px] text-on-surface-variant tabular-nums whitespace-nowrap">
                {settings.academicYear}
              </span>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-2 px-1 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'text-primary border-primary'
                      : 'text-on-surface-variant border-transparent hover:text-on-surface'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Action Zone */}
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="inline-flex items-center bg-surface-container text-on-surface rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap">
              {settings.department}
            </span>
            <button
              type="button"
              aria-label="Academic calendar settings"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center justify-center w-10 h-10 bg-surface-container-low text-on-surface border border-outline-variant hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-lg transition-colors duration-150 cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 pb-24 md:pb-10">
        {activeTab === 'hub' && (
          <HomeDashboardView
            activeSem={activeSem}
            onSelectSem={setActiveSem}
            semester={currentSemester}
            plan={currentPlan}
            leaveDates={leaveDates}
            settings={settings}
            recentExports={exportsHistory}
            onNavigateTab={setActiveTab}
            onOpenTimeTableModal={() => setTtModalOpen(true)}
            onGenerateWorkbook={handleGenerateWorkbook}
            onShareExportItem={handleShareExportItem}
          />
        )}

        {activeTab === 'inputs' && (
          <InputsManagerView
            activeSem={activeSem}
            onSelectSem={setActiveSem}
            semester={currentSemester}
            plan={currentPlan}
            leaveDates={leaveDates}
            settings={settings}
            onUploadSyllabus={handleUploadSyllabus}
            onRemoveSyllabus={handleRemoveSyllabus}
            onConfirmSem3Review={handleConfirmSem3Review}
            onLoadSampleSem5={handleLoadSampleSem5}
            onUploadLeaveCalendar={handleUploadLeaveCalendar}
            onAddLeaveDate={handleAddLeaveDate}
            onRemoveLeaveDate={handleRemoveLeaveDate}
            onOpenTimeTableModal={() => setTtModalOpen(true)}
            onGenerateWorkbook={handleGenerateWorkbook}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'plan' && (
          <PlanViewerView
            activeSem={activeSem}
            onSelectSem={setActiveSem}
            semester={currentSemester}
            plan={currentPlan}
            onExportWorkbook={handleGenerateWorkbook}
            onShareWorkbook={handleShareWorkbook}
          />
        )}

        {activeTab === 'exports' && (
          <ExportsHistoryView
            exportsHistory={exportsHistory}
            onShareExportItem={handleShareExportItem}
            onDeleteExportItem={handleDeleteExportItem}
            onRegenerateAll={handleRegenerateAll}
            onNavigateTab={setActiveTab}
          />
        )}
      </main>

      {/* Mobile Bottom App Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface-container-lowest/95 backdrop-blur-sm border-t border-outline-variant px-2 py-1.5 grid grid-cols-4 gap-1"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 py-1 rounded-lg transition-colors duration-150 cursor-pointer ${
                isActive
                  ? 'text-primary'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {renderMobileNavIcon(item.id, isActive)}
              <span className="text-[11px] font-semibold leading-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <SettingsModal
        key={settingsOpen ? 'settings-open' : 'settings-closed'}
        isOpen={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={setSettings}
        onResetDefaults={handleResetDefaults}
      />

      <TimeTableModal
        key={`${activeSem}-${ttModalOpen ? 'open' : 'closed'}`}
        isOpen={ttModalOpen}
        semester={currentSemester}
        onClose={() => setTtModalOpen(false)}
        onUpdateSlots={handleUpdateTimeTableSlots}
      />
    </div>
  );
}
