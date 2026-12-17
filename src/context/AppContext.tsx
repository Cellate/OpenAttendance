import React, {createContext, useCallback, useContext, useEffect, useMemo, useState} from 'react';
import type {
  ActiveSession,
  AppRootState,
  AttendanceRecord,
  BranchSemesterProfile,
  DayIndex,
  MarkStatus,
  StudentRoll,
  SubjectItem,
  TabId,
  TemplateBlock,
  ThemePreference,
  TimeSlot,
} from '../types/attendance';
import {
  createPinCredentials,
  isValidFourDigitPin,
  resetPinThrottle,
  verifyPin,
} from '../utils/security';
import {
  buildBackupPayload,
  createBlankProfile,
  createSampleProfile,
  createSessionForProfile,
  loadInitialState,
  parseBackupPayload,
  saveStateToStorage,
  sortRollsNaturally,
} from '../utils/storage';
import {formatTime24To12, getTodayISO, resolveAutoSlotAndSubject} from '../utils/timeSlots';

interface ToastState {
  id: number;
  message: string;
}

interface AppContextValue {
  state: AppRootState;
  activeProfile: BranchSemesterProfile;
  activeStudents: StudentRoll[];
  activeSubjects: SubjectItem[];
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  toast: ToastState | null;
  showToast: (message: string) => void;

  // Onboarding & Profiles
  completeOnboardingWithSample: () => void;
  completeOnboardingWithProfile: (profile: BranchSemesterProfile) => void;
  skipOnboarding: () => void;
  switchProfile: (profileId: string) => void;
  createProfile: (params: {
    instituteName: string;
    branch: string;
    batch: string;
    semesterNumber: number;
    cloneFromActive?: boolean;
  }) => void;
  updateActiveProfileMeta: (updates: {
    instituteName: string;
    branch: string;
    batch: string;
    semesterNumber: number;
  }) => void;
  deleteProfile: (profileId: string) => void;

  // Preferences & Theme
  resolvedTheme: 'light' | 'dark';
  setThemePreference: (theme: ThemePreference) => void;
  cycleTheme: () => void;
  toggleTheme: () => void;
  setDefaultTab: (tab: TabId) => void;

  // Offline PIN Lock & Analytics Threshold
  isLocked: boolean;
  unlockWithPin: (pin: string) => Promise<boolean>;
  enableOrChangePin: (
    newPin: string,
    currentPin?: string
  ) => Promise<{ok: boolean; error?: string}>;
  disablePin: (currentPin: string) => Promise<{ok: boolean; error?: string}>;
  setLockOnResume: (enabled: boolean) => void;
  setAttendanceThreshold: (threshold: number) => void;
  lockAppNow: () => void;

  // Marking actions
  markRoll: (roll: string, status: MarkStatus | null, recordManualLog?: boolean) => void;
  toggleGridRoll: (roll: string) => void;
  setSerialIndex: (index: number) => void;
  quickAddRoll: (roll: string, markPresent?: boolean) => boolean;

  // Students, Subjects, Slots, Timetable
  addStudentsBatch: (rolls: StudentRoll[]) => number;
  toggleStudentActive: (roll: string) => void;
  removeStudent: (roll: string) => void;
  addSubject: (name: string, selectImmediately?: boolean) => SubjectItem | null;
  toggleSubjectActive: (id: string) => void;
  removeSubject: (id: string) => void;
  addTimeSlot: (slot: TimeSlot) => void;
  removeTimeSlot: (id: string) => void;
  setTimetableEntry: (day: DayIndex, slotId: string, subjectId: string | null) => void;

  // Session & Report controls
  updateSession: (updater: (prev: ActiveSession) => ActiveSession) => void;
  displaySubject: string;
  displayTime: string;
  formattedReportText: string;
  presentRolls: string[];
  absentRolls: string[];
  unmarkedRolls: string[];
  updateReportTemplate: (blocks: TemplateBlock[]) => void;

