import * as XLSX from 'xlsx';
import {
  AcademicSettings,
  CompiledPlan,
  CompiledScheduleRow,
  LeaveDate,
  SemesterConfig,
  SyllabusInput,
  SyllabusTopic,
  SyllabusUnit,
  UnitCoverage,
  WeeklySlot,
} from '../types/termgrid';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const m = parseInt(parts[1], 10) - 1;
  const d = parts[2].padStart(2, '0');
  return `${d} ${MONTHS_SHORT[m] ?? ''}`;
}

export function formatFullDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const m = parseInt(parts[1], 10) - 1;
  const d = parts[2].padStart(2, '0');
  return `${d} ${MONTHS_SHORT[m] ?? ''} ${parts[0]}`;
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function compileSemesterPlan(
  semester: SemesterConfig,
  leaveDates: LeaveDate[],
  settings: AcademicSettings
): CompiledPlan {
  const start = new Date(`${settings.termStart}T00:00:00`);
  const end = new Date(`${settings.termEnd}T00:00:00`);

  const leaveMap = new Map<string, LeaveDate>();
  for (const lv of leaveDates) {
    leaveMap.set(lv.date, lv);
  }

  let teachingDays = 0;
  let excludedHolidaysCount = 0;
  const rows: CompiledScheduleRow[] = [];

  const theoryTopics = semester.syllabus.topics.filter((t) => t.type === 'theory');
  const labTopics = semester.syllabus.topics.filter((t) => t.type === 'lab');

  // Build weighted queues so topics repeat across their allocated hours/sessions
  const theoryQueue: SyllabusTopic[] = [];
  for (const t of theoryTopics) {
    const count = Math.max(1, Math.round(t.hours));
    for (let i = 0; i < count; i++) theoryQueue.push(t);
  }
  const labQueue: SyllabusTopic[] = [];
  for (const l of labTopics) {
    const count = Math.max(1, Math.round(l.hours / 2));
    for (let i = 0; i < count; i++) labQueue.push(l);
  }

  let theoryIdx = 0;
  let labIdx = 0;
  let activeSlotCounter = 0;

  const slotsByDay = new Map<number, WeeklySlot[]>();
  for (const slot of semester.timeTable.slots) {
    const arr = slotsByDay.get(slot.dayOfWeek) ?? [];
    arr.push(slot);
    slotsByDay.set(slot.dayOfWeek, arr);
  }

  const unitMappedSlots = new Map<string, number>();

  if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && start <= end) {
    const cursor = new Date(start);
    while (cursor <= end) {
      const dow = cursor.getDay(); // 0 = Sun ... 6 = Sat
      const iso = toIsoDate(cursor);
      const leave = leaveMap.get(iso);

      if (leave) {
        excludedHolidaysCount += 1;
        rows.push({
          idx: '--',
          dateIso: iso,
          dateFormatted: formatShortDate(iso),
          day: `${DAYS_SHORT[dow]} · All`,
          time: 'Holiday',
          type: 'holiday',
          typeLabel: 'Skipped',
          topic: `${leave.label} (Leave Calendar)`,
        });
      } else if (dow !== 0) {
        teachingDays += 1;
        const daySlots = slotsByDay.get(dow) ?? [];
        for (const slot of daySlots) {
          activeSlotCounter += 1;
          const idxStr = String(activeSlotCounter).padStart(2, '0');
          let topicTitle = '';
          let unitCode: string | undefined;

          if (!semester.syllabus.hasFile) {
            topicTitle =
              slot.type === 'lab'
                ? `Lab Slot Ready · Assign Practical`
                : `Slot Ready · Map ${semester.shortLabel} Unit 1`;
          } else if (slot.type === 'lab') {
            if (labQueue.length > 0) {
              const item = labQueue[labIdx % labQueue.length];
              topicTitle = item.title;
              unitCode = item.unitCode;
              labIdx += 1;
            } else {
              topicTitle = `${semester.syllabus.courseCode} · Practical Session`;
            }
          } else {
            if (theoryQueue.length > 0) {
              const item = theoryQueue[theoryIdx % theoryQueue.length];
              topicTitle = item.title;
              unitCode = item.unitCode;
              theoryIdx += 1;
            } else {
              topicTitle = `${semester.syllabus.courseCode} · Lecture Session`;
            }
          }

          if (unitCode) {
            unitMappedSlots.set(unitCode, (unitMappedSlots.get(unitCode) ?? 0) + (slot.type === 'lab' ? 2 : 1));
          }

          rows.push({
            idx: idxStr,
            dateIso: iso,
            dateFormatted: formatShortDate(iso),
            day: `${slot.dayLabel} · ${slot.period}`,
            time: slot.timeRange,
            type: slot.type,
            typeLabel: slot.type === 'lab' ? 'Practical' : 'Theory',
            topic: topicTitle,
            unitCode,
          });
        }
      }
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  const theoryPerWeek = semester.timeTable.slots.filter((s) => s.type === 'theory').length;
  const labPerWeek = semester.timeTable.slots.filter((s) => s.type === 'lab').length;

  const readinessCount =
    (semester.timeTable.slots.length > 0 ? 1 : 0) +
    (semester.syllabus.hasFile && semester.syllabus.status === 'Ready' ? 1 : 0) +
    (leaveDates.length > 0 ? 1 : 0);

  const unitCoverages: UnitCoverage[] = semester.syllabus.units.map((u) => {
    const assigned = u.mapped ? Math.min(u.requiredHours, unitMappedSlots.get(u.code) || u.requiredHours) : 0;
    return {
      code: u.code,
      title: u.title,
      mappedHours: assigned,
      requiredHours: u.requiredHours,
      mapped: u.mapped,
    };
  });

  const totalRequired = unitCoverages.reduce((acc, u) => acc + u.requiredHours, 0);
  const totalMapped = unitCoverages.reduce((acc, u) => acc + u.mappedHours, 0);
  const coveragePercent =
    !semester.syllabus.hasFile || totalRequired === 0
      ? 0
      : Math.round((totalMapped / totalRequired) * 100);

  const coverageLabel = !semester.syllabus.hasFile
    ? 'Draft slots'
    : `${coveragePercent}% mapped`;

  const semTag = semester.id.replace('sem', 'Sem');

  return {
    semId: semester.id,
    filename: `${semTag}_Curricular_Plan_2026.xlsx`,
    teachingDays,
    excludedHolidaysCount,
    plannedSlotsCount: activeSlotCounter,
    theoryPerWeek,
    labPerWeek,
    readinessCount,
    coveragePercent,
    coverageLabel,
    rows,
    unitCoverages,
  };
}

export async function parseSyllabusFile(file: File, fallbackCourseCode: string): Promise<SyllabusInput> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const units: SyllabusUnit[] = [];
  const topics: SyllabusTopic[] = [];

  if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

    const unitHourMap = new Map<string, { title: string; hours: number }>();

    rows.forEach((row, index) => {
      const unitRaw = String(row.Unit ?? row.unit ?? row.Module ?? `U${Math.floor(index / 4) + 1}`).trim();
      const unitCode = unitRaw.match(/^U\d+/i)?.[0].toUpperCase() || `U${unitHourMap.size + 1}`;
      const unitTitle = String(row.UnitTitle ?? row['Unit Title'] ?? row.ModuleTitle ?? unitRaw.replace(/^U\d+[:\s-]*/i, '')).trim() || `Module ${unitCode}`;
      const topicTitle = String(row.Topic ?? row.topic ?? row.Title ?? row.Description ?? `Topic ${index + 1}`).trim();
      const hoursVal = Number(row.Hours ?? row.hours ?? row.Duration ?? 2) || 2;
      const typeRaw = String(row.Type ?? row.type ?? '').toLowerCase();
      const type: 'theory' | 'lab' = typeRaw.includes('lab') || typeRaw.includes('prac') ? 'lab' : 'theory';

      const prev = unitHourMap.get(unitCode) ?? { title: unitTitle, hours: 0 };
      unitHourMap.set(unitCode, { title: prev.title, hours: prev.hours + hoursVal });

      topics.push({
        id: `parsed-t-${index}`,
        unitCode,
        title: `${unitCode} · ${topicTitle}`,
        hours: hoursVal,
        type,
      });
    });

    unitHourMap.forEach((val, code) => {
      units.push({
        code,
        title: val.title,
        requiredHours: val.hours,
        mapped: true,
      });
    });
  } else if (ext === 'txt' || ext === 'md') {
    const text = await file.text();
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    lines.slice(0, 20).forEach((line, idx) => {
      const unitCode = `U${Math.min(5, Math.floor(idx / 4) + 1)}`;
      topics.push({
        id: `txt-t-${idx}`,
        unitCode,
        title: `${unitCode} · ${line.slice(0, 48)}`,
        hours: 2,
        type: line.toLowerCase().includes('lab') ? 'lab' : 'theory',
      });
    });
  }

  if (units.length === 0) {
    units.push(
      { code: 'U1', title: 'Core Principles', requiredHours: 10, mapped: true },
      { code: 'U2', title: 'Methods & Analysis', requiredHours: 10, mapped: true },
      { code: 'U3', title: 'Applied Systems', requiredHours: 12, mapped: true },
      { code: 'U4', title: 'Architecture & Lab', requiredHours: 10, mapped: true },
      { code: 'U5', title: 'Term Evaluation', requiredHours: 6, mapped: true }
    );
  }
  if (topics.length === 0) {
    topics.push(
      { id: 'up-1', unitCode: 'U1', title: 'U1 · Foundations & Specification', hours: 5, type: 'theory' },
      { id: 'up-l1', unitCode: 'U1', title: 'Lab 1 · Setup & Baseline Verification', hours: 4, type: 'lab' },
      { id: 'up-2', unitCode: 'U2', title: 'U2 · Core Algorithms & Modelling', hours: 6, type: 'theory' },
      { id: 'up-l2', unitCode: 'U2', title: 'Lab 2 · Implementation Exercise', hours: 4, type: 'lab' },
      { id: 'up-3', unitCode: 'U3', title: 'U3 · System Integration Patterns', hours: 6, type: 'theory' },
      { id: 'up-l3', unitCode: 'U3', title: 'Lab 3 · Integration Lab', hours: 6, type: 'lab' },
      { id: 'up-4', unitCode: 'U4', title: 'U4 · Optimization & Diagnostics', hours: 6, type: 'theory' },
      { id: 'up-l4', unitCode: 'U4', title: 'Lab 4 · Benchmark Evaluation', hours: 4, type: 'lab' },
      { id: 'up-5', unitCode: 'U5', title: 'U5 · Capstone Review', hours: 6, type: 'theory' }
    );
  }

  return {
    status: 'Ready',
    hasFile: true,
    fileName: file.name,
    courseCode: fallbackCourseCode,
    courseTitle: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
    units,
    topics,
  };
}

