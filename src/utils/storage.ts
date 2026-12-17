import {
  APP_PACKAGE_ID,
  APP_VERSION,
  CURRENT_SCHEMA_VERSION,
  STORAGE_KEY,
} from '../constants/appInfo';
import type {
  ActiveSession,
  AppRootState,
  AttendanceRecord,
  BackupEnvelope,
  BranchSemesterProfile,
  DayIndex,
  SecurityPreferences,
  StudentRoll,
  SubjectItem,
  TemplateBlock,
  ThemePreference,
  TimeSlot,
  TimetableEntry,
} from '../types/attendance';
import {createTimeSlot, getTodayISO, resolveAutoSlotAndSubject} from './timeSlots';

export function sortRollsNaturally(students: StudentRoll[]): StudentRoll[] {
  return [...students].sort((a, b) =>
    a.roll.localeCompare(b.roll, undefined, {numeric: true, sensitivity: 'base'})
  );
}

export function createDefaultTimeSlots(): TimeSlot[] {
  return [
    createTimeSlot('09:00', '10:00', 'slot_0900_1000'),
    createTimeSlot('10:00', '11:00', 'slot_1000_1100'),
    createTimeSlot('11:00', '12:00', 'slot_1100_1200'),
    createTimeSlot('12:00', '13:00', 'slot_1200_1300'),
    createTimeSlot('13:00', '14:00', 'slot_1300_1400'),
    createTimeSlot('14:00', '15:00', 'slot_1400_1500'),
    createTimeSlot('15:00', '17:00', 'slot_1500_1700'),
  ];
}

export function createDefaultTemplate(): TemplateBlock[] {
  return [
    {id: 'blk_institute', type: 'institute', label: 'Institute Name', enabled: false},
    {
      id: 'blk_title',
      type: 'title',
      label: 'Header Title',
      enabled: false,
      customText: 'Attendance Report',
    },
    {id: 'blk_context', type: 'context', label: 'Branch · Sem · Batch', enabled: true},
    {id: 'blk_subject', type: 'subject', label: 'Subject', enabled: true},
    {id: 'blk_date', type: 'date', label: 'Date', enabled: true},
    {id: 'blk_time', type: 'time', label: 'Time Slot', enabled: true},
    {id: 'blk_spacer', type: 'spacer', label: 'Blank Spacer Line', enabled: false},
    {id: 'blk_rolls', type: 'rolls', label: 'Roll Number List', enabled: true},
    {id: 'blk_count', type: 'count', label: 'Student Count', enabled: true},
    {
      id: 'blk_footer',
      type: 'footer',
      label: 'Custom Footer',
      enabled: false,
      customText: 'Sent via OpenAttendance',
    },
  ];
}

export function createEmptyTimetable(): Record<DayIndex, TimetableEntry[]> {
  return {0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: []};
}

export function createSessionForProfile(
  profile: Pick<BranchSemesterProfile, 'timeSlots' | 'weeklyTimetable' | 'subjects'>
): ActiveSession {
  const auto = resolveAutoSlotAndSubject(profile);
  const firstActiveSubject = profile.subjects.find((s) => s.active)?.id ?? 'custom';
  return {
    date: getTodayISO(),
    selectedSlotId: auto.slotId,
    customStartTime: '09:00',
    customEndTime: '10:00',
    selectedSubjectId: auto.subjectId ?? firstActiveSubject,
    customSubjectName: '',
    reportType: 'A',
    marks: {},
    serialIndex: 0,
    manualLogs: [],
    editingHistoryId: null,
  };
}

const SAMPLE_ROLLS: string[] = [
  '63', '66', '67', '68', '69', '70', '71', '73', '74', '75', '76', '78', '79', '80',
  '81', '82', '83', '84', '85', '86', '87', '90', '91', '92', '94', '95', '96', '97',
  '99', '100', '101', '102', '103', '104', '105', '106', '107', '108', '109', '110',
  '111', '112', '113', '114', '116', '118', '119', '120', '121', '122', '123', '124',
  '125', '126', '301', '302', '303', '304', '306', '401', '601', '602', '603', '604',
  '605', '606', '607', '608', '609', '610', '611', '612',
  '2023-C-3', '2023-C-301', '2024-CL-403',
];

