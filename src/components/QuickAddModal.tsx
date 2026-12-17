import {Plus, X} from 'lucide-react';
import React, {useState} from 'react';
import {useApp} from '../context/AppContext';

export const QuickAddModal: React.FC<{isOpen: boolean; onClose: () => void}> = ({
  isOpen,
  onClose,
}) => {
  const {quickAddRoll} = useApp();
  const [roll, setRoll] = useState('');
  const [markPresent, setMarkPresent] = useState(true);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roll.trim()) return;
    quickAddRoll(roll, markPresent);
    setRoll('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Quick-Add Student Roll
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <input
          type="text"
          autoFocus
          value={roll}
          onChange={(e) => setRoll(e.target.value)}
          placeholder="e.g. 2024-CL-405"
          className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 font-mono text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
        />

        <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={markPresent}
            onChange={(e) => setMarkPresent(e.target.checked)}
            className="h-4 w-4 accent-indigo-600"
          />
          Immediately mark Present in current session
        </label>

        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] flex-1 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Roll
          </button>
        </div>
      </form>
    </div>
  );
};