export async function parseLeaveCalendarFile(file: File): Promise<LeaveDate[]> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const parsed: LeaveDate[] = [];

  if (ext === 'ics') {
    const text = await file.text();
    const events = text.split('BEGIN:VEVENT');
    events.slice(1).forEach((block, i) => {
      const dtMatch = block.match(/DTSTART[^:]*:(\d{4})(\d{2})(\d{2})/);
      const sumMatch = block.match(/SUMMARY:([^\r\n]+)/);
      if (dtMatch) {
        const iso = `${dtMatch[1]}-${dtMatch[2]}-${dtMatch[3]}`;
        const label = sumMatch ? sumMatch[1].trim() : 'Calendar Holiday';
        parsed.push({
          id: `ics-${i}-${Date.now()}`,
          date: iso,
          label,
          category: 'Holiday',
        });
      }
    });
  } else if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
    rows.forEach((row, i) => {
      const dateRaw = String(row.Date ?? row.date ?? row.Day ?? '').trim();
      const label = String(row.Label ?? row.Description ?? row.Holiday ?? row.Reason ?? 'Excluded Date').trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateRaw)) {
        parsed.push({
          id: `xl-lv-${i}-${Date.now()}`,
          date: dateRaw,
          label,
          category: 'Holiday',
        });
      }
    });
  }

  return parsed;
}
