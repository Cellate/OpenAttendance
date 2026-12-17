import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Edit3,
  Plus,
  RotateCcw,
  Save,
  Share2,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {useApp} from '../context/AppContext';
import type {AttendanceRecord, TemplateBlock} from '../types/attendance';
import {triggerCelebrationConfetti} from '../utils/confetti';

async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

export const ResultAndHistoryView: React.FC = () => {
  const {
    activeProfile,
    activeSubjects,
    activeStudents,
    updateSession,
    addSubject,
    displayTime,
    formattedReportText,
    presentRolls,
    absentRolls,
    updateReportTemplate,
    saveSessionToHistory,
    loadHistoryIntoSession,
    deleteHistoryRecord,
    clearMarksOnly,
    resetSessionForNextClass,
    showToast,
  } = useApp();

  const [showNewSubjectInput, setShowNewSubjectInput] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [showTemplateEditor, setShowTemplateEditor] = useState(false);
  const [historyFilterSubject, setHistoryFilterSubject] = useState('ALL');
  const [confirmClearMarks, setConfirmClearMarks] = useState(false);
  const [confirmResetNext, setConfirmResetNext] = useState(false);

  const session = activeProfile.session;

  const handleAddInlineSubject = () => {
    const created = addSubject(newSubjectName, true);
    if (created) {
      setNewSubjectName('');
      setShowNewSubjectInput(false);
    }
  };

  const handleCopyOnly = async () => {
    const ok = await copyText(formattedReportText);
    if (ok) {
      triggerCelebrationConfetti();
      showToast('Report copied to clipboard');
    } else {
      showToast('Could not access clipboard');
    }
  };

  const handleSaveAndCopy = async () => {
    saveSessionToHistory();
    const ok = await copyText(formattedReportText);
    triggerCelebrationConfetti();
    showToast(ok ? 'Saved to history & copied' : 'Saved to history');
  };

  const handleCopyAndReset = async () => {
    saveSessionToHistory();
    await copyText(formattedReportText);
    triggerCelebrationConfetti();
    resetSessionForNextClass();
    showToast('Saved, copied & reset for next class');
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${activeProfile.label} Attendance`,
          text: formattedReportText,
        });
        triggerCelebrationConfetti();
        return;
      } catch {
        // Fallback to copy if share cancelled or unsupported
      }
    }
    await handleCopyOnly();
  };

  const moveBlock = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= activeProfile.reportTemplate.length) return;
    const copy = [...activeProfile.reportTemplate];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    updateReportTemplate(copy);
  };

  const updateBlock = (id: string, patch: Partial<TemplateBlock>) => {
    updateReportTemplate(
      activeProfile.reportTemplate.map((b) => (b.id === id ? {...b, ...patch} : b))
    );
  };

  const historySubjects = useMemo(() => {
    const names = new Set(activeProfile.history.map((h) => h.subjectName));
    return Array.from(names);
  }, [activeProfile.history]);

  const filteredHistory = useMemo(() => {
    if (historyFilterSubject === 'ALL') return activeProfile.history;
    return activeProfile.history.filter((h) => h.subjectName === historyFilterSubject);
  }, [activeProfile.history, historyFilterSubject]);

  const copyHistoryRecord = async (record: AttendanceRecord) => {
    const targetRolls = record.activeRollsSnapshot.filter(
      (r) => record.marks[r] === record.reportType
    );
    const label = record.reportType === 'P' ? 'Present' : 'Absent';
    const text = [
      `Subject : ${record.subjectName}`,
      `Date : ${record.date}`,
      `Time : ${record.timeLabel}`,
      `Roll No. (${label}) : ${targetRolls.length > 0 ? targetRolls.join(', ') : 'None'}`,
      `Count (${label}) : ${targetRolls.length} / ${record.activeRollsSnapshot.length}`,
    ].join('\n');

    const ok = await copyText(text);
    if (ok) {
      triggerCelebrationConfetti();
      showToast('History record copied');
    }
  };

  return (
    <div className="space-y-5">
      {/* Session Selectors */}
      <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {session.editingHistoryId && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200">
            <span>Editing saved history entry</span>
            <button
              type="button"
              onClick={() => updateSession((prev) => ({...prev, editingHistoryId: null}))}
              className="font-semibold underline"
            >
              Save as New Instead
            </button>
          </div>
        )}

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Subject
            </label>
            <button
              type="button"
              onClick={() => setShowNewSubjectInput((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              <Plus className="h-3.5 w-3.5" />
              New Subject
            </button>
          </div>

          <select
            value={session.selectedSubjectId}
            onChange={(e) =>
              updateSession((prev) => ({...prev, selectedSubjectId: e.target.value}))
            }
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
          >
            {activeSubjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.name}
              </option>
            ))}
            <option value="custom">One-off Custom Subject...</option>
          </select>

          {session.selectedSubjectId === 'custom' && (
            <input
              type="text"
              value={session.customSubjectName}
              onChange={(e) =>
                updateSession((prev) => ({...prev, customSubjectName: e.target.value}))
              }
              placeholder="Enter custom subject name"
              className="mt-2 w-full rounded-xl border border-indigo-300 bg-indigo-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-indigo-800 dark:bg-indigo-950/30"
            />
          )}

          {showNewSubjectInput && (
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddInlineSubject()}
                placeholder="Save permanent subject..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="button"
                onClick={handleAddInlineSubject}
                className="min-h-[40px] rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white"
              >
                Add
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Date
            </label>
            <input
              type="date"
              value={session.date}
              onChange={(e) => updateSession((prev) => ({...prev, date: e.target.value}))}
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Time Slot
            </label>
            <select
              value={session.selectedSlotId}
              onChange={(e) =>
                updateSession((prev) => ({...prev, selectedSlotId: e.target.value}))
              }
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
            >
              {activeProfile.timeSlots.map((slot) => (
                <option key={slot.id} value={slot.id}>
                  {slot.label}
                </option>
              ))}
              <option value="custom">Custom Time...</option>
            </select>
          </div>
        </div>

        {session.selectedSlotId === 'custom' && (
          <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
            <input
              type="time"
              value={session.customStartTime}
              onChange={(e) =>
                updateSession((prev) => ({...prev, customStartTime: e.target.value}))
              }
              className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="time"
              value={session.customEndTime}
              onChange={(e) =>
                updateSession((prev) => ({...prev, customEndTime: e.target.value}))
              }
              className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
        )}

        {/* Presentees / Absentees Segmented Toggle */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Report List Mode
          </label>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => updateSession((prev) => ({...prev, reportType: 'A'}))}
              className={`min-h-[40px] rounded-lg text-xs font-bold transition ${
                session.reportType === 'A'
                  ? 'bg-white text-rose-600 shadow-sm dark:bg-slate-800 dark:text-rose-400'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              Absentees ({absentRolls.length})
            </button>
            <button
              type="button"
              onClick={() => updateSession((prev) => ({...prev, reportType: 'P'}))}
              className={`min-h-[40px] rounded-lg text-xs font-bold transition ${
                session.reportType === 'P'
                  ? 'bg-white text-emerald-600 shadow-sm dark:bg-slate-800 dark:text-emerald-400'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              Presentees ({presentRolls.length})
            </button>
          </div>
        </div>
      </div>

      {/* Live Preview & Template Customizer */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-900 text-slate-100 shadow-sm dark:border-slate-800">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <span className="text-xs font-semibold text-slate-400">
            WhatsApp Preview · {activeStudents.length} Students
          </span>
          <button
            type="button"
            onClick={() => setShowTemplateEditor((v) => !v)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-slate-800 px-2.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {showTemplateEditor ? 'Done Editing' : 'Customize Format'}
          </button>
        </div>

        <pre className="whitespace-pre-wrap break-words px-4 py-4 font-mono text-xs leading-relaxed text-slate-100 sm:text-sm">
          {formattedReportText}
        </pre>

        {showTemplateEditor && (
          <div className="border-t border-slate-800 bg-slate-950/70 p-4">
            <p className="mb-3 text-xs text-slate-400">
              Toggle lines or reorder blocks for your department format:
            </p>
            <div className="space-y-2">
              {activeProfile.reportTemplate.map((blk, idx) => (
                <div
                  key={blk.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2"
                >
                  <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-200">
                    <input
                      type="checkbox"
                      checked={blk.enabled}
                      onChange={(e) => updateBlock(blk.id, {enabled: e.target.checked})}
                      className="h-4 w-4 accent-indigo-500"
                    />
                    <span>{blk.label}</span>
                  </label>

                  {(blk.type === 'title' || blk.type === 'footer') && blk.enabled && (
                    <input
                      type="text"
                      value={blk.customText ?? ''}
                      onChange={(e) => updateBlock(blk.id, {customText: e.target.value})}
                      placeholder={`Custom ${blk.label}`}
                      className="min-w-[140px] flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-white"
                    />
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveBlock(idx, -1)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                      aria-label={`Move ${blk.label} up`}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === activeProfile.reportTemplate.length - 1}
                      onClick={() => moveBlock(idx, 1)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                      aria-label={`Move ${blk.label} down`}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Primary Action Buttons */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => void handleCopyOnly()}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-800 transition active:scale-[0.97] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          <Copy className="h-4 w-4" />
          Copy
        </button>

        <button
          type="button"
          onClick={() => void handleSaveAndCopy()}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 text-xs font-bold text-white transition active:scale-[0.97] hover:bg-indigo-700 whitespace-nowrap"
        >
          <Save className="h-4 w-4" />
          Save & Copy
        </button>

        <button
          type="button"
          onClick={() => void handleCopyAndReset()}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 text-xs font-bold text-white transition active:scale-[0.97] hover:bg-emerald-700 whitespace-nowrap"
        >
          <Check className="h-4 w-4" />
          Copy & Reset
        </button>

        <button
          type="button"
          onClick={() => void handleShare()}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-800 transition active:scale-[0.97] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          <Share2 className="h-4 w-4" />
          Share
        </button>
      </div>

      {/* Session Reset Controls */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Session Controls
        </span>
        <div className="ml-auto flex flex-wrap gap-2">
          {!confirmClearMarks ? (
            <button
              type="button"
              onClick={() => setConfirmClearMarks(true)}
              className="min-h-[38px] rounded-xl border border-amber-200 bg-amber-50 px-3 text-xs font-semibold text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
            >
              Clear Marks
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                clearMarksOnly();
                setConfirmClearMarks(false);
              }}
              onMouseLeave={() => setConfirmClearMarks(false)}
              className="min-h-[38px] rounded-xl bg-amber-600 px-3 text-xs font-semibold text-white"
            >
              Confirm Clear Marks
            </button>
          )}

          {!confirmResetNext ? (
            <button
              type="button"
              onClick={() => setConfirmResetNext(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              New Session
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                resetSessionForNextClass();
                setConfirmResetNext(false);
              }}
              onMouseLeave={() => setConfirmResetNext(false)}
              className="min-h-[38px] rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white"
            >
              Confirm New Session
            </button>
          )}
        </div>
      </div>

      {/* Semester-Isolated History */}
      <div className="rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Saved History · {activeProfile.label}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeProfile.history.length} saved session
              {activeProfile.history.length === 1 ? '' : 's'} in this semester
            </p>
          </div>

          {historySubjects.length > 0 && (
            <select
              value={historyFilterSubject}
              onChange={(e) => setHistoryFilterSubject(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs outline-none dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="ALL">All Subjects</option>
              {historySubjects.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          )}
        </div>

        {filteredHistory.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No saved records yet. Press Save & Copy above to log an attendance session.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredHistory.map((record) => {
              const pCount = record.activeRollsSnapshot.filter(
                (r) => record.marks[r] === 'P'
              ).length;
              const aCount = record.activeRollsSnapshot.filter(
                (r) => record.marks[r] === 'A'
              ).length;
              return (
                <div key={record.id} className="space-y-2.5 px-5 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        {record.subjectName}
                      </h4>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                        <span>{record.date}</span>
                        <span aria-hidden="true">·</span>
                        <span>{record.timeLabel}</span>
                      </div>
                    </div>
                    <div className="text-right font-mono text-xs">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {pCount}P
                      </span>
                      <span className="mx-1 text-slate-400">/</span>
                      <span className="font-bold text-rose-600 dark:text-rose-400">
                        {aCount}A
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => loadHistoryIntoSession(record)}
                      className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Load / Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void copyHistoryRecord(record)}
                      className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteHistoryRecord(record.id)}
                      aria-label="Delete history item"
                      className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl bg-rose-50 text-rose-600 transition hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Note current time label for accessibility */}
      <span className="sr-only">Active time slot {displayTime}</span>
    </div>
  );
};
