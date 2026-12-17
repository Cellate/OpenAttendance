import {
  Award,
  BarChart3,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  Search,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {useApp} from '../context/AppContext';
import {
  buildStatisticsCsv,
  computeProfileStatistics,
  type StudentStatRow,
} from '../utils/statistics';

interface StatisticsOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

type StatsViewMode = 'students' | 'subjects';
type StudentSortKey = 'highest' | 'present' | 'lowest' | 'roll';
type StudentFilterMode = 'all' | 'below' | 'perfect';

export const StatisticsOverlay: React.FC<StatisticsOverlayProps> = ({
  isOpen,
  onClose,
}) => {
  const {state, activeProfile, setAttendanceThreshold, showToast} = useApp();
  const threshold = state.preferences.security?.attendanceThreshold ?? 75;

  const [viewMode, setViewMode] = useState<StatsViewMode>('students');
  const [sortBy, setSortBy] = useState<StudentSortKey>('highest');
  const [filterMode, setFilterMode] = useState<StudentFilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRoll, setExpandedRoll] = useState<string | null>(null);

  const stats = useMemo(
    () => computeProfileStatistics(activeProfile, threshold),
    [activeProfile, threshold]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = stats.studentRows.filter((row) => {
      if (q && !row.roll.toLowerCase().includes(q)) return false;
      if (filterMode === 'below') {
        return row.totalSessions > 0 && row.attendancePct < threshold;
      }
      if (filterMode === 'perfect') {
        return row.totalSessions > 0 && row.presentCount === row.totalSessions;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'highest') {
        if (b.attendancePct !== a.attendancePct) return b.attendancePct - a.attendancePct;
        if (b.presentCount !== a.presentCount) return b.presentCount - a.presentCount;
      } else if (sortBy === 'present') {
        if (b.presentCount !== a.presentCount) return b.presentCount - a.presentCount;
        if (b.attendancePct !== a.attendancePct) return b.attendancePct - a.attendancePct;
      } else if (sortBy === 'lowest') {
        if (a.totalSessions === 0 && b.totalSessions > 0) return 1;
        if (b.totalSessions === 0 && a.totalSessions > 0) return -1;
        if (a.attendancePct !== b.attendancePct) return a.attendancePct - b.attendancePct;
        if (a.presentCount !== b.presentCount) return a.presentCount - b.presentCount;
      }
      return a.roll.localeCompare(b.roll, undefined, {numeric: true, sensitivity: 'base'});
    });
    return sorted;
  }, [filterMode, searchQuery, sortBy, stats.studentRows, threshold]);

  if (!isOpen) return null;

  const handleExportCsv = () => {
    const csv = buildStatisticsCsv(activeProfile, stats);
    const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().split('T')[0];
    const safeLabel = activeProfile.label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.href = url;
    a.download = `openattendance-stats-${safeLabel}-${dateStamp}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported student statistics CSV');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-slate-50 shadow-2xl dark:border-slate-800 dark:bg-slate-950 sm:h-[88dvh] sm:rounded-3xl">
        {/* Top Overlay Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
              <h2 className="truncate font-display text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                Attendance Statistics
              </h2>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span>{activeProfile.label}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{stats.dateRangeLabel}</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {stats.totalSessions > 0 && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Export CSV</span>
                <span className="sm:hidden">CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close attendance statistics"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Analytics Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {stats.totalSessions === 0 ? (
            <div className="mx-auto my-8 max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-center dark:border-slate-800 dark:bg-slate-900">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                <TrendingUp className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-white">
                No saved classes yet in {activeProfile.label}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Statistics stay completely out of your way until you save attendance sessions via <strong>Save &amp; Copy</strong> or <strong>Copy &amp; Reset</strong> in the Result tab. Over time, top attendees, streaks, and subject trends appear here automatically.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 min-h-[44px] rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                Back to Attendance
              </button>
            </div>
          ) : (
            <>
              {/* 4 KPI Summary Cards */}
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Classes Held
                  </div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {stats.totalSessions}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    Saved in this semester
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Class Average
                  </div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                    {stats.overallAveragePct}%
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    Across all recorded marks
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    On Track (&ge; {threshold}%)
                  </div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {stats.aboveThresholdCount}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    {stats.perfectAttendanceCount} with 100% presence
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Below {threshold}% Target
                  </div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
                    {stats.belowThresholdCount}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                    <label htmlFor="stats-threshold-select">Target:</label>
                    <select
                      id="stats-threshold-select"
                      value={threshold}
                      onChange={(e) => setAttendanceThreshold(Number(e.target.value))}
                      className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                    >
                      {[60, 65, 70, 75, 80, 85, 90].map((v) => (
                        <option key={v} value={v}>
                          {v}%
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Top Attendees Highlight */}
              {stats.topAttendees.length > 0 && (
                <div className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Award className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        Most Consistent Attendees
                      </h3>
                    </div>
                    <span className="text-xs text-slate-400">Top {stats.topAttendees.length}</span>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                    {stats.topAttendees.map((stu, idx) => (
                      <button
                        key={stu.roll}
                        type="button"
                        onClick={() => {
                          setViewMode('students');
                          setExpandedRoll(stu.roll);
                        }}
                        className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-indigo-600 sm:flex-col sm:items-start"
                      >
                        <div className="flex items-center gap-2 sm:w-full sm:justify-between">
                          <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                            #{idx + 1}
                          </span>
                          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                            {stu.presentCount}/{stu.totalSessions} present
                          </span>
                        </div>
                        <div className="mt-0 flex items-baseline gap-2 sm:mt-2 sm:w-full sm:justify-between">
                          <span className="font-mono text-base font-bold text-slate-900 dark:text-white">
                            {stu.roll}
                          </span>
                          <span className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                            {stu.attendancePct}%
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* View Mode & Filters */}
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="inline-flex rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setViewMode('students')}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition whitespace-nowrap ${
                      viewMode === 'students'
                        ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-800 dark:text-indigo-400'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    Students ({stats.studentRows.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('subjects')}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition whitespace-nowrap ${
                      viewMode === 'subjects'
                        ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-800 dark:text-indigo-400'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Subjects ({stats.subjectRows.length})
                  </button>
                </div>

                {viewMode === 'students' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 sm:w-44 sm:flex-none">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search roll..."
                        className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 font-mono text-xs outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900"
                      />
                    </div>

                    <select
                      value={filterMode}
                      onChange={(e) => setFilterMode(e.target.value as StudentFilterMode)}
                      aria-label="Filter students"
                      className="h-10 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium outline-none dark:border-slate-800 dark:bg-slate-900"
                    >
                      <option value="all">All Students</option>
                      <option value="below">Below {threshold}%</option>
                      <option value="perfect">100% Present</option>
                    </select>

                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as StudentSortKey)}
                      aria-label="Sort students"
                      className="h-10 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium outline-none dark:border-slate-800 dark:bg-slate-900"
                    >
                      <option value="highest">Highest %</option>
                      <option value="present">Most Attended</option>
                      <option value="lowest">Lowest %</option>
                      <option value="roll">Roll Number</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Students Roster List */}
              {viewMode === 'students' && (
                <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                  {filteredStudents.length === 0 ? (
                    <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                      No students match the current filter.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredStudents.map((row: StudentStatRow) => {
                        const isExpanded = expandedRoll === row.roll;
                        const isBelow = row.totalSessions > 0 && row.attendancePct < threshold;
                        return (
                          <div key={row.roll}>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedRoll(isExpanded ? null : row.roll)
                              }
                              className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/40 sm:px-5"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                                    {row.roll}
                                  </span>
                                  {!row.active && (
                                    <span className="text-[11px] text-slate-400">
                                      (Disabled)
                                    </span>
                                  )}
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                  <span className="font-mono tabular-nums">
                                    {row.presentCount}P · {row.absentCount}A
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{row.totalSessions} classes</span>
                                  {row.bestStreak > 1 && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span>Best streak {row.bestStreak}</span>
                                    </>
                                  )}
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-3">
                                <div className="text-right">
                                  <div
                                    className={`font-mono text-sm font-bold tabular-nums ${
                                      row.totalSessions === 0
                                        ? 'text-slate-400'
                                        : isBelow
                                          ? 'text-rose-600 dark:text-rose-400'
                                          : 'text-emerald-600 dark:text-emerald-400'
                                    }`}
                                  >
                                    {row.totalSessions > 0 ? `${row.attendancePct}%` : '—'}
                                  </div>
                                  {row.totalSessions > 0 && (
                                    <div className="text-[10px] font-medium text-slate-400">
                                      {isBelow ? 'Below target' : 'On track'}
                                    </div>
                                  )}
                                </div>
                                {isExpanded ? (
                                  <ChevronUp className="h-4 w-4 text-slate-400" />
                                ) : (
                                  <ChevronDown className="h-4 w-4 text-slate-400" />
                                )}
                              </div>
                            </button>

                            {isExpanded && (
                              <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-950/60 sm:px-5">
                                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                                  <span>
                                    Current streak:{' '}
                                    <strong className="font-mono text-slate-800 dark:text-slate-200">
                                      {row.currentStreak}
                                    </strong>{' '}
                                    {row.currentStreak === 1 ? 'class' : 'classes'}
                                  </span>
                                  <span>
                                    Last attended:{' '}
                                    <strong className="font-mono text-slate-800 dark:text-slate-200">
                                      {row.lastAttendedDate ?? 'Never'}
                                    </strong>
                                  </span>
                                </div>

                                {row.subjectBreakdown.length === 0 ? (
                                  <p className="text-xs text-slate-400">
                                    No recorded sessions for this roll number yet.
                                  </p>
                                ) : (
                                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                    {row.subjectBreakdown.map((sub) => (
                                      <div
                                        key={sub.subjectName}
                                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900"
                                      >
                                        <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                                          {sub.subjectName}
                                        </span>
                                        <span className="ml-2 shrink-0 font-mono text-slate-500 dark:text-slate-400">
                                          {sub.presentCount}/{sub.totalSessions} ·{' '}
                                          <strong
                                            className={
                                              sub.attendancePct < threshold
                                                ? 'text-rose-600 dark:text-rose-400'
                                                : 'text-emerald-600 dark:text-emerald-400'
                                            }
                                          >
                                            {sub.attendancePct}%
                                          </strong>
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Subject Breakdown View */}
              {viewMode === 'subjects' && (
                <div className="space-y-3">
                  {stats.subjectRows.map((subj) => (
                    <div
                      key={subj.subjectName}
                      className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <h4 className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                            {subj.subjectName}
                          </h4>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {subj.sessionsCount} session
                            {subj.sessionsCount === 1 ? '' : 's'} · {subj.totalPresent} /{' '}
                            {subj.totalRecorded} marks present
                          </p>
                        </div>
                        <span
                          className={`shrink-0 font-mono text-base font-bold tabular-nums ${
                            subj.avgAttendancePct < threshold
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {subj.avgAttendancePct}%
                        </span>
                      </div>

                      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all ${
                            subj.avgAttendancePct < threshold
                              ? 'bg-rose-500'
                              : 'bg-emerald-500'
                          }`}
                          style={{width: `${Math.min(100, Math.max(2, subj.avgAttendancePct))}%`}}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
