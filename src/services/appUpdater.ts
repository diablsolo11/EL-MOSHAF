import appVersion from '../../app-version.json';

const DEFAULT_GITHUB_REPO = 'diablsolo11/EL-MOSHAF';

const LAST_SEEN_VERSION_CODE_KEY = 'mushaf_last_seen_version_code_v1';
const PENDING_UPDATE_NOTES_KEY = 'mushaf_pending_update_notes_v1';

// Pre-existing user interaction keys so upgrading users see "What's New" while fresh installs do not
const EXISTING_USER_KEYS = [
  'mushaf_reminders_prompt_seen_v1',
  'mushaf_read_pages_v1',
  'mushaf_saved_bookmark_v1',
  'mushaf_morning_quran_v1',
];

export interface InstalledVersionInfo {
  versionCode: number;
  versionName: string;
  updateVersionUrl?: string;
  githubRepo?: string;
}

export interface RemoteUpdateInfo {
  versionCode: number;
  versionName: string;
  apkUrl: string;
  notes: string[];
  tagName: string;
}

export interface WhatsNewInfo {
  versionCode: number;
  versionName: string;
  notes: string[];
}

export interface UpdateDownloadProgress {
  progress: number;
  downloadedBytes: number;
  totalBytes: number;
}

interface PendingNotesRecord {
  versionCode: number;
  versionName: string;
  notes: string[];
}

interface NativeAppUpdaterPlugin {
  getAppInfo(): Promise<{
    versionCode: number;
    versionName: string;
    updateVersionUrl?: string;
    githubRepo?: string;
  }>;
  checkLatestRelease?: () => Promise<{
    found: boolean;
    currentVersionCode?: number;
    versionCode?: number;
    versionName?: string;
    apkUrl?: string;
    changelog?: string[];
    tagName?: string;
  }>;
  canInstallPackages(): Promise<{ allowed: boolean }>;
  openInstallPermissionSettings(): Promise<void>;
  downloadAndInstall(options: { url: string }): Promise<{
    started: boolean;
    permissionRequired?: boolean;
  }>;
  addListener?: (
    eventName: 'downloadProgress',
    cb: (data: UpdateDownloadProgress) => void,
  ) => Promise<{ remove: () => Promise<void> }> | { remove: () => void };
}

function getCapacitorObject(): {
  isNativePlatform?: () => boolean;
  Plugins?: Record<string, unknown>;
} | null {
  if (typeof window === 'undefined') return null;
  return (
    window as unknown as {
      Capacitor?: { isNativePlatform?: () => boolean; Plugins?: Record<string, unknown> };
    }
  ).Capacitor ?? null;
}

function getNativeUpdaterPlugin(): NativeAppUpdaterPlugin | null {
  const cap = getCapacitorObject();
  const plugin = cap?.Plugins?.AppUpdater as NativeAppUpdaterPlugin | undefined;
  return plugin ?? null;
}

export function isNativeAppUpdaterAvailable(): boolean {
  const cap = getCapacitorObject();
  const isNative = Boolean(cap?.isNativePlatform?.());
  return isNative && Boolean(getNativeUpdaterPlugin());
}

export async function getInstalledVersion(): Promise<InstalledVersionInfo> {
  const fallbackRepo =
    (import.meta.env.VITE_GITHUB_REPOSITORY as string | undefined)?.trim() || DEFAULT_GITHUB_REPO;
  const fallback: InstalledVersionInfo = {
    versionCode: Number(appVersion.versionCode) || 1,
    versionName: String(appVersion.versionName || '1.0.0'),
    updateVersionUrl: `https://raw.githubusercontent.com/${fallbackRepo}/main/version.json`,
    githubRepo: fallbackRepo,
  };
  const plugin = getNativeUpdaterPlugin();
  if (!plugin || typeof plugin.getAppInfo !== 'function') {
    return fallback;
  }
  try {
    const info = await plugin.getAppInfo();
    const code = Number(info?.versionCode);
    const name = typeof info?.versionName === 'string' ? info.versionName.trim() : '';
    if (Number.isFinite(code) && code > 0 && name) {
      return {
        versionCode: code,
        versionName: name,
        updateVersionUrl:
          typeof info?.updateVersionUrl === 'string' && info.updateVersionUrl.trim()
            ? info.updateVersionUrl.trim()
            : fallback.updateVersionUrl,
        githubRepo:
          typeof info?.githubRepo === 'string' && info.githubRepo.trim()
            ? info.githubRepo.trim()
            : fallbackRepo,
      };
    }
  } catch {
    // Fallback to bundled manifest info
  }
  return fallback;
}