export function createSampleProfile(): BranchSemesterProfile {
  const subjects: SubjectItem[] = [
    {id: 'sub_surveying', name: 'Basic Surveying', active: true},
    {id: 'sub_concrete', name: 'Concrete Technology', active: true},
    {id: 'sub_som', name: 'Strength of Material', active: true},
    {id: 'sub_bcm', name: 'Building Construction and Material', active: true},
    {id: 'sub_wre', name: 'Water Resource Engineering', active: true},
  ];
  const timeSlots = createDefaultTimeSlots();
  const weeklyTimetable: Record<DayIndex, TimetableEntry[]> = {
    0: [],
    1: [
      {slotId: 'slot_0900_1000', subjectId: 'sub_surveying'},
      {slotId: 'slot_1000_1100', subjectId: 'sub_concrete'},
      {slotId: 'slot_1300_1400', subjectId: 'sub_som'},
    ],
    2: [
      {slotId: 'slot_0900_1000', subjectId: 'sub_bcm'},
      {slotId: 'slot_1100_1200', subjectId: 'sub_wre'},
      {slotId: 'slot_1400_1500', subjectId: 'sub_surveying'},
    ],
    3: [
      {slotId: 'slot_1000_1100', subjectId: 'sub_som'},
      {slotId: 'slot_1300_1400', subjectId: 'sub_concrete'},
    ],
    4: [
      {slotId: 'slot_0900_1000', subjectId: 'sub_wre'},
      {slotId: 'slot_1100_1200', subjectId: 'sub_bcm'},
    ],
    5: [
      {slotId: 'slot_1000_1100', subjectId: 'sub_surveying'},
      {slotId: 'slot_1300_1400', subjectId: 'sub_wre'},
    ],
    6: [],
  };

  const baseProfile = {
    id: 'profile_default_sample',
    instituteName: 'Polytechnic Institute of Engineering',
    branch: 'Civil Engineering',
    batch: '2024-27',
    semesterNumber: 3,
    label: 'Civil Engineering · Sem 3',
    students: sortRollsNaturally(SAMPLE_ROLLS.map((roll) => ({roll, active: true}))),
    subjects,
    timeSlots,
    weeklyTimetable,
    reportTemplate: createDefaultTemplate(),
    history: [] as AttendanceRecord[],
  };

  return {
    ...baseProfile,
    session: createSessionForProfile(baseProfile),
  };
}

