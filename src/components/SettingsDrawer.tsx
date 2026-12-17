import {
  BarChart3,
  CalendarClock,
  Download,
  ExternalLink,
  FolderPlus,
  Lock,
  Monitor,
  Moon,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import React, {useRef, useState} from 'react';
import {
  APP_PACKAGE_ID,
  APP_VERSION,
  APP_VERSION_CODE,
  GITHUB_REPO_URL,
} from '../constants/appInfo';
import {useApp} from '../context/AppContext';
import type {DayIndex, TabId, ThemePreference} from '../types/attendance';
import {generateBatchRolls} from '../utils/storage';
import {createTimeSlot} from '../utils/timeSlots';
import {PWAInstallButton} from './PWAInstallButton';

interface SettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onCheckUpdates: () => void;
  onOpenStats: () => void;
  onPreviewLanding?: () => void;
}

type SettingsSection =
  | 'profiles'
  | 'students'
  | 'subjects'
  | 'timetable'
  | 'app';

const DAYS: {index: DayIndex; short: string}[] = [
  {index: 1, short: 'Mon'},
  {index: 2, short: 'Tue'},
  {index: 3, short: 'Wed'},
  {index: 4, short: 'Thu'},
  {index: 5, short: 'Fri'},
  {index: 6, short: 'Sat'},
  {index: 0, short: 'Sun'},
];

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  isOpen,
  onClose,
  onCheckUpdates,
  onOpenStats,
  onPreviewLanding,
}) => {
  const {
    state,
    activeProfile,
    switchProfile,
    createProfile,
    updateActiveProfileMeta,
    deleteProfile,
    resolvedTheme,
    setThemePreference,
    setDefaultTab,
    enableOrChangePin,
    disablePin,
    setLockOnResume,
    lockAppNow,
    addStudentsBatch,
    toggleStudentActive,
    removeStudent,
    addSubject,
    toggleSubjectActive,
    removeSubject,
    addTimeSlot,
    removeTimeSlot,
    setTimetableEntry,
    exportBackupJson,
    importBackupJson,
    showToast,
  } = useApp();

  const [section, setSection] = useState<SettingsSection>('profiles');

  // New Profile form
  const [showNewProfile, setShowNewProfile] = useState(false);
  const [newBranch, setNewBranch] = useState('');
  const [newBatch, setNewBatch] = useState(activeProfile.batch || '2024-27');
  const [newSem, setNewSem] = useState(Math.min(8, activeProfile.semesterNumber + 1));
  const [newInstitute, setNewInstitute] = useState(activeProfile.instituteName);
  const [cloneStudents, setCloneStudents] = useState(true);

  // Edit active profile metadata
  const [editInstitute, setEditInstitute] = useState(activeProfile.instituteName);
  const [editBranch, setEditBranch] = useState(activeProfile.branch);
  const [editBatch, setEditBatch] = useState(activeProfile.batch);
  const [editSem, setEditSem] = useState(activeProfile.semesterNumber);

  // Students
  const [batchPrefix, setBatchPrefix] = useState('');
  const [batchStart, setBatchStart] = useState('1');
  const [batchEnd, setBatchEnd] = useState('60');
  const [singleRoll, setSingleRoll] = useState('');

  // Subjects & Slots
  const [subjectInput, setSubjectInput] = useState('');
  const [slotStart, setSlotStart] = useState('09:00');
  const [slotEnd, setSlotEnd] = useState('10:00');
  const [ttDay, setTtDay] = useState<DayIndex>(1);

  // Optional 4-digit PIN lock controls
  const [pinFormMode, setPinFormMode] = useState<'none' | 'setup' | 'change' | 'disable'>('none');
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinBusy, setPinBusy] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const resetPinInputs = () => {
    setPinFormMode('none');
    setCurrentPinInput('');
    setNewPinInput('');
    setConfirmPinInput('');
    setPinError(null);
  };

  const handleSavePin = async () => {
    setPinError(null);
    if (!/^\d{4}$/.test(newPinInput)) {
      setPinError('Enter a 4-digit numeric PIN.');
      return;
    }
    if (newPinInput !== confirmPinInput) {
      setPinError('PIN confirmation does not match.');
      return;
    }
    setPinBusy(true);
    const res = await enableOrChangePin(
      newPinInput,
      pinFormMode === 'change' ? currentPinInput : undefined
    );
    setPinBusy(false);
    if (!res.ok) {
      setPinError(res.error || 'Could not update PIN.');
      return;
    }
    resetPinInputs();
  };

  const handleRemovePin = async () => {
    setPinError(null);
    if (!/^\d{4}$/.test(currentPinInput)) {
      setPinError('Enter your 4-digit PIN to confirm removal.');
      return;
    }
    setPinBusy(true);
    const res = await disablePin(currentPinInput);
    setPinBusy(false);
    if (!res.ok) {
      setPinError(res.error || 'Incorrect PIN.');
      return;
    }
    resetPinInputs();
  };

  const handleExportJson = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().split('T')[0];
    a.href = url;
    a.download = `openattendance-backup-${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported full JSON backup');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        importBackupJson(String(reader.result || ''));
      } catch {
        showToast('Invalid backup JSON file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Workspace Settings
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeProfile.label}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex gap-1 overflow-x-auto border-b border-slate-200 px-4 py-2.5 dark:border-slate-800 no-scrollbar">
          {(
            [
              {id: 'profiles', label: 'Semesters'},
              {id: 'students', label: 'Students'},
              {id: 'subjects', label: 'Subjects & Slots'},
              {id: 'timetable', label: 'Timetable'},
              {id: 'app', label: 'App & Security'},
            ] as {id: SettingsSection; label: string}[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`min-h-[36px] shrink-0 rounded-xl px-3 text-xs font-semibold transition whitespace-nowrap ${
                section === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Non-Intrusive Statistics Shortcut */}
        <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/60">
          <button
            type="button"
            onClick={onOpenStats}
            className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-left transition hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-600"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
                <BarChart3 className="h-4 w-4" />
              </div>
              <div>
                <div className="font-display text-xs font-bold text-slate-900 dark:text-white">
                  Attendance Statistics
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Top attendees, student %, &amp; subject breakdown ({activeProfile.history.length} saved)
                </div>
              </div>
            </div>
            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              Open
            </span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {section === 'profiles' && (
            <div className="space-y-5">
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold">
                    Branch & Semester Profiles
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowNewProfile((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    <FolderPlus className="h-3.5 w-3.5" />
                    New Semester
                  </button>
                </div>

                <div className="space-y-2">
                  {state.profiles.map((prof) => {
                    const isCurrent = prof.id === activeProfile.id;
                    return (
                      <div
                        key={prof.id}
                        className={`flex items-center justify-between gap-2 rounded-2xl border p-3 transition ${
                          isCurrent
                            ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-500 dark:bg-indigo-950/40'
                            : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            switchProfile(prof.id);
                            setEditInstitute(prof.instituteName);
                            setEditBranch(prof.branch);
                            setEditBatch(prof.batch);
                            setEditSem(prof.semesterNumber);
                          }}
                          className="flex-1 text-left"
                        >
                          <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                            {prof.label}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {prof.students.filter((s) => s.active).length} students ·{' '}
                            {prof.history.length} saved logs
                          </div>
                        </button>
                        {state.profiles.length > 1 && (
                          <button
                            type="button"
                            onClick={() => deleteProfile(prof.id)}
                            aria-label={`Delete ${prof.label}`}
                            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {showNewProfile && (
                <div className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-900 dark:bg-indigo-950/30">
                  <h4 className="font-display text-xs font-bold uppercase tracking-wide text-indigo-800 dark:text-indigo-200">
                    Create Isolated Profile
                  </h4>
                  <input
                    type="text"
                    value={newInstitute}
                    onChange={(e) => setNewInstitute(e.target.value)}
                    placeholder="Institute name"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newBranch}
                      onChange={(e) => setNewBranch(e.target.value)}
                      placeholder="Branch (e.g. CSE)"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                    <input
                      type="text"
                      value={newBatch}
                      onChange={(e) => setNewBatch(e.target.value)}
                      placeholder="Batch (2024-27)"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <select
                    value={newSem}
                    onChange={(e) => setNewSem(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={n}>
                        Semester {n}
                      </option>
                    ))}
                  </select>
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={cloneStudents}
                      onChange={(e) => setCloneStudents(e.target.checked)}
                      className="h-4 w-4 accent-indigo-600"
                    />
                    Carry over student roll list from current profile
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      createProfile({
                        instituteName: newInstitute,
                        branch: newBranch || activeProfile.branch,
                        batch: newBatch,
                        semesterNumber: newSem,
                        cloneFromActive: cloneStudents,
                      });
                      setShowNewProfile(false);
                      setNewBranch('');
                    }}
                    className="min-h-[40px] w-full rounded-xl bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    Create Profile
                  </button>
                </div>
              )}

              {/* Edit Current Profile Metadata */}
              <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <h4 className="font-display text-xs font-bold text-slate-700 dark:text-slate-300">
                  Edit Active Profile Details
                </h4>
                <input
                  type="text"
                  value={editInstitute}
                  onChange={(e) => setEditInstitute(e.target.value)}
                  placeholder="Institute Name"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={editBranch}
                    onChange={(e) => setEditBranch(e.target.value)}
                    placeholder="Branch"
                    className="col-span-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  <select
                    value={editSem}
                    onChange={(e) => setEditSem(Number(e.target.value))}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={n}>
                        Sem {n}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  value={editBatch}
                  onChange={(e) => setEditBatch(e.target.value)}
                  placeholder="Batch"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateActiveProfileMeta({
                      instituteName: editInstitute,
                      branch: editBranch,
                      batch: editBatch,
                      semesterNumber: editSem,
                    })
                  }
                  className="min-h-[40px] w-full rounded-xl bg-slate-900 text-xs font-semibold text-white dark:bg-slate-700"
                >
                  Save Profile Details
                </button>
              </div>
            </div>
          )}

          {section === 'students' && (
            <div className="space-y-5">
              <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
                <h3 className="font-display text-xs font-bold text-slate-700 dark:text-slate-300">
                  Batch Range Generator
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={batchPrefix}
                    onChange={(e) => setBatchPrefix(e.target.value)}
                    placeholder="Prefix"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                  <input
                    type="number"
                    value={batchStart}
                    onChange={(e) => setBatchStart(e.target.value)}
                    placeholder="Start"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                  <input
                    type="number"
                    value={batchEnd}
                    onChange={(e) => setBatchEnd(e.target.value)}
                    placeholder="End"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const s = Number.parseInt(batchStart, 10);
                    const e = Number.parseInt(batchEnd, 10);
                    if (!Number.isNaN(s) && !Number.isNaN(e)) {
                      addStudentsBatch(generateBatchRolls(s, e, batchPrefix.trim()));
                    }
                  }}
                  className="min-h-[38px] w-full rounded-xl bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Add Range
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={singleRoll}
                  onChange={(e) => setSingleRoll(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && singleRoll.trim()) {
                      addStudentsBatch([{roll: singleRoll.trim(), active: true}]);
                      setSingleRoll('');
                    }
                  }}
                  placeholder="Individual roll (e.g. 2023-C-3)"
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-950"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!singleRoll.trim()) return;
                    addStudentsBatch([{roll: singleRoll.trim(), active: true}]);
                    setSingleRoll('');
                  }}
                  className="min-h-[38px] rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white dark:bg-slate-700"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <div>
                <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
                  Tap a roll to enable/disable (disabled rolls stay hidden from marking).
                </p>
                <div className="grid max-h-72 grid-cols-4 gap-1.5 overflow-y-auto">
                  {activeProfile.students.map((st) => (
                    <div
                      key={st.roll}
                      className={`group flex items-center justify-between rounded-lg border px-2 py-1.5 font-mono text-[11px] ${
                        st.active
                          ? 'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200'
                          : 'border-slate-200 bg-slate-100 text-slate-400 line-through dark:border-slate-800 dark:bg-slate-950'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleStudentActive(st.roll)}
                        className="flex-1 truncate text-left font-semibold"
                      >
                        {st.roll}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeStudent(st.roll)}
                        aria-label={`Remove ${st.roll}`}
                        className="ml-1 text-slate-400 hover:text-rose-500"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {section === 'subjects' && (
            <div className="space-y-6">
              <div>
                <h3 className="mb-2 font-display text-sm font-bold">Subjects</h3>
                <div className="mb-3 flex gap-2">
                  <input
                    type="text"
                    value={subjectInput}
                    onChange={(e) => setSubjectInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && subjectInput.trim()) {
                        addSubject(subjectInput, false);
                        setSubjectInput('');
                      }
                    }}
                    placeholder="New subject name"
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!subjectInput.trim()) return;
                      addSubject(subjectInput, false);
                      setSubjectInput('');
                    }}
                    className="min-h-[38px] rounded-xl bg-indigo-600 px-3 text-white"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  {activeProfile.subjects.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-800"
                    >
                      <label className="flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={sub.active}
                          onChange={() => toggleSubjectActive(sub.id)}
                          className="h-4 w-4 accent-indigo-600"
                        />
                        <span className={sub.active ? 'font-medium' : 'text-slate-400 line-through'}>
                          {sub.name}
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => removeSubject(sub.id)}
                        className="text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-2 font-display text-sm font-bold">Time Slots</h3>
                <div className="mb-3 flex items-center gap-2">
                  <input
                    type="time"
                    value={slotStart}
                    onChange={(e) => setSlotStart(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  <span className="text-xs text-slate-400">-</span>
                  <input
                    type="time"
                    value={slotEnd}
                    onChange={(e) => setSlotEnd(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={() => addTimeSlot(createTimeSlot(slotStart, slotEnd))}
                    className="min-h-[38px] rounded-xl bg-indigo-600 px-3 text-white"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  {activeProfile.timeSlots.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs dark:border-slate-800"
                    >
                      <span>{slot.label}</span>
                      <button
                        type="button"
                        onClick={() => removeTimeSlot(slot.id)}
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

          {section === 'timetable' && (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200">
                <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Assign subjects per weekday. OpenAttendance checks your timetable first when picking the active class.
                </span>
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {DAYS.map((d) => (
                  <button
                    key={d.index}
                    type="button"
                    onClick={() => setTtDay(d.index)}
                    className={`min-h-[36px] shrink-0 rounded-xl px-3 text-xs font-semibold transition ${
                      ttDay === d.index
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {d.short}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                {activeProfile.timeSlots.map((slot) => {
                  const mapped = activeProfile.weeklyTimetable[ttDay]?.find(
                    (e) => e.slotId === slot.id
                  );
                  return (
                    <div
                      key={slot.id}
                      className="space-y-1.5 rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                    >
                      <div className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {slot.label}
                      </div>
                      <select
                        value={mapped?.subjectId ?? ''}
                        onChange={(e) =>
                          setTimetableEntry(ttDay, slot.id, e.target.value || null)
                        }
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-950"
                      >
                        <option value="">Free / Unscheduled</option>
                        {activeProfile.subjects
                          .filter((s) => s.active)
                          .map((sub) => (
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

          {section === 'app' && (
            <div className="space-y-6">
              {/* Theme & Default Tab */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold">Appearance</h3>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Active: {resolvedTheme === 'dark' ? 'Dark' : 'Light'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1 dark:bg-slate-950">
                  {(
                    [
                      {id: 'system', label: 'Device', Icon: Monitor},
                      {id: 'light', label: 'Light', Icon: Sun},
                      {id: 'dark', label: 'Dark', Icon: Moon},
                    ] as {id: ThemePreference; label: string; Icon: React.FC<{className?: string}>}[]
                  ).map(({id, label, Icon}) => {
                    const active = state.preferences.theme === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setThemePreference(id)}
                        className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition ${
                          active
                            ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-800 dark:text-indigo-400'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {label}
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Default Launch Tab
                  </label>
                  <select
                    value={state.preferences.defaultTab}
                    onChange={(e) => setDefaultTab(e.target.value as TabId)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none dark:border-slate-700 dark:bg-slate-950"
                  >
                    <option value="manual">Manual Keyboard Entry</option>
                    <option value="serial">Serial Swipe Cards</option>
                    <option value="grid">Grid Tap Chips</option>
                    <option value="result">Result & History</option>
                  </select>
                </div>
              </div>

              {/* Offline App Security (Optional 4-Digit PIN) */}
              <div className="space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-1.5 font-display text-sm font-bold">
                      <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                      Offline Security
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Optional 4-digit PIN lock stored securely on this device only.
                    </p>
                  </div>
                  {state.preferences.security?.pinEnabled && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        lockAppNow();
                      }}
                      className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-xl border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Lock Now
                    </button>
                  )}
                </div>

                {!state.preferences.security?.pinEnabled ? (
                  pinFormMode === 'setup' ? (
                    <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={newPinInput}
                        onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="New 4-digit PIN"
                        className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm tracking-widest outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
                      />
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={confirmPinInput}
                        onChange={(e) => setConfirmPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="Confirm 4-digit PIN"
                        className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm tracking-widest outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
                      />
                      {pinError && (
                        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                          {pinError}
                        </p>
                      )}
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={resetPinInputs}
                          className="min-h-[38px] flex-1 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={pinBusy}
                          onClick={() => void handleSavePin()}
                          className="min-h-[38px] flex-1 rounded-xl bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          Enable PIN
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        resetPinInputs();
                        setPinFormMode('setup');
                      }}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <Lock className="h-4 w-4" />
                      Set 4-Digit App PIN
                    </button>
                  )
                ) : (
                  <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950">
                    <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                      <span>Auto-lock when switching apps</span>
                      <input
                        type="checkbox"
                        checked={Boolean(state.preferences.security?.lockOnResume)}
                        onChange={(e) => setLockOnResume(e.target.checked)}
                        className="h-4 w-4 accent-indigo-600"
                      />
                    </label>

                    {pinFormMode === 'none' && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            resetPinInputs();
                            setPinFormMode('change');
                          }}
                          className="min-h-[38px] rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                          Change PIN
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            resetPinInputs();
                            setPinFormMode('disable');
                          }}
                          className="min-h-[38px] rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                        >
                          Turn Off PIN
                        </button>
                      </div>
                    )}

                    {pinFormMode === 'change' && (
                      <div className="space-y-2 border-t border-slate-200 pt-2.5 dark:border-slate-800">
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          value={currentPinInput}
                          onChange={(e) => setCurrentPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          placeholder="Current 4-digit PIN"
                          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm tracking-widest outline-none dark:border-slate-700 dark:bg-slate-900"
                        />
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          value={newPinInput}
                          onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          placeholder="New 4-digit PIN"
                          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm tracking-widest outline-none dark:border-slate-700 dark:bg-slate-900"
                        />
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          value={confirmPinInput}
                          onChange={(e) => setConfirmPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          placeholder="Confirm new PIN"
                          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm tracking-widest outline-none dark:border-slate-700 dark:bg-slate-900"
                        />
                        {pinError && (
                          <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                            {pinError}
                          </p>
                        )}
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={resetPinInputs}
                            className="min-h-[38px] flex-1 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={pinBusy}
                            onClick={() => void handleSavePin()}
                            className="min-h-[38px] flex-1 rounded-xl bg-indigo-600 text-xs font-semibold text-white disabled:opacity-50"
                          >
                            Update PIN
                          </button>
                        </div>
                      </div>
                    )}

                    {pinFormMode === 'disable' && (
                      <div className="space-y-2 border-t border-slate-200 pt-2.5 dark:border-slate-800">
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          value={currentPinInput}
                          onChange={(e) => setCurrentPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          placeholder="Enter current PIN to disable"
                          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm tracking-widest outline-none dark:border-slate-700 dark:bg-slate-900"
                        />
                        {pinError && (
                          <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                            {pinError}
                          </p>
                        )}
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={resetPinInputs}
                            className="min-h-[38px] flex-1 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={pinBusy}
                            onClick={() => void handleRemovePin()}
                            className="min-h-[38px] flex-1 rounded-xl bg-rose-600 text-xs font-semibold text-white disabled:opacity-50"
                          >
                            Remove PIN
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Offline JSON Backup */}
              <div className="space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
                <div>
                  <h3 className="font-display text-sm font-bold">Offline Data Backup</h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Export or restore all branches, semesters, timetables, and history as JSON (device PIN lock is never exported so backups stay portable).
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <Download className="h-4 w-4" />
                    Export JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <Upload className="h-4 w-4" />
                    Import JSON
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                </div>
              </div>

              {/* Updates & GitHub */}
              <div className="space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
                <div>
                  <h3 className="font-display text-sm font-bold">Updates & Releases</h3>
                  <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                    v{APP_VERSION} (build {APP_VERSION_CODE}) · {APP_PACKAGE_ID}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onCheckUpdates}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
                >
                  <RefreshCw className="h-4 w-4" />
                  Check for Updates
                </button>

                <PWAInstallButton />

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                  <a
                    href={GITHUB_REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-300"
                  >
                    GitHub Repository
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  {onPreviewLanding && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onPreviewLanding();
                      }}
                      className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      Preview Landing Site
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
