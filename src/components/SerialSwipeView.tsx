import {ChevronLeft, ChevronRight, Check, Plus, X} from 'lucide-react';
import React, {useRef, useState} from 'react';
import {useApp} from '../context/AppContext';
import type {MarkStatus} from '../types/attendance';

export const SerialSwipeView: React.FC<{onOpenQuickAdd: () => void}> = ({onOpenQuickAdd}) => {
  const {activeProfile, activeStudents, markRoll, setSerialIndex} = useApp();
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startXRef = useRef<number | null>(null);

  const total = activeStudents.length;
  const safeIndex = total > 0 ? Math.min(activeProfile.session.serialIndex, total - 1) : 0;
  const currentStudent = activeStudents[safeIndex];
  const currentStatus = currentStudent
    ? activeProfile.session.marks[currentStudent.roll]
    : undefined;

  const advance = () => {
    if (safeIndex < total - 1) {
      setSerialIndex(safeIndex + 1);
    }
  };

  const commitMark = (status: MarkStatus) => {
    if (!currentStudent) return;
    markRoll(currentStudent.roll, status, false);
    setDragX(0);
    setIsDragging(false);
    advance();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!currentStudent) return;
    startXRef.current = e.clientX;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || startXRef.current === null) return;
    setDragX(e.clientX - startXRef.current);
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    if (dragX > 78) {
      commitMark('P');
    } else if (dragX < -78) {
      commitMark('A');
    } else {
      setDragX(0);
      setIsDragging(false);
    }
    startXRef.current = null;
  };

  if (total === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
        <p className="font-display text-base font-bold">No active students</p>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Add roll numbers to start serial swipe attendance.
        </p>
        <button
          type="button"
          onClick={onOpenQuickAdd}
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" />
          Add Roll Number
        </button>
      </div>
    );
  }

  const swipeHint =
    dragX > 36 ? 'Present' : dragX < -36 ? 'Absent' : null;

  return (
    <div className="flex flex-col items-center space-y-5">
      <div className="flex w-full max-w-sm items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>Swipe left for Absent · Swipe right for Present</span>
        <button
          type="button"
          onClick={onOpenQuickAdd}
          className="inline-flex min-h-[36px] items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Roll
        </button>
      </div>

      {/* Swipe Card */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          transform: `translate3d(${dragX}px, 0, 0) rotate(${dragX * 0.04}deg)`,
          transition: isDragging ? 'none' : 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className={`relative w-full max-w-sm touch-pan-y select-none rounded-3xl border bg-white p-7 text-center shadow-sm dark:bg-slate-900 ${
          dragX > 36
            ? 'border-emerald-400 dark:border-emerald-600'
            : dragX < -36
              ? 'border-rose-400 dark:border-rose-600'
              : 'border-slate-200 dark:border-slate-800'
        }`}
      >
        <div className="flex items-center justify-between text-xs font-medium text-slate-400">
          <span>Roll Number</span>
          {swipeHint ? (
            <span
              className={`font-bold ${
                swipeHint === 'Present' ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              {swipeHint}
            </span>
          ) : currentStatus ? (
            <span
              className={`font-bold ${
                currentStatus === 'P' ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              {currentStatus === 'P' ? 'P · Present' : 'A · Absent'}
            </span>
          ) : (
            <span>Unmarked</span>
          )}
        </div>

        <div
          className={`my-8 break-words font-mono font-bold tracking-tight text-slate-900 dark:text-white ${
            currentStudent.roll.length > 6 ? 'text-4xl' : 'text-6xl'
          }`}
        >
          {currentStudent.roll}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => commitMark('A')}
            className="flex min-h-[54px] flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 py-2.5 text-rose-700 transition active:scale-[0.97] hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300"
          >
            <X className="h-5 w-5" />
            <span className="mt-0.5 text-xs font-bold">Absent</span>
          </button>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => commitMark('P')}
            className="flex min-h-[54px] flex-col items-center justify-center rounded-2xl bg-emerald-600 py-2.5 text-white transition active:scale-[0.97] hover:bg-emerald-700"
          >
            <Check className="h-5 w-5" />
            <span className="mt-0.5 text-xs font-bold">Present</span>
          </button>
        </div>
      </div>

      {/* Navigation Strip */}
      <div className="flex w-full max-w-sm items-center justify-between">
        <button
          type="button"
          disabled={safeIndex === 0}
          onClick={() => setSerialIndex(safeIndex - 1)}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:opacity-35 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          aria-label="Previous student"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <span className="font-mono text-sm font-semibold text-slate-600 dark:text-slate-300">
          {safeIndex + 1} / {total}
        </span>

        <button
          type="button"
          disabled={safeIndex >= total - 1}
          onClick={() => setSerialIndex(safeIndex + 1)}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:opacity-35 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          aria-label="Next student"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};