export function createBlankProfile(params: {
  instituteName: string;
  branch: string;
  batch: string;
  semesterNumber: number;
  subjects?: SubjectItem[];
  students?: StudentRoll[];
  timeSlots?: TimeSlot[];
  weeklyTimetable?: Record<DayIndex, TimetableEntry[]>;
}): BranchSemesterProfile {
  const subjects =
    params.subjects && params.subjects.length > 0
      ? params.subjects
      : [{id: `sub_${Date.now()}`, name: 'General Lecture', active: true}];
  const timeSlots =
    params.timeSlots && params.timeSlots.length > 0
      ? params.timeSlots
      : createDefaultTimeSlots();
  const weeklyTimetable = params.weeklyTimetable ?? createEmptyTimetable();
  const students = sortRollsNaturally(params.students ?? []);
  const branchClean = params.branch.trim() || 'General Branch';
  const baseProfile = {
    id: `profile_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    instituteName: params.instituteName.trim(),
    branch: branchClean,
    batch: params.batch.trim(),
    semesterNumber: params.semesterNumber,
    label: `${branchClean} · Sem ${params.semesterNumber}`,
    students,
    subjects,
    timeSlots,
    weeklyTimetable,
    reportTemplate: createDefaultTemplate(),
    history: [] as AttendanceRecord[],
  };
  return {
    ...baseProfile,
    session: createSessionForProfile(baseProfile),
  };
}

export function generateBatchRolls(
  start: number,
  end: number,
  prefix = '',
  padLength = 0
): StudentRoll[] {
  const low = Math.min(start, end);
  const high = Math.max(start, end);
  const out: StudentRoll[] = [];
  for (let i = low; i <= high && out.length < 500; i++) {
    const numStr = padLength > 0 ? String(i).padStart(padLength, '0') : String(i);
    out.push({roll: `${prefix}${numStr}`, active: true});
  }
  return out;
}

export function createDefaultSecurityPreferences(): SecurityPreferences {
  return {
    pinEnabled: false,
    pinHash: null,
    pinSalt: null,
    lockOnResume: false,
    attendanceThreshold: 75,
  };
}

function sanitizeSecurityPreferences(
  raw?: Partial<SecurityPreferences>
): SecurityPreferences {
  const defaults = createDefaultSecurityPreferences();
  const hasValidHash =
    typeof raw?.pinHash === 'string' &&
    raw.pinHash.length >= 16 &&
    typeof raw?.pinSalt === 'string' &&
    raw.pinSalt.length >= 8;
  const thresholdNum = Number(raw?.attendanceThreshold);
  const cleanThreshold =
    Number.isFinite(thresholdNum) && thresholdNum >= 1 && thresholdNum <= 100
      ? Math.round(thresholdNum)
      : defaults.attendanceThreshold;

  return {
    pinEnabled: Boolean(raw?.pinEnabled && hasValidHash),
    pinHash: hasValidHash ? (raw?.pinHash as string) : null,
    pinSalt: hasValidHash ? (raw?.pinSalt as string) : null,
    lockOnResume: Boolean(raw?.lockOnResume),
    attendanceThreshold: cleanThreshold,
  };
}

function resolveMigratedTheme(
  rawTheme: unknown,
  previousSchemaVersion: number
): ThemePreference {
  if (rawTheme === 'system') return 'system';
  if (rawTheme === 'dark') return 'dark';
  if (rawTheme === 'light') {
    // v1.0.0 hardcoded 'light' even on dark-mode devices. Upgrade untouched v1 light to 'system'.
    return previousSchemaVersion < 2 ? 'system' : 'light';
  }
  return 'system';
}

/**
 * Safely migrates legacy HTML prototype storage keys if present on an upgraded device.
 */
function tryMigrateLegacyPrototype(): AppRootState | null {
  try {
    const rawSettings = localStorage.getItem('attendanceSettings');
    const rawHistory = localStorage.getItem('attendanceHistory');
    if (!rawSettings && !rawHistory) return null;

    const sample = createSampleProfile();
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings) as {
        subjects?: Array<{name: string; active: boolean}>;
        allRolls?: Array<{val: string; active: boolean}>;
      };
      if (Array.isArray(parsed.subjects) && parsed.subjects.length > 0) {
        sample.subjects = parsed.subjects.map((s, idx) => ({
          id: `sub_legacy_${idx}`,
          name: s.name,
          active: Boolean(s.active),
        }));
      }
      if (Array.isArray(parsed.allRolls) && parsed.allRolls.length > 0) {
        sample.students = sortRollsNaturally(
          parsed.allRolls.map((r) => ({roll: String(r.val), active: Boolean(r.active)}))
        );
      }
    }

    if (rawHistory) {
      const parsedHist = JSON.parse(rawHistory) as Array<{
        id?: number | string;
        subject?: string;
        date?: string;
        time?: string;
        attendanceData?: Record<string, 'P' | 'A' | null>;
        reportType?: 'P' | 'A';
      }>;
      if (Array.isArray(parsedHist)) {
        sample.history = parsedHist.map((h, idx) => {
          const cleanMarks: Record<string, 'P' | 'A'> = {};
          if (h.attendanceData) {
            for (const [k, v] of Object.entries(h.attendanceData)) {
              if (v === 'P' || v === 'A') cleanMarks[k] = v;
            }
          }
          const ts = typeof h.id === 'number' ? h.id : Date.now() - idx * 1000;
          return {
            id: `hist_${ts}_${idx}`,
            date: h.date || getTodayISO(),
            timeLabel: h.time || sample.timeSlots[0]?.label || '9:00 AM - 10:00 AM',
            subjectName: h.subject || sample.subjects[0]?.name || 'Subject',
            marks: cleanMarks,
            activeRollsSnapshot: sample.students.filter((s) => s.active).map((s) => s.roll),
            reportType: h.reportType === 'P' ? 'P' : 'A',
            createdAt: ts,
            updatedAt: ts,
          };
        });
      }
    }

    sample.session = createSessionForProfile(sample);
    return {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      preferences: {
        theme: 'system',
        defaultTab: 'manual',
        onboardingCompleted: true,
        security: createDefaultSecurityPreferences(),
      },
      activeProfileId: sample.id,
      profiles: [sample],
    };
  } catch {
    return null;
  }
}

export function migrateRootState(raw: unknown): AppRootState {
  if (!raw || typeof raw !== 'object') {
    const sample = createSampleProfile();
    return {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      preferences: {
        theme: 'system',
        defaultTab: 'manual',
        onboardingCompleted: false,
        security: createDefaultSecurityPreferences(),
      },
      activeProfileId: sample.id,
      profiles: [sample],
    };
  }

  const candidate = raw as Partial<AppRootState>;
  const previousSchemaVersion =
    typeof candidate.schemaVersion === 'number' ? candidate.schemaVersion : 1;

  const profiles = Array.isArray(candidate.profiles) && candidate.profiles.length > 0
    ? candidate.profiles.map((p) => {
        const fallback = createSampleProfile();
        return {
          ...fallback,
          ...p,
          students: sortRollsNaturally(Array.isArray(p.students) ? p.students : fallback.students),
          subjects: Array.isArray(p.subjects) && p.subjects.length > 0 ? p.subjects : fallback.subjects,
          timeSlots: Array.isArray(p.timeSlots) && p.timeSlots.length > 0 ? p.timeSlots : fallback.timeSlots,
          weeklyTimetable: p.weeklyTimetable ?? createEmptyTimetable(),
          reportTemplate: Array.isArray(p.reportTemplate) && p.reportTemplate.length > 0 ? p.reportTemplate : createDefaultTemplate(),
          history: Array.isArray(p.history) ? p.history : [],
          session: p.session ? {...createSessionForProfile(p), ...p.session} : createSessionForProfile(p),
        };
      })
    : [createSampleProfile()];

  const activeProfileId = profiles.some((p) => p.id === candidate.activeProfileId)
    ? (candidate.activeProfileId as string)
    : profiles[0].id;

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    preferences: {
      theme: resolveMigratedTheme(candidate.preferences?.theme, previousSchemaVersion),
      defaultTab:
        candidate.preferences?.defaultTab === 'serial' ||
        candidate.preferences?.defaultTab === 'grid' ||
        candidate.preferences?.defaultTab === 'result'
          ? candidate.preferences.defaultTab
          : 'manual',
      onboardingCompleted: Boolean(candidate.preferences?.onboardingCompleted),
      security: sanitizeSecurityPreferences(candidate.preferences?.security),
    },
    activeProfileId,
    profiles,
  };
}

export function loadInitialState(): AppRootState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return migrateRootState(JSON.parse(raw));
    }
    const migratedLegacy = tryMigrateLegacyPrototype();
    if (migratedLegacy) {
      saveStateToStorage(migratedLegacy);
      return migratedLegacy;
    }
  } catch {
    // Fallback cleanly if storage is corrupted
  }
  const sample = createSampleProfile();
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    preferences: {
      theme: 'system',
      defaultTab: 'manual',
      onboardingCompleted: false,
      security: createDefaultSecurityPreferences(),
    },
    activeProfileId: sample.id,
    profiles: [sample],
  };
}

export function saveStateToStorage(state: AppRootState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function buildBackupPayload(state: AppRootState): BackupEnvelope {
  // Exclude device-local PIN hash/salt from portable JSON backups so users never lock out on restore
  const sanitizedState: AppRootState = {
    ...state,
    preferences: {
      ...state.preferences,
      security: {
        ...state.preferences.security,
        pinEnabled: false,
        pinHash: null,
        pinSalt: null,
      },
    },
  };
  return {
    app: 'OpenAttendance',
    packageId: APP_PACKAGE_ID,
    exportedAt: new Date().toISOString(),
    appVersion: APP_VERSION,
    state: sanitizedState,
  };
}

export function parseBackupPayload(jsonText: string): AppRootState {
  const parsed = JSON.parse(jsonText) as Partial<BackupEnvelope> & Partial<AppRootState>;
  if (parsed && parsed.app === 'OpenAttendance' && parsed.state) {
    return migrateRootState(parsed.state);
  }
  if (parsed && Array.isArray(parsed.profiles)) {
    return migrateRootState(parsed);
  }
  throw new Error('Invalid OpenAttendance backup file.');
}
