import * as XLSX from 'xlsx';
import {
  AcademicSettings,
  CompiledPlan,
  LeaveDate,
  SemesterConfig,
} from '../types/termgrid';
import { compileSemesterPlan } from './planCompiler';

export interface GeneratedWorkbookResult {
  blob: Blob;
  filename: string;
  sizeLabel: string;
  slotsCount: number;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = Math.max(1, Math.round(bytes / 1024));
  return `${kb} KB`;
}

export function buildSemesterWorkbook(
  plan: CompiledPlan,
  semester: SemesterConfig,
  leaveDates: LeaveDate[],
  settings: AcademicSettings
): GeneratedWorkbookResult {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Schedule
  const scheduleSheetRows = plan.rows.map((r) => ({
    'Slot #': r.idx,
    Date: r.dateFormatted,
    'ISO Date': r.dateIso,
    'Day & Period': r.day,
    Timing: r.time,
    Type: r.typeLabel,
    'Syllabus Topic / Note': r.topic,
    Unit: r.unitCode ?? '-',
  }));
  const wsSchedule = XLSX.utils.json_to_sheet(scheduleSheetRows);
  wsSchedule['!cols'] = [
    { wch: 8 },
    { wch: 10 },
    { wch: 12 },
    { wch: 16 },
    { wch: 14 },
    { wch: 12 },
    { wch: 42 },
    { wch: 8 },
  ];
  XLSX.utils.book_append_sheet(wb, wsSchedule, 'Schedule');

  // Sheet 2: Units
  const unitsSheetRows = plan.unitCoverages.map((u) => ({
    'Unit Code': u.code,
    'Unit Title': u.title,
    'Mapped Hours': u.mappedHours,
    'Required Hours': u.requiredHours,
    Status: u.mapped ? 'Mapped' : 'Pending Review',
  }));
  const wsUnits = XLSX.utils.json_to_sheet(unitsSheetRows);
  wsUnits['!cols'] = [{ wch: 12 }, { wch: 30 }, { wch: 14 }, { wch: 16 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, wsUnits, 'Units');

  // Sheet 3: Leave Calendar
  const leaveSheetRows = leaveDates.map((l) => ({
    Date: l.date,
    Reason: l.label,
    Category: l.category,
    'Academic Year': settings.academicYear,
    Course: `${semester.syllabus.courseCode} ${semester.syllabus.courseTitle}`,
  }));
  const wsLeave = XLSX.utils.json_to_sheet(leaveSheetRows);
  wsLeave['!cols'] = [{ wch: 14 }, { wch: 28 }, { wch: 16 }, { wch: 24 }, { wch: 28 }];
  XLSX.utils.book_append_sheet(wb, wsLeave, 'Leave Calendar');

  const outArray = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  const blob = new Blob([outArray], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  return {
    blob,
    filename: plan.filename,
    sizeLabel: formatFileSize(blob.size),
    slotsCount: plan.plannedSlotsCount,
  };
}

export function buildCombinedWorkbook(
  semesters: SemesterConfig[],
  leaveDates: LeaveDate[],
  settings: AcademicSettings
): GeneratedWorkbookResult {
  const wb = XLSX.utils.book_new();
  let totalSlots = 0;

  for (const sem of semesters) {
    const plan = compileSemesterPlan(sem, leaveDates, settings);
    totalSlots += plan.plannedSlotsCount;
    const rows = plan.rows.map((r) => ({
      'Slot #': r.idx,
      Date: r.dateFormatted,
      'Day & Period': r.day,
      Timing: r.time,
      Type: r.typeLabel,
      Topic: r.topic,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [{ wch: 8 }, { wch: 10 }, { wch: 16 }, { wch: 14 }, { wch: 12 }, { wch: 42 }];
    XLSX.utils.book_append_sheet(wb, ws, sem.shortLabel);
  }

  const outArray = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  const blob = new Blob([outArray], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  return {
    blob,
    filename: 'AY2026_Combined_CS_Plan.xlsx',
    sizeLabel: formatFileSize(blob.size),
    slotsCount: totalSlots,
  };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function shareOrDownloadWorkbook(
  blob: Blob,
  filename: string
): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], filename, {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: filename,
        text: `TermGrid Curricular Plan workbook: ${filename}`,
        files: [file],
      });
      return 'shared';
    } catch {
      // User cancelled or share failed; fall back to download
    }
  }

  triggerBlobDownload(blob, filename);
  return 'downloaded';
}
