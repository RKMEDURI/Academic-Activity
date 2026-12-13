export type SemesterId = 'sem1' | 'sem3' | 'sem5';
export type ActiveTab = 'hub' | 'inputs' | 'plan' | 'exports';
export type InputStatus = 'Ready' | 'Needs Review' | 'Missing';
export type SlotType = 'theory' | 'lab' | 'holiday';

export interface SyllabusTopic {
  id: string;
  unitCode: string;
  title: string;
  hours: number;
  type: 'theory' | 'lab';
}

export interface SyllabusUnit {
  code: string;
  title: string;
  requiredHours: number;
  mapped: boolean;
}

export interface SyllabusInput {
  status: InputStatus;
  hasFile: boolean;
  fileName: string;
  courseCode: string;
  courseTitle: string;
  units: SyllabusUnit[];
  topics: SyllabusTopic[];
}

export interface WeeklySlot {
  id: string;
  dayOfWeek: number; // 1 = Mon ... 6 = Sat
  dayLabel: string;
  period: string;
  timeRange: string;
  type: 'theory' | 'lab';
}

export interface TimeTableInput {
  fileName: string;
  sheetName: string;
  slots: WeeklySlot[];
}

export interface LeaveDate {
  id: string;
  date: string; // YYYY-MM-DD
  label: string;
  category: 'Holiday' | 'Exam' | 'Faculty Leave';
}

export interface SemesterConfig {
  id: SemesterId;
  label: string;
  shortLabel: string;
  syllabus: SyllabusInput;
  timeTable: TimeTableInput;
}

export interface CompiledScheduleRow {
  idx: string;
  dateIso: string;
  dateFormatted: string;
  day: string;
  time: string;
  type: SlotType;
  typeLabel: 'Theory' | 'Practical' | 'Skipped';
  topic: string;
  unitCode?: string;
}

export interface UnitCoverage {
  code: string;
  title: string;
  mappedHours: number;
  requiredHours: number;
  mapped: boolean;
}

export interface CompiledPlan {
  semId: SemesterId;
  filename: string;
  teachingDays: number;
  excludedHolidaysCount: number;
  plannedSlotsCount: number;
  theoryPerWeek: number;
  labPerWeek: number;
  readinessCount: number;
  coveragePercent: number;
  coverageLabel: string;
  rows: CompiledScheduleRow[];
  unitCoverages: UnitCoverage[];
}

export interface ExportHistoryItem {
  id: string;
  sem: SemesterId | 'all';
  name: string;
  dateLabel: string;
  sizeLabel: string;
  slotsCount: number;
  badge?: 'Latest' | 'Draft' | 'Bundle';
  createdAt: number;
}

export interface AcademicSettings {
  academicYear: string;
  department: string;
  dailyWindow: string;
  termStart: string; // YYYY-MM-DD
  termEnd: string;   // YYYY-MM-DD
  leaveFileName: string;
  darkMode: boolean;
}
