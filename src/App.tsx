import {
  BarChart3,
  ClipboardList,
  Grid2X2,
  Keyboard,
  Layers,
  Menu,
  Monitor,
  Moon,
  Plus,
  Sun,
  WifiOff,
} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {AppBrandMark} from './components/AppBrandMark';
import {GridChipsView} from './components/GridChipsView';
import {ManualEntryView} from './components/ManualEntryView';
import {OnboardingWizard} from './components/OnboardingWizard';
import {PWAInstallButton} from './components/PWAInstallButton';
import {PinLockScreen} from './components/PinLockScreen';
import {QuickAddModal} from './components/QuickAddModal';
import {ResultAndHistoryView} from './components/ResultAndHistoryView';
import {SerialSwipeView} from './components/SerialSwipeView';
import {SettingsDrawer} from './components/SettingsDrawer';
import {StatisticsOverlay} from './components/StatisticsOverlay';
import {UpdateModal} from './components/UpdateModal';
import {AppProvider, useApp} from './context/AppContext';
import type {TabId} from './types/attendance';
import {checkForGitHubUpdate, type UpdateCheckResult} from './utils/versionCheck';

const TABS: {id: TabId; label: string; Icon: React.FC<{className?: string}>}[] = [
  {id: 'manual', label: 'Manual', Icon: Keyboard},
  {id: 'serial', label: 'Serial', Icon: Layers},
  {id: 'grid', label: 'Grid', Icon: Grid2X2},
  {id: 'result', label: 'Result', Icon: ClipboardList},
];

const AttendanceWorkspace: React.FC<{onPreviewLanding?: () => void}> = ({
  onPreviewLanding,
}) => {
  const {
    state,
    activeProfile,
    activeStudents,
    activeTab,
    setActiveTab,
    cycleTheme,
    isLocked,
    displaySubject,
    displayTime,
    presentRolls,
    absentRolls,
    unmarkedRolls,
    toast,
  } = useApp();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [updateResult, setUpdateResult] = useState<UpdateCheckResult | null>(null);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleCheckUpdates = async () => {
    setSettingsOpen(false);
    setUpdateModalOpen(true);
    setCheckingUpdates(true);
    const res = await checkForGitHubUpdate();
    setUpdateResult(res);
    setCheckingUpdates(false);
  };

  if (isLocked) {
    return <PinLockScreen />;
  }

  if (!state.preferences.onboardingCompleted) {
    return <OnboardingWizard />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Compact Sticky Top Header (within 15% mobile cap) */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 pt-safe">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <AppBrandMark className="h-8 w-8 shrink-0" />
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-bold leading-tight text-slate-900 dark:text-white">
                {activeProfile.label}
              </div>
              <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {displaySubject} · {displayTime}
              </div>
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-950 lg:flex">
            {TABS.map(({id, label, Icon}) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition whitespace-nowrap ${
                  activeTab === id
                    ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-800 dark:text-indigo-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1">
            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>
            <button
              type="button"
              onClick={() => setStatsOpen(true)}
              aria-label="Open attendance statistics"
              title="Attendance Statistics"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <BarChart3 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={cycleTheme}
              aria-label={`Theme: ${state.preferences.theme} (tap to switch)`}
              title={`Theme: ${state.preferences.theme}`}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {state.preferences.theme === 'system' ? (
                <Monitor className="h-4 w-4" />
              ) : state.preferences.theme === 'dark' ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open workspace settings"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Responsive Workspace */}
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-5 lg:pb-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Active Mode Canvas */}
          <div className="lg:col-span-8">
            {activeTab === 'manual' && <ManualEntryView />}
            {activeTab === 'serial' && (
              <SerialSwipeView onOpenQuickAdd={() => setQuickAddOpen(true)} />
            )}
            {activeTab === 'grid' && (
              <GridChipsView onOpenQuickAdd={() => setQuickAddOpen(true)} />
            )}
            {activeTab === 'result' && <ResultAndHistoryView />}
          </div>

          {/* Desktop Session Snapshot Sidebar */}
          <aside className="hidden space-y-4 lg:col-span-4 lg:block">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Live Session Summary
                </h2>
                <button
                  type="button"
                  onClick={() => setQuickAddOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Roll
                </button>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/70 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/40">
                  <div className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                    {presentRolls.length}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-emerald-800/80 dark:text-emerald-400">
                    Present
                  </div>
                </div>
                <div className="rounded-2xl border border-rose-200/70 bg-rose-50/70 p-3 dark:border-rose-900/60 dark:bg-rose-950/40">
                  <div className="font-mono text-2xl font-bold text-rose-700 dark:text-rose-300">
                    {absentRolls.length}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-rose-800/80 dark:text-rose-400">
                    Absent
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                  <div className="font-mono text-2xl font-bold text-slate-700 dark:text-slate-200">
                    {unmarkedRolls.length}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-slate-500">
                    Unmarked
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-400">Active Class</span>
                  <span className="font-semibold">{displaySubject}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Time Slot</span>
                  <span className="font-mono">{displayTime}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Active Students</span>
                  <span className="font-mono">{activeStudents.length}</span>
                </div>
              </div>

              {activeTab !== 'result' && (
                <button
                  type="button"
                  onClick={() => setActiveTab('result')}
                  className="mt-4 min-h-[44px] w-full rounded-xl bg-indigo-600 text-xs font-semibold text-white transition hover:bg-indigo-700"
                >
                  Review & Copy Report
                </button>
              )}
            </div>

            {!isOnline && (
              <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                <WifiOff className="h-4 w-4 shrink-0" />
                Offline mode active — all attendance data saves locally.
              </div>
            )}
          </aside>
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-4 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 lg:hidden pb-safe">
        {TABS.map(({id, label, Icon}) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex min-h-[44px] flex-col items-center justify-center transition ${
                isActive
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="mt-1 text-[10px] font-bold tracking-tight">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Offline Pill */}
      {!isOnline && (
        <div className="fixed bottom-20 left-4 z-30 flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white shadow-md lg:hidden">
          <WifiOff className="h-3.5 w-3.5" />
          Offline Mode
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xl dark:bg-slate-100 dark:text-slate-900 lg:bottom-6 whitespace-nowrap">
          {toast.message}
        </div>
      )}

      {/* Modals & Drawers */}
      <SettingsDrawer
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onCheckUpdates={() => void handleCheckUpdates()}
        onOpenStats={() => {
          setSettingsOpen(false);
          setStatsOpen(true);
        }}
        onPreviewLanding={onPreviewLanding}
      />

      <StatisticsOverlay
        isOpen={statsOpen}
        onClose={() => setStatsOpen(false)}
      />

      <QuickAddModal isOpen={quickAddOpen} onClose={() => setQuickAddOpen(false)} />

      <UpdateModal
        isOpen={updateModalOpen}
        loading={checkingUpdates}
        result={updateResult}
        onClose={() => setUpdateModalOpen(false)}
        onRecheck={() => void handleCheckUpdates()}
      />
    </div>
  );
};

export default function App({
  onPreviewLanding,
}: {
  onPreviewLanding?: () => void;
}) {
  return (
    <AppProvider>
      <AttendanceWorkspace onPreviewLanding={onPreviewLanding} />
    </AppProvider>
  );
}
