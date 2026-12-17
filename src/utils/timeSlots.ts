import type {BranchSemesterProfile, DayIndex, TimeSlot} from '../types/attendance';

export function formatMinutesTo12Hour(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${h12}:${mins.toString().padStart(2, '0')} ${period}`;
}

export function formatTime24To12(time24: string): string {
  if (!time24 || !time24.includes(':')) return '';
  const [hStr, mStr] = time24.split(':');
  const h = Number.parseInt(hStr, 10);
  const m = Number.parseInt(mStr, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return '';
  return formatMinutesTo12Hour(h * 60 + m);
}

export function parseTime24ToMinutes(time24: string): number {
  const [hStr, mStr] = time24.split(':');
  const h = Number.parseInt(hStr, 10);
  const m = Number.parseInt(mStr, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function createTimeSlot(start24: string, end24: string, id?: string): TimeSlot {
  const startMinutes = parseTime24ToMinutes(start24);
  const endMinutes = parseTime24ToMinutes(end24);
  return {
    id: id || `slot_${startMinutes}_${endMinutes}_${Math.random().toString(36).slice(2, 6)}`,
    label: `${formatMinutesTo12Hour(startMinutes)} - ${formatMinutesTo12Hour(endMinutes)}`,
    startMinutes,
    endMinutes,
  };
}

export interface AutoSelectionResult {
  slotId: string;
  subjectId: string | null;
  source: 'timetable' | 'nearest-slot' | 'fallback';
}

/**
 * Resolves the active class slot and subject automatically:
 * 1. Checks Weekly Timetable for classes running or recently ended ([start - 15m, end + 35m]).
 * 2. Falls back to the nearest ending / recently ended slot in saved timeSlots.
 */
export function resolveAutoSlotAndSubject(
  profile: Pick<BranchSemesterProfile, 'timeSlots' | 'weeklyTimetable' | 'subjects'>,
  now: Date = new Date()
): AutoSelectionResult {
  const slots = profile.timeSlots;
  if (!slots || slots.length === 0) {
    return {
      slotId: 'custom',
      subjectId: profile.subjects.find((s) => s.active)?.id ?? null,
      source: 'fallback',
    };
  }

  const dayIndex = now.getDay() as DayIndex;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const daySchedule = profile.weeklyTimetable?.[dayIndex] ?? [];

  // 1. Check Weekly Timetable first
  for (const entry of daySchedule) {
    const slot = slots.find((s) => s.id === entry.slotId);
    if (!slot) continue;
    const isWindowMatch =
      nowMinutes >= slot.startMinutes - 15 && nowMinutes <= slot.endMinutes + 35;
    if (isWindowMatch) {
      const subjectExists = profile.subjects.some(
        (sub) => sub.id === entry.subjectId && sub.active
      );
      return {
        slotId: slot.id,
        subjectId: subjectExists ? entry.subjectId : null,
        source: 'timetable',
      };
    }
  }

  // 2. Fallback to nearest ending / recently ended slot
  let bestSlot = slots[0];
  let bestScore = Number.POSITIVE_INFINITY;

  for (const slot of slots) {
    const diffFromEnd = nowMinutes - slot.endMinutes;
    // Prefer slots currently active or ended within the past 35 minutes
    const inOrRecentlyEnded =
      nowMinutes >= slot.startMinutes - 10 && diffFromEnd <= 35;
    const penalty = inOrRecentlyEnded ? 0 : 240;
    const score = penalty + Math.abs(diffFromEnd);
    if (score < bestScore) {
      bestScore = score;
      bestSlot = slot;
    }
  }

  // Check if the nearest slot happens to have a timetable entry today
  const mappedEntry = daySchedule.find((e) => e.slotId === bestSlot.id);
  const mappedSubjectId =
    mappedEntry && profile.subjects.some((s) => s.id === mappedEntry.subjectId && s.active)
      ? mappedEntry.subjectId
      : null;

  return {
    slotId: bestSlot.id,
    subjectId: mappedSubjectId,
    source: mappedSubjectId ? 'timetable' : 'nearest-slot',
  };
}

export function getTodayISO(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
