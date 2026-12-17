import {CheckCircle2, Download, ExternalLink, RefreshCw, WifiOff, X} from 'lucide-react';
import React from 'react';
import {APP_VERSION, GITHUB_RELEASES_URL} from '../constants/appInfo';
import type {UpdateCheckResult} from '../utils/versionCheck';

interface UpdateModalProps {
  isOpen: boolean;
  loading: boolean;
  result: UpdateCheckResult | null;
  onClose: () => void;
  onRecheck: () => void;
}

export const UpdateModal: React.FC<UpdateModalProps> = ({
  isOpen,
  loading,
  result,
  onClose,
  onRecheck,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              App Updates
            </h3>
            <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
              Installed version: v{APP_VERSION}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close update dialog"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5">
          {loading ? (
            <div className="flex flex-col items-center py-8 text-center">
              <RefreshCw className="h-7 w-7 animate-spin text-indigo-600" />
              <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-300">
                Checking Cellate/OpenAttendance releases...
              </p>
            </div>
          ) : result?.status === 'update-available' ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-900 dark:bg-indigo-950/50">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-indigo-950 dark:text-indigo-100">
                    New Version Available: v{result.latestVersion}
                  </span>
                  {result.publishedAt && (
                    <span className="font-mono text-[11px] text-indigo-700 dark:text-indigo-300">
                      {new Date(result.publishedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-indigo-800 dark:text-indigo-200">
                  Installs right over your existing app—your branches, semesters, and attendance history stay safe.
                </p>
              </div>

              <div>
                <h4 className="mb-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                  What&apos;s New ({result.releaseName})
                </h4>
                <div className="max-h-48 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed whitespace-pre-wrap text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                  {result.changelog}
                </div>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <a
                  href={result.apkDownloadUrl || result.releasePageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
                >
                  <Download className="h-4 w-4" />
                  Download Update APK
                </a>
                <a
                  href={result.releasePageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Release Page
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ) : result?.status === 'up-to-date' ? (
            <div className="space-y-4 py-3 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <div>
                <p className="font-display text-base font-bold text-slate-900 dark:text-white">
                  You&apos;re up to date
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  OpenAttendance v{APP_VERSION} matches the latest release (v{result.latestVersion}).
                </p>
              </div>
              {result.changelog && (
                <div className="max-h-36 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50 p-3 text-left text-xs whitespace-pre-wrap text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                  {result.changelog}
                </div>
              )}
            </div>
          ) : result?.status === 'no-releases' ? (
            <div className="space-y-3 py-4 text-center">
              <p className="font-display text-base font-bold">No Published Releases Yet</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No tagged releases were found at Cellate/OpenAttendance yet. Once a release is published via GitHub Actions, updates will appear here.
              </p>
              <a
                href={GITHUB_RELEASES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-indigo-600 dark:border-slate-700 dark:text-indigo-400"
              >
                Open GitHub Releases
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          ) : (
            <div className="space-y-3 py-4 text-center">
              <WifiOff className="mx-auto h-9 w-9 text-amber-500" />
              <p className="font-display text-base font-bold">Could Not Check Updates</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {result?.errorMessage || 'Unable to reach GitHub Releases.'}
              </p>
            </div>
          )}
        </div>

        {!loading && (
          <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onRecheck}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Check Again
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white dark:bg-slate-700"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
