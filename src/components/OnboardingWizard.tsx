import {ArrowLeft, ArrowRight, Check, Plus, Sparkles, Trash2} from 'lucide-react';
import React, {useState} from 'react';
import {useApp} from '../context/AppContext';
import type {DayIndex, StudentRoll, SubjectItem, TimeSlot, TimetableEntry} from '../types/attendance';
import {
  createBlankProfile,
  createDefaultTimeSlots,
  createEmptyTimetable,
  generateBatchRolls,
  sortRollsNaturally,
} from '../utils/storage';
import {createTimeSlot} from '../utils/timeSlots';
import {AppBrandMark} from './AppBrandMark';

const DAYS: {index: DayIndex; short: string}[] = [
  {index: 1, short: 'Mon'},
  {index: 2, short: 'Tue'},
  {index: 3, short: 'Wed'},
  {index: 4, short: 'Thu'},
  {index: 5, short: 'Fri'},
  {index: 6, short: 'Sat'},
];

export const OnboardingWizard: React.FC = () => {
  const {completeOnboardingWithSample, completeOnboardingWithProfile, skipOnboarding} = useApp();

  const [step, setStep] = useState(1);
  const [instituteName, setInstituteName] = useState('');
  const [branch, setBranch] = useState('');
  const [batch, setBatch] = useState('2024-27');
  const [semesterNumber, setSemesterNumber] = useState(1);

  const [subjectInput, setSubjectInput] = useState('');
  const [subjects, setSubjects] = useState<SubjectItem[]>([
    {id: 'sub_1', name: 'Engineering Mathematics', active: true},
    {id: 'sub_2', name: 'Applied Mechanics', active: true},
  ]);

  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>(() => createDefaultTimeSlots());
  const [newStart, setNewStart] = useState('17:00');
  const [newEnd, setNewEnd] = useState('18:00');

  const [rangeStart, setRangeStart] = useState('1');
  const [rangeEnd, setRangeEnd] = useState('60');
  const [rangePrefix, setRangePrefix] = useState('');
  const [customRollInput, setCustomRollInput] = useState('');
  const [students, setStudents] = useState<StudentRoll[]>(() => generateBatchRolls(1, 30));

  const [selectedDay, setSelectedDay] = useState<DayIndex>(1);
  const [weeklyTimetable, setWeeklyTimetable] = useState<Record<DayIndex, TimetableEntry[]>>(() =>
    createEmptyTimetable()
  );

  const handleAddSubject = () => {
    const clean = subjectInput.trim();
    if (!clean) return;
    if (subjects.some((s) => s.name.toLowerCase() === clean.toLowerCase())) return;
    setSubjects((prev) => [
      ...prev,
      {id: `sub_${Date.now()}_${prev.length}`, name: clean, active: true},
    ]);
    setSubjectInput('');
  };

  const handleAddSlot = () => {
    if (!newStart || !newEnd) return;
    const slot = createTimeSlot(newStart, newEnd);
    setTimeSlots((prev) => [...prev, slot].sort((a, b) => a.startMinutes - b.startMinutes));
  };

  const handleGenerateBatch = () => {
    const s = Number.parseInt(rangeStart, 10);
    const e = Number.parseInt(rangeEnd, 10);
    if (Number.isNaN(s) || Number.isNaN(e)) return;
    const generated = generateBatchRolls(s, e, rangePrefix.trim());
    setStudents((prev) => {
      const map = new Map(prev.map((item) => [item.roll.toLowerCase(), item]));
      for (const g of generated) {
        if (!map.has(g.roll.toLowerCase())) map.set(g.roll.toLowerCase(), g);
      }
      return sortRollsNaturally(Array.from(map.values()));
    });
  };

  const handleAddCustomRoll = () => {
    const clean = customRollInput.trim();
    if (!clean) return;
    setStudents((prev) => {
      if (prev.some((r) => r.roll.toLowerCase() === clean.toLowerCase())) return prev;
      return sortRollsNaturally([...prev, {roll: clean, active: true}]);
    });
    setCustomRollInput('');
  };

  const setDaySlotSubject = (day: DayIndex, slotId: string, subjectId: string) => {
    setWeeklyTimetable((prev) => {
      const current = prev[day] ?? [];
      const filtered = current.filter((e) => e.slotId !== slotId);
      const next = subjectId ? [...filtered, {slotId, subjectId}] : filtered;
      return {...prev, [day]: next};
    });
  };

  const handleFinish = () => {
    const profile = createBlankProfile({
      instituteName,
      branch: branch || 'General',
      batch,
      semesterNumber,
      subjects,
      students,
      timeSlots,
      weeklyTimetable,
    });
    completeOnboardingWithProfile(profile);
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:py-10">
      <div className="mx-auto max-w-2xl">
        {/* Header Bar */}
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AppBrandMark className="h-10 w-10 shrink-0" />
            <div>
              <h1 className="font-display text-xl font-bold tracking-tight">OpenAttendance</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                100% offline · Zero data collection
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={skipOnboarding}
            className="min-h-[40px] rounded-lg px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            Skip Setup
          </button>
        </div>

        {/* Quick Start Banner */}
        <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/40 sm:flex-row sm:items-center">
          <div>
            <p className="font-display text-sm font-bold text-indigo-950 dark:text-indigo-100">
              Want to explore immediately?
            </p>
            <p className="mt-0.5 text-xs text-indigo-800/80 dark:text-indigo-300">
              Load a complete sample branch, timetable, and 75 roll numbers with one tap.
            </p>
          </div>
          <button
            type="button"
            onClick={completeOnboardingWithSample}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4" />
            Load Sample Preset
          </button>
        </div>

        {/* Main Card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-7">
          {/* Step Progress */}
          <div className="mb-6 flex items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              Step {step} of 4
            </span>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setStep(n)}
                  aria-label={`Go to step ${n}`}
                  className={`h-2 rounded-full transition-all ${
                    n === step
                      ? 'w-8 bg-indigo-600 dark:bg-indigo-500'
                      : n < step
                        ? 'w-4 bg-indigo-300 dark:bg-indigo-800'
                        : 'w-4 bg-slate-200 dark:bg-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold">Academic Context</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Each branch and semester stays strictly isolated so records never mix.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Institute / College Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={instituteName}
                    onChange={(e) => setInstituteName(e.target.value)}
                    placeholder="e.g. Government Polytechnic"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:focus:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Branch / Department
                  </label>
                  <input
                    type="text"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    placeholder="e.g. Computer Science"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:focus:bg-slate-900"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Batch
                    </label>
                    <input
                      type="text"
                      value={batch}
                      onChange={(e) => setBatch(e.target.value)}
                      placeholder="2024-27"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:focus:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Semester
                    </label>
                    <select
                      value={semesterNumber}
                      onChange={(e) => setSemesterNumber(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none transition focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                        <option key={s} value={s}>
                          Sem {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-lg font-bold">Subjects & Lecture Slots</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Add your semester subjects and review standard class slots.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Subjects
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={subjectInput}
                    onChange={(e) => setSubjectInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddSubject()}
                    placeholder="Add subject name"
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={handleAddSubject}
                    className="min-h-[44px] rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {subjects.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
                    >
                      <span>{sub.name}</span>
                      <button
                        type="button"
                        onClick={() => setSubjects((prev) => prev.filter((s) => s.id !== sub.id))}
                        className="text-slate-400 hover:text-rose-500"
                        aria-label={`Remove ${sub.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Time Slots ({timeSlots.length})
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="time"
                    value={newStart}
                    onChange={(e) => setNewStart(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  <span className="text-xs text-slate-400">to</span>
                  <input
                    type="time"
                    value={newEnd}
                    onChange={(e) => setNewEnd(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={handleAddSlot}
                    className="min-h-[38px] rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white dark:bg-slate-700"
                  >
                    Add Slot
                  </button>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {timeSlots.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono dark:border-slate-800"
                    >
                      <span>{slot.label}</span>
                      <button
                        type="button"
                        onClick={() => setTimeSlots((prev) => prev.filter((t) => t.id !== slot.id))}
                        className="text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-lg font-bold">Student Roll Numbers</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Generate a continuous batch range and add any lateral-entry or custom rolls.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-500">Prefix</label>
                  <input
                    type="text"
                    value={rangePrefix}
                    onChange={(e) => setRangePrefix(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-500">Start</label>
                  <input
                    type="number"
                    value={rangeStart}
                    onChange={(e) => setRangeStart(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-mono dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-500">End</label>
                  <input
                    type="number"
                    value={rangeEnd}
                    onChange={(e) => setRangeEnd(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-mono dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleGenerateBatch}
                  className="col-span-3 mt-1 min-h-[40px] rounded-xl bg-indigo-600 text-xs font-semibold text-white transition hover:bg-indigo-700"
                >
                  Generate Batch Range
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={customRollInput}
                  onChange={(e) => setCustomRollInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddCustomRoll()}
                  placeholder="Custom roll (e.g. 2023-C-301)"
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
                />
                <button
                  type="button"
                  onClick={handleAddCustomRoll}
                  className="min-h-[44px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white dark:bg-slate-700"
                >
                  Add
                </button>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
                  <span>{students.length} roll numbers configured</span>
                  {students.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setStudents([])}
                      className="font-semibold text-rose-600 hover:underline"
                    >
                      Clear List
                    </button>
                  )}
                </div>
                <div className="grid max-h-48 grid-cols-5 gap-1.5 overflow-y-auto rounded-2xl border border-slate-200 p-2.5 dark:border-slate-800 sm:grid-cols-6">
                  {students.map((st) => (
                    <button
                      key={st.roll}
                      type="button"
                      onClick={() =>
                        setStudents((prev) =>
                          prev.map((item) =>
                            item.roll === st.roll ? {...item, active: !item.active} : item
                          )
                        )
                      }
                      className={`rounded-lg border px-1.5 py-1.5 text-center font-mono text-xs transition ${
                        st.active
                          ? 'border-indigo-200 bg-indigo-50 font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                          : 'border-slate-200 bg-slate-100 text-slate-400 line-through dark:border-slate-800 dark:bg-slate-900'
                      }`}
                    >
                      {st.roll}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold">Weekly Timetable (Optional)</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Map slots to subjects so OpenAttendance auto-selects your current class.
                </p>
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {DAYS.map((d) => (
                  <button
                    key={d.index}
                    type="button"
                    onClick={() => setSelectedDay(d.index)}
                    className={`min-h-[38px] rounded-xl px-3.5 text-xs font-semibold transition whitespace-nowrap ${
                      selectedDay === d.index
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {d.short}
                  </button>
                ))}
              </div>

              <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
                {timeSlots.map((slot) => {
                  const mapped = weeklyTimetable[selectedDay]?.find((e) => e.slotId === slot.id);
                  return (
                    <div
                      key={slot.id}
                      className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800 sm:flex-row sm:items-center"
                    >
                      <span className="font-mono text-xs font-medium text-slate-600 dark:text-slate-300">
                        {slot.label}
                      </span>
                      <select
                        value={mapped?.subjectId ?? ''}
                        onChange={(e) => setDaySlotSubject(selectedDay, slot.id, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
                      >
                        <option value="">Free / Unscheduled</option>
                        {subjects.map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-7 flex items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>

            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(4, s + 1))}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                <Check className="h-4 w-4" />
                Start Taking Attendance
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