function parseReleaseNotes(body: unknown): string[] {
  if (typeof body !== 'string' || !body.trim()) return [];
  const lines = body
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'))
    .map((line) => line.replace(/^[-*•]+\s*/u, '').trim())
    .filter((line) => line.length > 0);
  return lines.slice(0, 8);
}

function parseTagVersion(tagName: unknown): { versionName: string; versionCode: number } | null {
  if (typeof tagName !== 'string') return null;
  const match = tagName.trim().match(/^v?(\d+\.\d+\.\d+)\+(\d+)$/);
  if (!match) return null;
  const versionName = match[1];
  const versionCode = Number(match[2]);
  if (!Number.isFinite(versionCode) || versionCode <= 0) return null;
  return { versionName, versionCode };
}

async function checkLatestReleaseViaNative(
  installedCode: number,
): Promise<RemoteUpdateInfo | null> {
  const plugin = getNativeUpdaterPlugin();
  if (!plugin || typeof plugin.checkLatestRelease !== 'function') return null;
  try {
    const res = await plugin.checkLatestRelease();
    if (!res?.found || !res.apkUrl || !res.versionName) return null;
    const vCode = Number(res.versionCode);
    if (!Number.isFinite(vCode) || vCode <= installedCode) return null;
    const notes = Array.isArray(res.changelog)
      ? res.changelog.map((n) => String(n).trim()).filter(Boolean)
      : [];
    return {
      versionCode: vCode,
      versionName: res.versionName,
      apkUrl: res.apkUrl,
      notes,
      tagName: res.tagName ?? `v${res.versionName}+${vCode}`,
    };
  } catch {
    return null;
  }
}

/**
 * Checks raw.githubusercontent.com/<repo>/main/version.json (via native BuildConfig URL first,
 * then JS fetch fallback with GitHub Release API backup).
 * Returns null silently when offline, on web, or when already up to date.
 */
