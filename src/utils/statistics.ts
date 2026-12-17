import type {AttendanceRecord, BranchSemesterProfile, MarkStatus} from '../types/attendance';

export interface StudentSubjectBreakdown {
  subjectName: string;
  presentCount: number;
  absentCount: number;
  totalSessions: number;
  attendancePct: number;
}

export interface StudentStatRow {
  roll: string;
  active: boolean;
  presentCount: number;
  absentCount: number;
  totalSessions: number;
  attendancePct: number;
  currentStreak: number;
  bestStreak: number;
  lastAttendedDate: string | null;
  subjectBreakdown: StudentSubjectBreakdown[];
}

export interface SubjectStatRow {
  subjectName: string;
  sessionsCount: number;
  totalPresent: number;
  totalRecorded: number;
  avgAttendancePct: number;
}

export interface AttendanceSummaryStats {
  totalSessions: number;
  overallAveragePct: number;
  aboveThresholdCount: number;
  belowThresholdCount: number;
  perfectAttendanceCount: number;
  topAttendees: StudentStatRow[];
  studentRows: StudentStatRow[];
  subjectRows: SubjectStatRow[];
  dateRangeLabel: string;
}

/**
 * Resolves effective P/A status for each roll in a historical attendance snapshot.
 * Supports:
 * - Full P+A marking (Serial Swipe / Grid / Manual)
 * - Presentees-only capture (unmarked snapshot rolls treated as Absent when reportType === 'P' and no explicit 'A')
 * - Absentees-only capture (unmarked snapshot rolls treated as Present when reportType === 'A' and no explicit 'P')
 */
function resolveRecordStatuses(record: AttendanceRecord): Map<string, MarkStatus> {
  const result = new Map<string, MarkStatus>();
  const snapshotSet = new Set(record.activeRollsSnapshot || []);
  for (const roll of Object.keys(record.marks || {})) {
    snapshotSet.add(roll);
  }

  let explicitP = 0;
  let explicitA = 0;
  for (const status of Object.values(record.marks || {})) {
    if (status === 'P') explicitP += 1;
    else if (status === 'A') explicitA += 1;
  }

  const inferAbsentForUnmarked = record.reportType === 'P' && explicitP > 0 && explicitA === 0;
  const inferPresentForUnmarked = record.reportType === 'A' && explicitA > 0 && explicitP === 0;

  for (const roll of snapshotSet) {
    const explicit = record.marks?.[roll];
    if (explicit === 'P' || explicit === 'A') {
      result.set(roll, explicit);
    } else if (inferAbsentForUnmarked) {
      result.set(roll, 'A');
    } else if (inferPresentForUnmarked) {
      result.set(roll, 'P');
    }
  }

  return result;
}

