export type TabId = 'manual' | 'serial' | 'grid' | 'result';
export type MarkStatus = 'P' | 'A';
export type DayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface StudentRoll {
  roll: string;
  active: boolean;
}

export interface SubjectItem {
  id: string;
  name: string;
  active: boolean;
}

export interface TimeSlot {
  id: string;
  label: string;
  startMinutes: number;
  endMinutes: number;
}

export interface TimetableEntry {
  slotId: string;
  subjectId: string;
}

export type TemplateBlockType =
  | 'institute'
  | 'title'
  | 'spacer'
  | 'date'
  | 'time'
  | 'subject'
  | 'context'
  | 'rolls'
  | 'count'
  | 'footer';

export interface TemplateBlock {
  id: string;
  type: TemplateBlockType;
  label: string;
  enabled: boolean;
  customText?: string;
}

export interface ManualLogEntry {
  id: string;
  roll: string;
  status: MarkStatus;
  timestamp: number;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  timeLabel: string;
  subjectName: string;
  marks: Record<string, MarkStatus>;
  activeRollsSnapshot: string[];
  reportType: MarkStatus;
  createdAt: number;
  updatedAt: number;
}

export interface ActiveSession {
  date: string;
  selectedSlotId: string;
  customStartTime: string;
  customEndTime: string;
  selectedSubjectId: string;
  customSubjectName: string;
  reportType: MarkStatus;
  marks: Record<string, MarkStatus>;
  serialIndex: number;
  manualLogs: ManualLogEntry[];
  editingHistoryId: string | null;
}

export interface BranchSemesterProfile {
  id: string;
  instituteName: string;
  branch: string;
  batch: string;
  semesterNumber: number;
  label: string;
  students: StudentRoll[];
  subjects: SubjectItem[];
  timeSlots: TimeSlot[];
  weeklyTimetable: Record<DayIndex, TimetableEntry[]>;
  reportTemplate: TemplateBlock[];
  history: AttendanceRecord[];
  session: ActiveSession;
}

export type ThemePreference = 'system' | 'light' | 'dark';

export interface SecurityPreferences {
  pinEnabled: boolean;
  pinHash: string | null;
  pinSalt: string | null;
  lockOnResume: boolean;
  attendanceThreshold: number;
}

export interface AppPreferences {
  theme: ThemePreference;
  defaultTab: TabId;
  onboardingCompleted: boolean;
  security: SecurityPreferences;
}

export interface AppRootState {
  schemaVersion: number;
  preferences: AppPreferences;
  activeProfileId: string;
  profiles: BranchSemesterProfile[];
}

export interface BackupEnvelope {
  app: 'OpenAttendance';
  packageId: string;
  exportedAt: string;
  appVersion: string;
  state: AppRootState;
}