export async function checkForAppUpdate(): Promise<RemoteUpdateInfo | null> {
  if (!isNativeAppUpdaterAvailable()) {
    return null;
  }

  const installed = await getInstalledVersion();

  const nativeFound = await checkLatestReleaseViaNative(installed.versionCode);
  if (nativeFound) {
    return nativeFound;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 10000);

  try {
    // Try raw main/version.json directly in JS as backup
    const rawUrlBase =
      installed.updateVersionUrl ||
      `https://raw.githubusercontent.com/${installed.githubRepo || DEFAULT_GITHUB_REPO}/main/version.json`;
    const rawRes = await fetch(`${rawUrlBase}?t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (rawRes.ok) {
      const json = (await rawRes.json()) as {
        latest_version_code?: number;
        latest_version_name?: string;
        download_url?: string;
        changelog?: string[] | string;
      };
      const vCode = Number(json?.latest_version_code);
      const vName = typeof json?.latest_version_name === 'string' ? json.latest_version_name.trim() : '';
      const apkUrl = typeof json?.download_url === 'string' ? json.download_url.trim() : '';
      if (Number.isFinite(vCode) && vCode > installed.versionCode && vName && apkUrl.startsWith('https://')) {
        const notes = Array.isArray(json.changelog)
          ? json.changelog.map((n) => String(n).trim()).filter(Boolean)
          : parseReleaseNotes(json.changelog);
        return {
          versionCode: vCode,
          versionName: vName,
          apkUrl,
          notes,
          tagName: `v${vName}+${vCode}`,
        };
      }
    }

    // Last resort: GitHub Releases API
    const repoSlug = installed.githubRepo || DEFAULT_GITHUB_REPO;
    const res = await fetch(`https://api.github.com/repos/${repoSlug}/releases/latest`, {
      method: 'GET',
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return null;

    const release = (await res.json()) as {
      draft?: boolean;
      prerelease?: boolean;
      tag_name?: string;
      body?: string;
      assets?: Array<{ name?: string; browser_download_url?: string }>;
    };

    if (release.draft || release.prerelease) return null;

    const parsedTag = parseTagVersion(release.tag_name);
    if (!parsedTag) return null;
    if (parsedTag.versionCode <= installed.versionCode) return null;

    const apkAsset = (release.assets ?? []).find(
      (asset) =>
        typeof asset?.name === 'string' &&
        asset.name.toLowerCase().endsWith('.apk') &&
        typeof asset.browser_download_url === 'string' &&
        asset.browser_download_url.startsWith('https://'),
    );

    if (!apkAsset?.browser_download_url) return null;

    const notes = parseReleaseNotes(release.body);
    return {
      versionCode: parsedTag.versionCode,
      versionName: parsedTag.versionName,
      apkUrl: apkAsset.browser_download_url,
      notes,
      tagName: release.tag_name ?? `v${parsedTag.versionName}+${parsedTag.versionCode}`,
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function canInstallPackages(): Promise<boolean> {
  const plugin = getNativeUpdaterPlugin();
  if (!plugin) return false;
  try {
    const res = await plugin.canInstallPackages();
    return Boolean(res?.allowed);
  } catch {
    return false;
  }
}

export async function openInstallPermissionSettings(): Promise<void> {
  const plugin = getNativeUpdaterPlugin();
  if (!plugin) return;
  await plugin.openInstallPermissionSettings();
}

export function subscribeDownloadProgress(
  callback: (progress: UpdateDownloadProgress) => void,
): () => void {
  const plugin = getNativeUpdaterPlugin();
  if (!plugin || typeof plugin.addListener !== 'function') {
    return () => {};
  }
  let active = true;
  let removeFn: (() => void) | null = null;
  Promise.resolve(
    plugin.addListener('downloadProgress', (data) => {
      if (active) callback(data);
    }),
  )
    .then((handle) => {
      if (!active) {
        void handle?.remove?.();
      } else {
        removeFn = () => {
          void handle?.remove?.();
        };
      }
    })
    .catch(() => {});

  return () => {
    active = false;
    removeFn?.();
  };
}

export function savePendingUpdateNotes(update: RemoteUpdateInfo): void {
  try {
    const payload: PendingNotesRecord = {
      versionCode: update.versionCode,
      versionName: update.versionName,
      notes: update.notes,
    };
    localStorage.setItem(PENDING_UPDATE_NOTES_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota issues
  }
}

export async function downloadAndInstallUpdate(update: RemoteUpdateInfo): Promise<void> {
  const plugin = getNativeUpdaterPlugin();
  if (!plugin) {
    throw new Error('التحديث الداخلي متاح داخل تطبيق أندرويد المثبت فقط.');
  }
  savePendingUpdateNotes(update);
  const res = await plugin.downloadAndInstall({ url: update.apkUrl });
  if (res && res.started === false && res.permissionRequired) {
    await plugin.openInstallPermissionSettings();
  }
}

export async function resolveWhatsNewOnLaunch(): Promise<WhatsNewInfo | null> {
  try {
    const installed = await getInstalledVersion();
    const rawSeen = localStorage.getItem(LAST_SEEN_VERSION_CODE_KEY);
    const seenCode = rawSeen ? Number(rawSeen) : NaN;

    if (Number.isFinite(seenCode) && seenCode >= installed.versionCode) {
      return null;
    }

    // Fresh install (no prior user state at all) -> record current version quietly without showing WhatsNew
    if (!Number.isFinite(seenCode)) {
      const hasExistingUserState = EXISTING_USER_KEYS.some(
        (key) => localStorage.getItem(key) !== null,
      );
      if (!hasExistingUserState) {
        localStorage.setItem(LAST_SEEN_VERSION_CODE_KEY, String(installed.versionCode));
        return null;
      }
    }

    let notes = Array.isArray(appVersion.notes)
      ? appVersion.notes.map((n) => String(n).trim()).filter(Boolean)
      : [];

    const rawPending = localStorage.getItem(PENDING_UPDATE_NOTES_KEY);
    if (rawPending) {
      try {
        const pending = JSON.parse(rawPending) as Partial<PendingNotesRecord>;
        if (
          pending.versionCode === installed.versionCode &&
          Array.isArray(pending.notes) &&
          pending.notes.length > 0
        ) {
          notes = pending.notes.map((n) => String(n).trim()).filter(Boolean);
        }
      } catch {
        // Ignore malformed cache
      }
    }

    return {
      versionCode: installed.versionCode,
      versionName: installed.versionName,
      notes,
    };
  } catch {
    return null;
  }
}

export function markWhatsNewSeen(versionCode: number): void {
  try {
    localStorage.setItem(LAST_SEEN_VERSION_CODE_KEY, String(versionCode));
    localStorage.removeItem(PENDING_UPDATE_NOTES_KEY);
  } catch {
    // Ignore storage issues
  }
}
