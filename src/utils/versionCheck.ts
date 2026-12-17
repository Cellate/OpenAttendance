import {
  APP_VERSION,
  GITHUB_LATEST_RELEASE_API,
  GITHUB_RELEASES_URL,
} from '../constants/appInfo';

export interface UpdateCheckResult {
  status: 'update-available' | 'up-to-date' | 'no-releases' | 'error';
  currentVersion: string;
  latestVersion?: string;
  releaseName?: string;
  publishedAt?: string;
  changelog?: string;
  apkDownloadUrl?: string;
  releasePageUrl: string;
  errorMessage?: string;
}

interface GitHubAsset {
  name: string;
  browser_download_url: string;
  size: number;
}

interface GitHubReleaseResponse {
  tag_name: string;
  name?: string;
  body?: string;
  published_at?: string;
  html_url?: string;
  assets?: GitHubAsset[];
}

function normalizeVersionParts(version: string): number[] {
  const cleaned = version.trim().replace(/^v/i, '').split('-')[0];
  return cleaned.split('.').map((part) => {
    const parsed = Number.parseInt(part, 10);
    return Number.isNaN(parsed) ? 0 : parsed;
  });
}

/**
 * Returns > 0 if `candidate` is newer than `current`, 0 if equal, < 0 if older.
 */
export function compareVersions(candidate: string, current: string): number {
  const a = normalizeVersionParts(candidate);
  const b = normalizeVersionParts(current);
  const maxLen = Math.max(a.length, b.length, 3);
  for (let i = 0; i < maxLen; i++) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    if (av > bv) return 1;
    if (av < bv) return -1;
  }
  return 0;
}

export async function checkForGitHubUpdate(): Promise<UpdateCheckResult> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(GITHUB_LATEST_RELEASE_API, {
      method: 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
      },
      signal: controller.signal,
    });

    if (response.status === 404) {
      return {
        status: 'no-releases',
        currentVersion: APP_VERSION,
        releasePageUrl: GITHUB_RELEASES_URL,
      };
    }

    if (!response.ok) {
      return {
        status: 'error',
        currentVersion: APP_VERSION,
        releasePageUrl: GITHUB_RELEASES_URL,
        errorMessage: `GitHub returned status ${response.status}. Please try again later.`,
      };
    }

    const data = (await response.json()) as GitHubReleaseResponse;
    const latestTag = data.tag_name || APP_VERSION;
    const cleanLatest = latestTag.replace(/^v/i, '');
    const apkAsset = data.assets?.find((a) => a.name.toLowerCase().endsWith('.apk'));
    const releasePageUrl = data.html_url || GITHUB_RELEASES_URL;
    const comparison = compareVersions(latestTag, APP_VERSION);

    return {
      status: comparison > 0 ? 'update-available' : 'up-to-date',
      currentVersion: APP_VERSION,
      latestVersion: cleanLatest,
      releaseName: data.name || `Release v${cleanLatest}`,
      publishedAt: data.published_at,
      changelog: data.body?.trim() || 'No release notes provided for this release.',
      apkDownloadUrl: apkAsset?.browser_download_url || releasePageUrl,
      releasePageUrl,
    };
  } catch (err) {
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    const isTimeout = err instanceof DOMException && err.name === 'AbortError';
    return {
      status: 'error',
      currentVersion: APP_VERSION,
      releasePageUrl: GITHUB_RELEASES_URL,
      errorMessage: isOffline
        ? 'You are currently offline. Connect to the internet to check GitHub Releases.'
        : isTimeout
          ? 'Request timed out while contacting GitHub.'
          : 'Could not reach GitHub Releases right now.',
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
