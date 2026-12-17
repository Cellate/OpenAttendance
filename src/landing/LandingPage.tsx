import {
  ArrowLeft,
  ArrowUpRight,
  CalendarCheck,
  Check,
  Download,
  RefreshCw,
  ShieldCheck,
  Star,
} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import heroShowcaseImg from '../assets/images/openattendance_hero_showcase_1797476590086.jpg';
import {
  APP_PACKAGE_ID,
  APP_VERSION,
  GITHUB_LATEST_RELEASE_URL,
  GITHUB_RELEASES_URL,
  GITHUB_REPO_URL,
} from '../constants/appInfo';
import {checkForGitHubUpdate, type UpdateCheckResult} from '../utils/versionCheck';

interface LandingPageProps {
  onBackToApp?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({onBackToApp}) => {
  const [releaseInfo, setReleaseInfo] = useState<UpdateCheckResult | null>(null);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    let active = true;
    void checkForGitHubUpdate().then((res) => {
      if (active) setReleaseInfo(res);
    });
    return () => {
      active = false;
    };
  }, []);

  const primaryDownloadUrl =
    releaseInfo?.apkDownloadUrl || GITHUB_LATEST_RELEASE_URL;
  const latestTagLabel = releaseInfo?.latestVersion
    ? `v${releaseInfo.latestVersion}`
    : `v${APP_VERSION}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Three-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            OpenAttendance
          </a>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <a
              href="#capabilities"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#upgrades"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              In-Place Upgrades
            </a>
            <a
              href="#releases"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Releases
            </a>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              GitHub
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href={primaryDownloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Download APK
            </a>
          </div>
        </div>
      </header>

      {onBackToApp && (
        <div className="border-b border-indigo-200 bg-indigo-50 px-6 py-2.5 text-xs text-indigo-900">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
            <span>Previewing the GitHub Pages promotional landing site.</span>
            <button
              type="button"
              onClick={onBackToApp}
              className="inline-flex items-center gap-1.5 font-semibold text-indigo-700 hover:underline whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to App
            </button>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section id="top" className="mx-auto max-w-6xl px-6 pb-16 pt-12 lg:pb-24 lg:pt-16">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span>Android APK</span>
              <span aria-hidden="true">·</span>
              <span>100% Offline</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{latestTagLabel}</span>
            </div>

            <h1 className="mt-4 max-w-xl font-display text-[clamp(2.25rem,4vw,3.5rem)] font-extrabold leading-[1.08] tracking-tight text-slate-950 [text-wrap:balance]">
              Classroom attendance in seconds, stored safely on your phone.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
              OpenAttendance replaces messy paper registers and manual message typing. Mark rolls by keyboard, swipe cards, or tap grid, isolate every branch and semester, and share clean WhatsApp summaries without internet access.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href={primaryDownloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center gap-2.5 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                Download APK ({latestTagLabel})
              </a>

              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 whitespace-nowrap"
              >
                <Star className="h-4 w-4 text-amber-500" />
                Star on GitHub
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full overflow-hidden rounded-3xl border border-slate-200 bg-slate-100">
              {!imgError ? (
                <img
                  src={heroShowcaseImg}
                  alt="Android smartphone displaying OpenAttendance on a sunlit desk beside a notebook and brass pen"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover aspect-video lg:aspect-auto"
                />
              ) : (
                <div className="flex h-full min-h-[280px] flex-col items-center justify-center bg-gradient-to-br from-indigo-600 to-slate-900 p-8 text-center text-white">
                  <CalendarCheck className="h-12 w-12 text-indigo-200" />
                  <p className="mt-3 font-display text-lg font-bold">OpenAttendance for Android</p>
                  <p className="mt-1 text-xs text-indigo-100">Offline-First · Lossless Upgrades</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Asymmetric Bento Grid */}
      <section
        id="capabilities"
        className="border-t border-slate-200 bg-white py-16 lg:py-24"
      >
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl [text-wrap:balance]">
              Built for busy class representatives and educators
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Every detail minimizes taps between lectures while keeping multi-semester records cleanly separated.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-3xl border border-slate-200 bg-slate-50/70 p-7 lg:col-span-2">
              <div className="font-mono text-xs font-semibold text-indigo-600">
                01. Four Synchronized Marking Modes
              </div>
              <h3 className="mt-2 font-display text-xl font-bold text-slate-950">
                Type, swipe, or tap—all updating one live sheet
              </h3>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-600">
                Start in Manual Keyboard Entry for fast one-handed typing, switch to Tinder-style Serial Swipe cards during roll call, review everyone in a 3-state tap grid, and finish in the customizable Result tab with celebratory confetti when your report is saved.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-50/70 p-7">
              <div className="font-mono text-xs font-semibold text-indigo-600">
                02. Branch &amp; Semester Isolation
              </div>
              <h3 className="mt-2 font-display text-xl font-bold text-slate-950">
                Zero cross-term mix-ups
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Each branch and semester stores its own students, subjects, slots, timetable, and editable attendance history separately.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-50/70 p-7">
              <div className="font-mono text-xs font-semibold text-indigo-600">
                03. Smart Timetable Matching
              </div>
              <h3 className="mt-2 font-display text-xl font-bold text-slate-950">
                Auto-selects your current lecture
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Checks your weekly timetable first, then falls back to the nearest recently ended slot—perfect right after a class wraps up.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-50/70 p-7 lg:col-span-2">
              <div className="font-mono text-xs font-semibold text-indigo-600">
                04. Reorderable WhatsApp Output &amp; Offline Backups
              </div>
              <h3 className="mt-2 font-display text-xl font-bold text-slate-950">
                Exact formatting for your department group
              </h3>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-600">
                Toggle institute headers, branch lines, counts, or footers and reorder lines in any sequence. Export or restore your entire database as a portable JSON file anytime—100% offline with zero servers or tracking.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* In-Place Upgrades & GitHub Releases Section */}
      <section id="upgrades" className="border-t border-slate-200 py-16 lg:py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-6">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl [text-wrap:balance]">
                Upgrade in place without losing a single record
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                Every official OpenAttendance APK built via GitHub Actions uses the exact same package identifier (<span className="font-mono text-sm text-slate-900">{APP_PACKAGE_ID}</span>) and persistent signing key.
              </p>

              <ul className="mt-6 space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <span>
                    <strong>No uninstall required:</strong> Install newer APKs directly over your current version while keeping every branch, semester, roll list, and history log intact.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <RefreshCw className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
                  <span>
                    <strong>On-demand update checker:</strong> Tap <em>Check for Updates</em> inside Settings whenever you have internet to compare your version against GitHub Releases and read the full changelog before downloading.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
                  <span>
                    <strong>Portable JSON backup:</strong> Export your complete offline archive in one tap before switching phones.
                  </span>
                </li>
              </ul>
            </div>

            <div
              id="releases"
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-6 sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <div className="font-mono text-xs font-semibold text-indigo-600">
                    Latest Release
                  </div>
                  <h3 className="mt-0.5 font-display text-lg font-bold text-slate-950">
                    OpenAttendance {latestTagLabel}
                  </h3>
                </div>
                <a
                  href={GITHUB_RELEASES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-indigo-600"
                >
                  All Releases
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-700 whitespace-pre-wrap max-h-56 overflow-y-auto">
                {releaseInfo?.changelog
                  ? releaseInfo.changelog
                  : '• Offline-first Android APK packaged with Capacitor\n• Branch & semester isolation with weekly timetable auto-selection\n• Four synchronized marking views + customizable WhatsApp output\n• Celebratory confetti on saving/copying reports\n• On-demand GitHub Releases update checker & JSON backup/restore'}
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href={primaryDownloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-700 whitespace-nowrap"
                >
                  <Download className="h-4 w-4" />
                  Download {latestTagLabel} APK
                </a>
                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Star className="h-4 w-4 text-amber-500" />
                  Star Repo
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <div>
            <span className="font-display font-bold text-slate-900">OpenAttendance</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Open-source offline attendance for Android</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-900"
            >
              Source Code
            </a>
            <a
              href={GITHUB_RELEASES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-900"
            >
              Releases
            </a>
            {onBackToApp && (
              <button
                type="button"
                onClick={onBackToApp}
                className="font-semibold text-indigo-600 hover:underline"
              >
                Open Web App
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};