  // History & Reset
  saveSessionToHistory: () => AttendanceRecord;
  loadHistoryIntoSession: (record: AttendanceRecord) => void;
  deleteHistoryRecord: (id: string) => void;
  clearMarksOnly: () => void;
  resetSessionForNextClass: () => void;

  // Backup Export / Import
  exportBackupJson: () => string;
  importBackupJson: (jsonText: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export const AppProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [state, setState] = useState<AppRootState>(() => loadInitialState());
  const [activeTab, setActiveTab] = useState<TabId>(() => state.preferences.defaultTab);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [systemDark, setSystemDark] = useState<boolean>(() => getSystemPrefersDark());
  const [isLocked, setIsLocked] = useState<boolean>(
    () => Boolean(state.preferences.security?.pinEnabled && state.preferences.security?.pinHash)
  );

  const resolvedTheme: 'light' | 'dark' =
    state.preferences.theme === 'system'
      ? systemDark
        ? 'dark'
        : 'light'
      : state.preferences.theme;

  const showToast = useCallback((message: string) => {
    setToast({id: Date.now(), message});
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Listen for OS light/dark changes in real time
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemDark(mq.matches);
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
    mq.addListener(handler);
    return () => mq.removeListener(handler);
  }, []);

  // Optional auto-lock when app goes to background
  useEffect(() => {
    const sec = state.preferences.security;
    if (!sec?.pinEnabled || !sec?.lockOnResume) return;
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        setIsLocked(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [state.preferences.security]);

  // Persist on every state change
  useEffect(() => {
    saveStateToStorage(state);
  }, [state]);

  // Sync dark class, color-scheme, and theme-color meta on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', resolvedTheme === 'dark' ? '#020617' : '#F8FAFC');
    }
  }, [resolvedTheme]);

  const activeProfile = useMemo(() => {
    return (
      state.profiles.find((p) => p.id === state.activeProfileId) || state.profiles[0]
    );
  }, [state.profiles, state.activeProfileId]);