export function computeProfileStatistics(
  profile: BranchSemesterProfile,
  attendanceThreshold = 75
): AttendanceSummaryStats {
  const history = [...(profile.history || [])].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.createdAt - b.createdAt;
  });

  const activeMap = new Map<string, boolean>();
  for (const s of profile.students) {
    activeMap.set(s.roll, s.active);
  }

  // Ensure every student in roster plus any historical roll appears
  const allRolls = new Set<string>(profile.students.map((s) => s.roll));
  for (const rec of history) {
    for (const r of rec.activeRollsSnapshot || []) allRolls.add(r);
    for (const r of Object.keys(rec.marks || {})) allRolls.add(r);
  }

  interface MutableStudentAcc {
    roll: string;
    active: boolean;
    presentCount: number;
    absentCount: number;
    timeline: Array<{date: string; status: MarkStatus}>;
    bySubject: Map<string, {present: number; absent: number}>;
  }

  const studentAccMap = new Map<string, MutableStudentAcc>();
  for (const roll of allRolls) {
    studentAccMap.set(roll, {
      roll,
      active: activeMap.get(roll) ?? true,
      presentCount: 0,
      absentCount: 0,
      timeline: [],
      bySubject: new Map(),
    });
  }

  const subjectAccMap = new Map<
    string,
    {subjectName: string; sessionsCount: number; totalPresent: number; totalRecorded: number}
  >();

  let totalPresentAll = 0;
  let totalRecordedAll = 0;

  for (const rec of history) {
    const statuses = resolveRecordStatuses(rec);
    const subjName = rec.subjectName || 'Untitled Subject';
    const subjEntry = subjectAccMap.get(subjName) ?? {
      subjectName: subjName,
      sessionsCount: 0,
      totalPresent: 0,
      totalRecorded: 0,
    };
    subjEntry.sessionsCount += 1;

    for (const [roll, status] of statuses.entries()) {
      const stu = studentAccMap.get(roll);
      if (!stu) continue;
      if (status === 'P') {
        stu.presentCount += 1;
        subjEntry.totalPresent += 1;
        totalPresentAll += 1;
      } else {
        stu.absentCount += 1;
      }
      subjEntry.totalRecorded += 1;
      totalRecordedAll += 1;
      stu.timeline.push({date: rec.date, status});

      const stuSub = stu.bySubject.get(subjName) ?? {present: 0, absent: 0};
      if (status === 'P') stuSub.present += 1;
      else stuSub.absent += 1;
      stu.bySubject.set(subjName, stuSub);
    }

    subjectAccMap.set(subjName, subjEntry);
  }

  const studentRows: StudentStatRow[] = Array.from(studentAccMap.values()).map((acc) => {
    const totalSessions = acc.presentCount + acc.absentCount;
    const attendancePct =
      totalSessions > 0 ? Math.round((acc.presentCount / totalSessions) * 1000) / 10 : 0;

    let bestStreak = 0;
    let running = 0;
    let lastAttendedDate: string | null = null;
    for (const entry of acc.timeline) {
      if (entry.status === 'P') {
        running += 1;
        if (running > bestStreak) bestStreak = running;
        lastAttendedDate = entry.date;
      } else {
        running = 0;
      }
    }

    let currentStreak = 0;
    for (let i = acc.timeline.length - 1; i >= 0; i--) {
      if (acc.timeline[i].status === 'P') currentStreak += 1;
      else break;
    }

    const subjectBreakdown: StudentSubjectBreakdown[] = Array.from(
      acc.bySubject.entries()
    )
      .map(([subjectName, counts]) => {
        const subTotal = counts.present + counts.absent;
        return {
          subjectName,
          presentCount: counts.present,
          absentCount: counts.absent,
          totalSessions: subTotal,
          attendancePct:
            subTotal > 0 ? Math.round((counts.present / subTotal) * 1000) / 10 : 0,
        };
      })
      .sort((a, b) => b.attendancePct - a.attendancePct);

    return {
      roll: acc.roll,
      active: acc.active,
      presentCount: acc.presentCount,
      absentCount: acc.absentCount,
      totalSessions,
      attendancePct,
      currentStreak,
      bestStreak,
      lastAttendedDate,
      subjectBreakdown,
    };
  });

  // Natural numeric roll order as stable tie-breaker
  studentRows.sort((a, b) =>
    a.roll.localeCompare(b.roll, undefined, {numeric: true, sensitivity: 'base'})
  );

  const recordedStudents = studentRows.filter((s) => s.totalSessions > 0);
  const topAttendees = [...recordedStudents]
    .sort((a, b) => {
      if (b.attendancePct !== a.attendancePct) return b.attendancePct - a.attendancePct;
      if (b.presentCount !== a.presentCount) return b.presentCount - a.presentCount;
      return a.roll.localeCompare(b.roll, undefined, {numeric: true, sensitivity: 'base'});
    })
    .slice(0, 5);

  const aboveThresholdCount = recordedStudents.filter(
    (s) => s.attendancePct >= attendanceThreshold
  ).length;
  const belowThresholdCount = recordedStudents.filter(
    (s) => s.attendancePct < attendanceThreshold
  ).length;
  const perfectAttendanceCount = recordedStudents.filter(
    (s) => s.presentCount === s.totalSessions && s.totalSessions > 0
  ).length;

  const subjectRows: SubjectStatRow[] = Array.from(subjectAccMap.values())
    .map((s) => ({
      subjectName: s.subjectName,
      sessionsCount: s.sessionsCount,
      totalPresent: s.totalPresent,
      totalRecorded: s.totalRecorded,
      avgAttendancePct:
        s.totalRecorded > 0
          ? Math.round((s.totalPresent / s.totalRecorded) * 1000) / 10
          : 0,
    }))
    .sort((a, b) => b.sessionsCount - a.sessionsCount);

  const overallAveragePct =
    totalRecordedAll > 0
      ? Math.round((totalPresentAll / totalRecordedAll) * 1000) / 10
      : 0;

  const dateRangeLabel =
    history.length === 0
      ? 'No classes saved yet'
      : history.length === 1
        ? history[0].date
        : `${history[0].date} to ${history[history.length - 1].date}`;

  return {
    totalSessions: history.length,
    overallAveragePct,
    aboveThresholdCount,
    belowThresholdCount,
    perfectAttendanceCount,
    topAttendees,
    studentRows,
    subjectRows,
    dateRangeLabel,
  };
}

export function buildStatisticsCsv(
  profile: BranchSemesterProfile,
  stats: AttendanceSummaryStats
): string {
  const escape = (val: string | number) => {
    const str = String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines: string[] = [
    ['Profile', profile.label, 'Total Sessions', stats.totalSessions].map(escape).join(','),
    ['Roll Number', 'Status', 'Present', 'Absent', 'Recorded Sessions', 'Attendance %', 'Current Streak', 'Best Streak', 'Last Attended']
      .map(escape)
      .join(','),
  ];

  for (const row of stats.studentRows) {
    lines.push(
      [
        row.roll,
        row.active ? 'Active' : 'Inactive',
        row.presentCount,
        row.absentCount,
        row.totalSessions,
        `${row.attendancePct}%`,
        row.currentStreak,
        row.bestStreak,
        row.lastAttendedDate ?? 'N/A',
      ]
        .map(escape)
        .join(',')
    );
  }

  return lines.join('\n');
}
