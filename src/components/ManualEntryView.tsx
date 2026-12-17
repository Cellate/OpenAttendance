import {Check, Plus, RotateCcw, X} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import {useApp} from '../context/AppContext';
import type {MarkStatus} from '../types/attendance';

export const ManualEntryView: React.FC = () => {
  const {activeProfile, activeStudents, markRoll, quickAddRoll, showToast} = useApp();
  const [input, setInput] = useState('');
  const [missingCandidate, setMissingCandidate] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleMark = (status: MarkStatus) => {
    const query = input.trim();
    if (!query) return;

    const match = activeStudents.find(
      (s) => s.roll.toLowerCase() === query.toLowerCase()
    );

    if (match) {
      markRoll(match.roll, status, true);
      setInput('');
      setMissingCandidate(null);
      showToast(`${match.roll} marked ${status === 'P' ? 'Present' : 'Absent'}`);
      inputRef.current?.focus();
      return;
    }

    setMissingCandidate(query);
    showToast(`Roll ${query} is not in the active list`);
  };

  const handleQuickAddAndMark = () => {
    if (!missingCandidate) return;
    quickAddRoll(missingCandidate, true);
    setInput('');
    setMissingCandidate(null);
    inputRef.current?.focus();
  };

  const logs = activeProfile.session.manualLogs;

  return (
    <div className="space-y-5">
      {/* Primary Entry Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <label
            htmlFor="manual-roll-input"
            className="font-display text-sm font-bold text-slate-900 dark:text-white"
          >
            Enter Roll Number
          </label>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Press Enter to mark Present
          </span>
        </div>

        <input
          id="manual-roll-input"
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (missingCandidate) setMissingCandidate(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleMark('P');
            }
          }}
          placeholder="e.g. 67 or 2023-C-3"
          autoComplete="off"
          className="mt-3 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 font-mono text-lg font-semibold text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:bg-slate-900"
        />

        {missingCandidate && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            <span>
              <strong>{missingCandidate}</strong> is not in {activeProfile.label}.
            </span>
            <button
              type="button"
              onClick={handleQuickAddAndMark}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-amber-600 px-3 py-1.5 font-semibold text-white transition hover:bg-amber-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add & Mark Present
            </button>
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleMark('A')}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700 transition active:scale-[0.97] hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-950"
          >
            <X className="h-4 w-4" />
            Mark Absent
          </button>
          <button
            type="button"
            onClick={() => handleMark('P')}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition active:scale-[0.97] hover:bg-emerald-700"
          >
            <Check className="h-4 w-4" />
            Mark Present
          </button>
        </div>
      </div>

      {/* Recently Marked */}
      <div className="rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Recently Entered
          </h3>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
            {logs.length} entries
          </span>
        </div>

        {logs.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Type a roll number above and tap Enter to start marking.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {logs.slice(0, 8).map((entry) => {
              const current = activeProfile.session.marks[entry.roll];
              return (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 px-5 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                      {entry.roll}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(entry.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        markRoll(entry.roll, current === 'P' ? 'A' : 'P', false)
                      }
                      className={`min-h-[36px] rounded-xl px-3 text-xs font-bold transition ${
                        current === 'P'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : current === 'A'
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {current === 'P' ? 'P · Present' : current === 'A' ? 'A · Absent' : 'Cleared'}
                    </button>
                    {current && (
                      <button
                        type="button"
                        onClick={() => markRoll(entry.roll, null, false)}
                        aria-label={`Undo ${entry.roll}`}
                        className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