  const mutateActiveProfile = useCallback(
    (updater: (profile: BranchSemesterProfile) => BranchSemesterProfile) => {
      setState((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === prev.activeProfileId ? updater(p) : p
        ),
      }));
    },
    []
  );

  const activeStudents = useMemo(
    () => activeProfile.students.filter((s) => s.active),
    [activeProfile.students]
  );

  const activeSubjects = useMemo(
    () => activeProfile.subjects.filter((s) => s.active),
    [activeProfile.subjects]
  );

  const completeOnboardingWithSample = useCallback(() => {
    const sample = createSampleProfile();
    setState((prev) => ({
      ...prev,
      activeProfileId: sample.id,
      profiles: [sample],
      preferences: {...prev.preferences, onboardingCompleted: true},
    }));
    setActiveTab(state.preferences.defaultTab);
    showToast('Sample semester loaded');
  }, [showToast, state.preferences.defaultTab]);

  const completeOnboardingWithProfile = useCallback(
    (profile: BranchSemesterProfile) => {
      setState((prev) => ({
        ...prev,
        activeProfileId: profile.id,
        profiles: [profile],
        preferences: {...prev.preferences, onboardingCompleted: true},
      }));
      setActiveTab(state.preferences.defaultTab);
      showToast(`${profile.label} is ready`);
    },
    [showToast, state.preferences.defaultTab]
  );

  const skipOnboarding = useCallback(() => {
    setState((prev) => ({
      ...prev,
      preferences: {...prev.preferences, onboardingCompleted: true},
    }));
  }, []);

  const switchProfile = useCallback(
    (profileId: string) => {
      setState((prev) => {
        const target = prev.profiles.find((p) => p.id === profileId);
        if (!target) return prev;
        // Refresh auto-selected slot if no marks have been entered yet
        const hasMarks = Object.keys(target.session.marks).length > 0;
        const refreshedSession = hasMarks
          ? target.session
          : {
              ...target.session,
              date: getTodayISO(),
              ...(() => {
                const auto = resolveAutoSlotAndSubject(target);
                return {
                  selectedSlotId: auto.slotId,
                  selectedSubjectId: auto.subjectId ?? target.session.selectedSubjectId,
                };
              })(),
            };
        return {
          ...prev,
          activeProfileId: profileId,
          profiles: prev.profiles.map((p) =>
            p.id === profileId ? {...p, session: refreshedSession} : p
          ),
        };
      });
      showToast('Switched semester profile');
    },
    [showToast]
  );

  const createProfile = useCallback(
    (params: {
      instituteName: string;
      branch: string;
      batch: string;
      semesterNumber: number;
      cloneFromActive?: boolean;
    }) => {
      const nextProfile = createBlankProfile({
        instituteName: params.instituteName,
        branch: params.branch,
        batch: params.batch,
        semesterNumber: params.semesterNumber,
        students: params.cloneFromActive ? activeProfile.students : [],
        subjects: params.cloneFromActive
          ? activeProfile.subjects.map((s) => ({...s}))
          : undefined,
        timeSlots: params.cloneFromActive
          ? activeProfile.timeSlots.map((t) => ({...t}))
          : createBlankProfile(params).timeSlots,
      });

      setState((prev) => ({
        ...prev,
        activeProfileId: nextProfile.id,
        profiles: [...prev.profiles, nextProfile],
      }));
      showToast(`Created ${nextProfile.label}`);
    },
    [activeProfile.students, activeProfile.subjects, activeProfile.timeSlots, showToast]
  );

  const updateActiveProfileMeta = useCallback(
    (updates: {
      instituteName: string;
      branch: string;
      batch: string;
      semesterNumber: number;
    }) => {
      mutateActiveProfile((p) => {
        const branchClean = updates.branch.trim() || p.branch;
        return {
          ...p,
          instituteName: updates.instituteName.trim(),
          branch: branchClean,
          batch: updates.batch.trim(),
          semesterNumber: updates.semesterNumber,
          label: `${branchClean} · Sem ${updates.semesterNumber}`,
        };
      });
      showToast('Profile details updated');
    },
    [mutateActiveProfile, showToast]
  );

  const deleteProfile = useCallback(
    (profileId: string) => {
      setState((prev) => {
        if (prev.profiles.length <= 1) return prev;
        const remaining = prev.profiles.filter((p) => p.id !== profileId);
        const nextActive =
          prev.activeProfileId === profileId ? remaining[0].id : prev.activeProfileId;
        return {
          ...prev,
          activeProfileId: nextActive,
          profiles: remaining,
        };
      });
      showToast('Profile deleted');
    },
    [showToast]
  );

  const setThemePreference = useCallback(
    (theme: ThemePreference) => {
      setState((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          theme,
        },
      }));
      const label =
        theme === 'system'
          ? 'Theme: Follow Device'
          : theme === 'dark'
            ? 'Theme: Dark Mode'
            : 'Theme: Light Mode';
      showToast(label);
    },
    [showToast]
  );

  const cycleTheme = useCallback(() => {
    const order: ThemePreference[] = ['system', 'light', 'dark'];
    const currentIdx = order.indexOf(state.preferences.theme);
    const next = order[(currentIdx + 1) % order.length];
    setThemePreference(next);
  }, [setThemePreference, state.preferences.theme]);

  const toggleTheme = useCallback(() => {
    cycleTheme();
  }, [cycleTheme]);

  const setDefaultTab = useCallback(
    (tab: TabId) => {
      setState((prev) => ({
        ...prev,
        preferences: {...prev.preferences, defaultTab: tab},
      }));
      showToast('Default launch tab updated');
    },
    [showToast]
  );

  const unlockWithPin = useCallback(
    async (candidatePin: string): Promise<boolean> => {
      const sec = state.preferences.security;
      if (!sec?.pinEnabled) {
        setIsLocked(false);
        return true;
      }
      const ok = await verifyPin(candidatePin, sec.pinHash, sec.pinSalt);
      if (ok) {
        resetPinThrottle();
        setIsLocked(false);
      }
      return ok;
    },
    [state.preferences.security]
  );

  const enableOrChangePin = useCallback(
    async (
      newPin: string,
      currentPin?: string
    ): Promise<{ok: boolean; error?: string}> => {
      if (!isValidFourDigitPin(newPin)) {
        return {ok: false, error: 'PIN must be exactly 4 digits.'};
      }
      const sec = state.preferences.security;
      if (sec?.pinEnabled) {
        const verified = await verifyPin(currentPin || '', sec.pinHash, sec.pinSalt);
        if (!verified) {
          return {ok: false, error: 'Current PIN is incorrect.'};
        }
      }
      const {pinHash, pinSalt} = await createPinCredentials(newPin);
      setState((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          security: {
            ...prev.preferences.security,
            pinEnabled: true,
            pinHash,
            pinSalt,
          },
        },
      }));
      resetPinThrottle();
      setIsLocked(false);
      showToast(sec?.pinEnabled ? 'App PIN updated' : '4-digit App PIN enabled');
      return {ok: true};
    },
    [showToast, state.preferences.security]
  );

  const disablePin = useCallback(
    async (currentPin: string): Promise<{ok: boolean; error?: string}> => {
      const sec = state.preferences.security;
      if (sec?.pinEnabled) {
        const verified = await verifyPin(currentPin, sec.pinHash, sec.pinSalt);
        if (!verified) {
          return {ok: false, error: 'Incorrect PIN.'};
        }
      }
      setState((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          security: {
            ...prev.preferences.security,
            pinEnabled: false,
            pinHash: null,
            pinSalt: null,
          },
        },
      }));
      resetPinThrottle();
      setIsLocked(false);
      showToast('App PIN lock removed');
      return {ok: true};
    },
    [showToast, state.preferences.security]
  );

  const setLockOnResume = useCallback(
    (enabled: boolean) => {
      setState((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          security: {
            ...prev.preferences.security,
            lockOnResume: enabled,
          },
        },
      }));
      showToast(enabled ? 'Auto-lock on background enabled' : 'Auto-lock on background off');
    },
    [showToast]
  );

  const setAttendanceThreshold = useCallback(
    (threshold: number) => {
      const clean = Math.max(1, Math.min(100, Math.round(threshold)));
      setState((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          security: {
            ...prev.preferences.security,
            attendanceThreshold: clean,
          },
        },
      }));
    },
    []
  );

  const lockAppNow = useCallback(() => {
    if (state.preferences.security?.pinEnabled) {
      setIsLocked(true);
    }
  }, [state.preferences.security?.pinEnabled]);

  const markRoll = useCallback(
    (roll: string, status: MarkStatus | null, recordManualLog = false) => {
      mutateActiveProfile((p) => {
        const nextMarks = {...p.session.marks};
        if (status === null) {
          delete nextMarks[roll];
        } else {
          nextMarks[roll] = status;
        }
        const nextLogs =
          recordManualLog && status !== null
            ? [
                {
                  id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  roll,
                  status,
                  timestamp: Date.now(),
                },
                ...p.session.manualLogs,
              ].slice(0, 25)
            : p.session.manualLogs;

        return {
          ...p,
          session: {
            ...p.session,
            marks: nextMarks,
            manualLogs: nextLogs,
          },
        };
      });
    },
    [mutateActiveProfile]
  );

  const toggleGridRoll = useCallback(
    (roll: string) => {
      mutateActiveProfile((p) => {
        const current = p.session.marks[roll];
        const nextMarks = {...p.session.marks};
        if (!current) nextMarks[roll] = 'P';
        else if (current === 'P') nextMarks[roll] = 'A';
        else delete nextMarks[roll];
        return {
          ...p,
          session: {...p.session, marks: nextMarks},
        };
      });
    },
    [mutateActiveProfile]
  );

  const setSerialIndex = useCallback(
    (index: number) => {
      mutateActiveProfile((p) => ({
        ...p,
        session: {
          ...p.session,
          serialIndex: Math.max(0, index),
        },
      }));
    },
    [mutateActiveProfile]
  );

  const quickAddRoll = useCallback(
    (rollRaw: string, markPresent = false): boolean => {
      const clean = rollRaw.trim();
      if (!clean) return false;
      let added = false;
      mutateActiveProfile((p) => {
        const existing = p.students.find(
          (s) => s.roll.toLowerCase() === clean.toLowerCase()
        );
        let nextStudents = p.students;
        let resolvedRoll = clean;
        if (existing) {
          resolvedRoll = existing.roll;
          nextStudents = p.students.map((s) =>
            s.roll === existing.roll ? {...s, active: true} : s
          );
          added = !existing.active;
        } else {
          nextStudents = sortRollsNaturally([...p.students, {roll: clean, active: true}]);
          added = true;
        }
        const nextMarks = markPresent
          ? {...p.session.marks, [resolvedRoll]: 'P' as MarkStatus}
          : p.session.marks;
        const nextLogs = markPresent
          ? [
              {
                id: `log_${Date.now()}`,
                roll: resolvedRoll,
                status: 'P' as MarkStatus,
                timestamp: Date.now(),
              },
              ...p.session.manualLogs,
            ].slice(0, 25)
          : p.session.manualLogs;

        return {
          ...p,
          students: nextStudents,
          session: {
            ...p.session,
            marks: nextMarks,
            manualLogs: nextLogs,
          },
        };
      });
      showToast(markPresent ? `Added & marked ${clean} Present` : `Added Roll ${clean}`);
      return added;
    },
    [mutateActiveProfile, showToast]
  );

  const addStudentsBatch = useCallback(
    (rolls: StudentRoll[]): number => {
      let addedCount = 0;
      mutateActiveProfile((p) => {
        const existingMap = new Map(p.students.map((s) => [s.roll.toLowerCase(), s]));
        for (const item of rolls) {
          const clean = item.roll.trim();
          if (!clean) continue;
          const key = clean.toLowerCase();
          if (!existingMap.has(key)) {
            existingMap.set(key, {roll: clean, active: item.active});
            addedCount++;
          }
        }
        return {
          ...p,
          students: sortRollsNaturally(Array.from(existingMap.values())),
        };
      });
      if (addedCount > 0) {
        showToast(`Added ${addedCount} roll number${addedCount > 1 ? 's' : ''}`);
      }
      return addedCount;
    },
    [mutateActiveProfile, showToast]
  );

  const toggleStudentActive = useCallback(
    (roll: string) => {
      mutateActiveProfile((p) => ({
        ...p,
        students: p.students.map((s) =>
          s.roll === roll ? {...s, active: !s.active} : s
        ),
      }));
    },
    [mutateActiveProfile]
  );

  const removeStudent = useCallback(
    (roll: string) => {
      mutateActiveProfile((p) => {
        const nextMarks = {...p.session.marks};
        delete nextMarks[roll];
        return {
          ...p,
          students: p.students.filter((s) => s.roll !== roll),
          session: {...p.session, marks: nextMarks},
        };
      });
    },
    [mutateActiveProfile]
  );

  const addSubject = useCallback(
    (nameRaw: string, selectImmediately = false): SubjectItem | null => {
      const clean = nameRaw.trim();
      if (!clean) return null;
      const newSub: SubjectItem = {
        id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: clean,
        active: true,
      };
      mutateActiveProfile((p) => {
        const existing = p.subjects.find(
          (s) => s.name.toLowerCase() === clean.toLowerCase()
        );
        if (existing) {
          return {
            ...p,
            subjects: p.subjects.map((s) =>
              s.id === existing.id ? {...s, active: true} : s
            ),
            session: selectImmediately
              ? {...p.session, selectedSubjectId: existing.id}
              : p.session,
          };
        }
        return {
          ...p,
          subjects: [...p.subjects, newSub],
          session: selectImmediately
            ? {...p.session, selectedSubjectId: newSub.id}
            : p.session,
        };
      });
      showToast(`Added subject "${clean}"`);
      return newSub;
    },
    [mutateActiveProfile, showToast]
  );

  const toggleSubjectActive = useCallback(
    (id: string) => {
      mutateActiveProfile((p) => ({
        ...p,
        subjects: p.subjects.map((s) => (s.id === id ? {...s, active: !s.active} : s)),
      }));
    },
    [mutateActiveProfile]
  );

  const removeSubject = useCallback(
    (id: string) => {
      mutateActiveProfile((p) => ({
        ...p,
        subjects: p.subjects.filter((s) => s.id !== id),
      }));
    },
    [mutateActiveProfile]
  );

  const addTimeSlot = useCallback(
    (slot: TimeSlot) => {
      mutateActiveProfile((p) => ({
        ...p,
        timeSlots: [...p.timeSlots, slot].sort((a, b) => a.startMinutes - b.startMinutes),
      }));
      showToast(`Added slot ${slot.label}`);
    },
    [mutateActiveProfile, showToast]
  );

  const removeTimeSlot = useCallback(
    (id: string) => {
      mutateActiveProfile((p) => ({
        ...p,
        timeSlots: p.timeSlots.filter((t) => t.id !== id),
      }));
    },
    [mutateActiveProfile]
  );

  const setTimetableEntry = useCallback(
    (day: DayIndex, slotId: string, subjectId: string | null) => {
      mutateActiveProfile((p) => {
        const currentDay = p.weeklyTimetable[day] ?? [];
        const filtered = currentDay.filter((e) => e.slotId !== slotId);
        const updatedDay = subjectId ? [...filtered, {slotId, subjectId}] : filtered;
        return {
          ...p,
          weeklyTimetable: {
            ...p.weeklyTimetable,
            [day]: updatedDay,
          },
        };
      });
    },
    [mutateActiveProfile]
  );

  const updateSession = useCallback(
    (updater: (prev: ActiveSession) => ActiveSession) => {
      mutateActiveProfile((p) => ({
        ...p,
        session: updater(p.session),
      }));
    },
    [mutateActiveProfile]
  );

  const displaySubject = useMemo(() => {
    if (activeProfile.session.selectedSubjectId === 'custom') {
      return activeProfile.session.customSubjectName.trim() || 'Custom Subject';
    }
    return (
      activeProfile.subjects.find((s) => s.id === activeProfile.session.selectedSubjectId)
        ?.name ||
      activeSubjects[0]?.name ||
      'Subject'
    );
  }, [
    activeProfile.session.selectedSubjectId,
    activeProfile.session.customSubjectName,
    activeProfile.subjects,
    activeSubjects,
  ]);

  const displayTime = useMemo(() => {
    if (activeProfile.session.selectedSlotId === 'custom') {
      const start = formatTime24To12(activeProfile.session.customStartTime);
      const end = formatTime24To12(activeProfile.session.customEndTime);
      return start && end ? `${start} - ${end}` : 'Custom Time';
    }
    return (
      activeProfile.timeSlots.find((t) => t.id === activeProfile.session.selectedSlotId)
        ?.label ||
      activeProfile.timeSlots[0]?.label ||
      'Custom Time'
    );
  }, [
    activeProfile.session.selectedSlotId,
    activeProfile.session.customStartTime,
    activeProfile.session.customEndTime,
    activeProfile.timeSlots,
  ]);

  const {presentRolls, absentRolls, unmarkedRolls} = useMemo(() => {
    const present: string[] = [];
    const absent: string[] = [];
    const unmarked: string[] = [];
    for (const s of activeStudents) {
      const status = activeProfile.session.marks[s.roll];
      if (status === 'P') present.push(s.roll);
      else if (status === 'A') absent.push(s.roll);
      else unmarked.push(s.roll);
    }
    return {presentRolls: present, absentRolls: absent, unmarkedRolls: unmarked};
  }, [activeStudents, activeProfile.session.marks]);

  const formattedReportText = useMemo(() => {
    const targetRolls =
      activeProfile.session.reportType === 'P' ? presentRolls : absentRolls;
    const statusLabel =
      activeProfile.session.reportType === 'P' ? 'Present' : 'Absent';
    const rollListStr = targetRolls.length > 0 ? targetRolls.join(', ') : 'None';

    const lines: string[] = [];
    for (const block of activeProfile.reportTemplate) {
      if (!block.enabled) continue;
      switch (block.type) {
        case 'institute':
          if (activeProfile.instituteName) lines.push(activeProfile.instituteName);
          break;
        case 'title':
          if (block.customText?.trim()) lines.push(block.customText.trim());
          break;
        case 'context': {
          const parts = [
            activeProfile.branch,
            `Sem ${activeProfile.semesterNumber}`,
            activeProfile.batch ? `Batch ${activeProfile.batch}` : '',
          ].filter(Boolean);
          if (parts.length > 0) lines.push(parts.join(' · '));
          break;
        }
        case 'subject':
          lines.push(`Subject : ${displaySubject}`);
          break;
        case 'date':
          lines.push(`Date : ${activeProfile.session.date}`);
          break;
        case 'time':
          lines.push(`Time : ${displayTime}`);
          break;
        case 'spacer':
          lines.push('');
          break;
        case 'rolls':
          lines.push(`Roll No. (${statusLabel}) : ${rollListStr}`);
          break;
        case 'count':
          lines.push(
            `Count (${statusLabel}) : ${targetRolls.length} / ${activeStudents.length}`
          );
          break;
        case 'footer':
          if (block.customText?.trim()) lines.push(block.customText.trim());
          break;
      }
    }
    return lines.join('\n');
  }, [
    activeProfile.reportTemplate,
    activeProfile.instituteName,
    activeProfile.branch,
    activeProfile.semesterNumber,
    activeProfile.batch,
    activeProfile.session.reportType,
    activeProfile.session.date,
    presentRolls,
    absentRolls,
    displaySubject,
    displayTime,
    activeStudents.length,
  ]);

  const updateReportTemplate = useCallback(
    (blocks: TemplateBlock[]) => {
      mutateActiveProfile((p) => ({
        ...p,
        reportTemplate: blocks,
      }));
    },
    [mutateActiveProfile]
  );

  const saveSessionToHistory = useCallback((): AttendanceRecord => {
    const now = Date.now();
    const editingId = activeProfile.session.editingHistoryId;
    const record: AttendanceRecord = {
      id: editingId || `hist_${now}_${Math.random().toString(36).slice(2, 6)}`,
      date: activeProfile.session.date,
      timeLabel: displayTime,
      subjectName: displaySubject,
      marks: {...activeProfile.session.marks},
      activeRollsSnapshot: activeStudents.map((s) => s.roll),
      reportType: activeProfile.session.reportType,
      createdAt: editingId
        ? activeProfile.history.find((h) => h.id === editingId)?.createdAt ?? now
        : now,
      updatedAt: now,
    };

    mutateActiveProfile((p) => {
      const existingIdx = editingId
        ? p.history.findIndex((h) => h.id === editingId)
        : -1;
      const nextHistory =
        existingIdx >= 0
          ? p.history.map((h, i) => (i === existingIdx ? record : h))
          : [record, ...p.history];
      return {
        ...p,
        history: nextHistory,
        session: {
          ...p.session,
          editingHistoryId: record.id,
        },
      };
    });

    return record;
  }, [
    activeProfile.session.editingHistoryId,
    activeProfile.session.date,
    activeProfile.session.marks,
    activeProfile.session.reportType,
    activeProfile.history,
    activeStudents,
    displaySubject,
    displayTime,
    mutateActiveProfile,
  ]);

  const loadHistoryIntoSession = useCallback(
    (record: AttendanceRecord) => {
      mutateActiveProfile((p) => {
        const matchedSubject = p.subjects.find(
          (s) => s.name.toLowerCase() === record.subjectName.toLowerCase()
        );
        const matchedSlot = p.timeSlots.find((t) => t.label === record.timeLabel);
        return {
          ...p,
          session: {
            ...p.session,
            date: record.date,
            selectedSubjectId: matchedSubject ? matchedSubject.id : 'custom',
            customSubjectName: matchedSubject ? '' : record.subjectName,
            selectedSlotId: matchedSlot ? matchedSlot.id : 'custom',
            reportType: record.reportType,
            marks: {...record.marks},
            serialIndex: 0,
            manualLogs: [],
            editingHistoryId: record.id,
          },
        };
      });
      showToast('Loaded record into editor');
    },
    [mutateActiveProfile, showToast]
  );

  const deleteHistoryRecord = useCallback(
    (id: string) => {
      mutateActiveProfile((p) => ({
        ...p,
        history: p.history.filter((h) => h.id !== id),
        session:
          p.session.editingHistoryId === id
            ? {...p.session, editingHistoryId: null}
            : p.session,
      }));
      showToast('Deleted from history');
    },
    [mutateActiveProfile, showToast]
  );

  const clearMarksOnly = useCallback(() => {
    mutateActiveProfile((p) => ({
      ...p,
      session: {
        ...p.session,
        marks: {},
        serialIndex: 0,
        manualLogs: [],
        editingHistoryId: null,
      },
    }));
    showToast('Cleared attendance marks');
  }, [mutateActiveProfile, showToast]);

  const resetSessionForNextClass = useCallback(() => {
    mutateActiveProfile((p) => ({
      ...p,
      session: createSessionForProfile(p),
    }));
    showToast('Ready for next class');
  }, [mutateActiveProfile, showToast]);

  const exportBackupJson = useCallback((): string => {
    return JSON.stringify(buildBackupPayload(state), null, 2);
  }, [state]);

  const importBackupJson = useCallback(
    (jsonText: string) => {
      const restored = parseBackupPayload(jsonText);
      setState(restored);
      showToast(`Restored ${restored.profiles.length} semester profile(s)`);
    },
    [showToast]
  );

  const value: AppContextValue = {
    state,
    activeProfile,
    activeStudents,
    activeSubjects,
    activeTab,
    setActiveTab,
    toast,
    showToast,
    completeOnboardingWithSample,
    completeOnboardingWithProfile,
    skipOnboarding,
    switchProfile,
    createProfile,
    updateActiveProfileMeta,
    deleteProfile,
    resolvedTheme,
    setThemePreference,
    cycleTheme,
    toggleTheme,
    setDefaultTab,
    isLocked,
    unlockWithPin,
    enableOrChangePin,
    disablePin,
    setLockOnResume,
    setAttendanceThreshold,
    lockAppNow,
    markRoll,
    toggleGridRoll,
    setSerialIndex,
    quickAddRoll,
    addStudentsBatch,
    toggleStudentActive,
    removeStudent,
    addSubject,
    toggleSubjectActive,
    removeSubject,
    addTimeSlot,
    removeTimeSlot,
    setTimetableEntry,
    updateSession,
    displaySubject,
    displayTime,
    formattedReportText,
    presentRolls,
    absentRolls,
    unmarkedRolls,
    updateReportTemplate,
    saveSessionToHistory,
    loadHistoryIntoSession,
    deleteHistoryRecord,
    clearMarksOnly,
    resetSessionForNextClass,
    exportBackupJson,
    importBackupJson,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
