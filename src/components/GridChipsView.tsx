import {Plus, Search} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {useApp} from '../context/AppContext';

export const GridChipsView: React.FC<{onOpenQuickAdd: () => void}> = ({onOpenQuickAdd}) => {
  const {
    activeProfile,
    activeStudents,
    toggleGridRoll,
    presentRolls,
    absentRolls,
    unmarkedRolls,
  } = useApp();
  const [search, setSearch] = useState('');

  const visibleStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeStudents;
    return activeStudents.filter((s) => s.roll.toLowerCase().includes(q));
  }, [activeStudents, search]);

  return (
    <div className="space-y-4">
      {/* Live Summary & Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
            {presentRolls.length} Present
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
            {absentRolls.length} Absent
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-slate-500 dark:text-slate-400">
            {unmarkedRolls.length} Unmarked
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-44">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter roll..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <button
            type="button"
            onClick={onOpenQuickAdd}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white transition hover:bg-indigo-700 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        Tap a roll chip to cycle: 1st tap Present (P) → 2nd tap Absent (A) → 3rd tap Unmarked.
      </p>

      {/* Responsive Chip Grid */}
      {visibleStudents.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          No matching active roll numbers found.
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-7">
          {visibleStudents.map((st) => {
            const status = activeProfile.session.marks[st.roll];
            return (
              <button
                key={st.roll}
                type="button"
                onClick={() => toggleGridRoll(st.roll)}
                className={`relative flex min-h-[52px] flex-col items-center justify-center rounded-xl border px-1.5 py-2 text-center font-mono text-xs font-bold transition active:scale-[0.96] ${
                  status === 'P'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200'
                    : status === 'A'
                      ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-200'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-700'
                }`}
              >
                <span className="break-all leading-tight">{st.roll}</span>
                {status && (
                  <span className="mt-0.5 text-[10px] font-bold opacity-80">
                    {status}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
