import appVersion from '../../app-version.json';

const DEFAULT_DOWNLOADS_REPO = 'diablsolo11/diablsolo11-downloads';
const VERSION_JSON_FILENAME = 'EL-MOSHAF-version.json';
const PUBLIC_VERSION_JSON_URL = `https://raw.githubusercontent.com/${DEFAULT_DOWNLOADS_REPO}/main/${VERSION_JSON_FILENAME}`;

const LAST_SEEN_VERSION_CODE_KEY = 'mushaf_last_seen_version_code_v1';
const PENDING_UPDATE_NOTES_KEY = 'mushaf_pending_update_notes_v1';

// Pre-existing user interaction keys so upgrading users see "What's New" while fresh installs do not
const EXISTING_USER_KEYS = [
  'mushaf_reminders_prompt_seen_v1',
  'mushaf_read_pages_v1',
  'mushaf_saved_bookmark_v1',
  'mushaf_morning_quran_v1',
  'mushaf_morning_quran_v2',
];

export type UpdateDownloadMode = 'delta' | 'patch' | 'apk';

export interface InstalledVersionInfo {
  versionCode: number;
  versionName: string;
  nativeVersionCode: number;
  supportsPatch: boolean;
  supportsDelta?: boolean;
  updateVersionUrl?: string;
  githubRepo?: string;
}

export interface RemoteUpdateInfo {
  versionCode: number;
  versionName: string;
  updateMode: UpdateDownloadMode;
  apkUrl: string;
  patchUrl?: string;
  deltaUrl?: string;
  vendorAsset?: string;
  apkSizeBytes?: number;
  patchSizeBytes?: number;
  deltaSizeBytes?: number;
  minNativeVersionCode?: number;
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

export interface NativeDownloadStateEvent {
  status: 'idle' | 'downloading' | 'installing' | 'patch_ready' | 'error';
  mode: UpdateDownloadMode;
  versionCode: number;
  versionName: string;
  progress?: number;
  downloadedBytes?: number;
  totalBytes?: number;
  error?: string;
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
    nativeVersionCode?: number;
    supportsPatch?: boolean;
    supportsDelta?: boolean;
    updateVersionUrl?: string;
    githubRepo?: string;
  }>;
  hasLocalAsset?: (opts: { path: string }) => Promise<{ exists: boolean }>;
  getDownloadStatus?: () => Promise<NativeDownloadStateEvent>;
  checkLatestRelease?: () => Promise<{
    found: boolean;
    currentVersionCode?: number;
    nativeVersionCode?: number;
    minNativeVersionCode?: number;
    updateMode?: string;
    versionCode?: number;
    versionName?: string;
    apkUrl?: string;
    patchUrl?: string;
    deltaUrl?: string;
    vendorAsset?: string;
    apkSizeBytes?: number;
    patchSizeBytes?: number;
    deltaSizeBytes?: number;
    changelog?: string[];
    tagName?: string;
  }>;
  canInstallPackages(): Promise<{ allowed: boolean }>;
  isWifiConnected?: () => Promise<{ connected: boolean }>;
  openInstallPermissionSettings(): Promise<void>;
  downloadAndInstall(options: {
    url: string;
    mode?: UpdateDownloadMode;
    versionCode?: number;
    versionName?: string;
  }): Promise<{
    started: boolean;
    background?: boolean;
    permissionRequired?: boolean;
  }>;
  addListener?: (
    eventName: 'downloadProgress' | 'downloadState',
    cb: (data: unknown) => void,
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
    (import.meta.env.VITE_DOWNLOADS_REPOSITORY as string | undefined)?.trim() ||
    DEFAULT_DOWNLOADS_REPO;
  const fallbackCode = Number(appVersion.versionCode) || 1;
  const fallback: InstalledVersionInfo = {
    versionCode: fallbackCode,
    versionName: String(appVersion.versionName || '1.0.0'),
    nativeVersionCode: fallbackCode,
    supportsPatch: false,
    supportsDelta: false,
    updateVersionUrl: `https://raw.githubusercontent.com/${fallbackRepo}/main/${VERSION_JSON_FILENAME}`,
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
    const nativeCode = Number(info?.nativeVersionCode);
    const nativeUpdateUrl =
      typeof info?.updateVersionUrl === 'string' ? info.updateVersionUrl.trim() : '';
    const nativeRepo =
      typeof info?.githubRepo === 'string' ? info.githubRepo.trim() : '';
    const usePublicDownloadUrl =
      nativeUpdateUrl && nativeUpdateUrl.includes('/diablsolo11-downloads/')
        ? nativeUpdateUrl
        : PUBLIC_VERSION_JSON_URL;
    const resolvedRepo =
      nativeRepo && nativeRepo.includes('diablsolo11-downloads')
        ? nativeRepo
        : fallbackRepo;

    if (Number.isFinite(code) && code > 0 && name) {
      return {
        versionCode: code,
        versionName: name,
        nativeVersionCode: Number.isFinite(nativeCode) && nativeCode > 0 ? nativeCode : code,
        supportsPatch: Boolean(info?.supportsPatch),
        supportsDelta: Boolean(info?.supportsDelta),
        updateVersionUrl: usePublicDownloadUrl,
        githubRepo: resolvedRepo,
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

function parseTagVersion(tagName: unknown): { versionName: string; versionCode?: number } | null {
  if (typeof tagName !== 'string') return null;
  const match = tagName.trim().match(/^(?:el-moshaf-)?v?(\d+\.\d+\.\d+)(?:\+(\d+))?$/);
  if (!match) return null;
  const versionName = match[1];
  const versionCode = match[2] ? Number(match[2]) : undefined;
  return {
    versionName,
    versionCode: Number.isFinite(versionCode) && (versionCode ?? 0) > 0 ? versionCode : undefined,
  };
}

async function resolveUpdateMode(
  installed: InstalledVersionInfo,
  deltaUrl: string | undefined,
  vendorAsset: string | undefined,
  patchUrl: string | undefined,
  minNativeVersionCode: number,
  explicitMode?: string,
): Promise<UpdateDownloadMode> {
  if (installed.nativeVersionCode >= minNativeVersionCode && explicitMode !== 'apk') {
    if (
      installed.supportsDelta &&
      deltaUrl &&
      deltaUrl.startsWith('https://') &&
      vendorAsset &&
      (explicitMode === 'delta' || (await hasLocalVendorAsset(vendorAsset)))
    ) {
      return 'delta';
    }
    if (installed.supportsPatch && patchUrl && patchUrl.startsWith('https://')) {
      return 'patch';
    }
  }
  return 'apk';
}

async function hasLocalVendorAsset(relPath: string): Promise<boolean> {
  const plugin = getNativeUpdaterPlugin();
  if (!plugin || typeof plugin.hasLocalAsset !== 'function') return false;
  try {
    const res = await plugin.hasLocalAsset({ path: relPath });
    return Boolean(res?.exists);
  } catch {
    return false;
  }
}

async function checkLatestReleaseViaNative(
  installed: InstalledVersionInfo,
): Promise<RemoteUpdateInfo | null> {
  const plugin = getNativeUpdaterPlugin();
  if (!plugin || typeof plugin.checkLatestRelease !== 'function') return null;
  try {
    const res = await plugin.checkLatestRelease();
    if (!res?.found || !res.apkUrl || !res.versionName) return null;
    const vCode = Number(res.versionCode);
    if (!Number.isFinite(vCode) || vCode <= installed.versionCode) return null;
    const notes = Array.isArray(res.changelog)
      ? res.changelog.map((n) => String(n).trim()).filter(Boolean)
      : [];
    const patchUrl = typeof res.patchUrl === 'string' && res.patchUrl.startsWith('https://') ? res.patchUrl : undefined;
    const deltaUrl = typeof res.deltaUrl === 'string' && res.deltaUrl.startsWith('https://') ? res.deltaUrl : undefined;
    const vendorAsset = typeof res.vendorAsset === 'string' && res.vendorAsset.trim() ? res.vendorAsset.trim() : undefined;
    const minNative = Number(res.minNativeVersionCode) || vCode;
    return {
      versionCode: vCode,
      versionName: res.versionName,
      updateMode: await resolveUpdateMode(installed, deltaUrl, vendorAsset, patchUrl, minNative, res.updateMode),
      apkUrl: res.apkUrl,
      patchUrl,
      deltaUrl,
      vendorAsset,
      apkSizeBytes: Number(res.apkSizeBytes) > 0 ? Number(res.apkSizeBytes) : undefined,
      patchSizeBytes: Number(res.patchSizeBytes) > 0 ? Number(res.patchSizeBytes) : undefined,
      deltaSizeBytes: Number(res.deltaSizeBytes) > 0 ? Number(res.deltaSizeBytes) : undefined,
      minNativeVersionCode: minNative,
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

  const nativeFound = await checkLatestReleaseViaNative(installed);
  if (nativeFound) {
    return nativeFound;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 10000);

  try {
    // Try raw main/EL-MOSHAF-version.json directly in JS as backup
    const rawUrlBase =
      installed.updateVersionUrl ||
      `https://raw.githubusercontent.com/${installed.githubRepo || DEFAULT_DOWNLOADS_REPO}/main/${VERSION_JSON_FILENAME}`;
    const rawRes = await fetch(`${rawUrlBase}?t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (rawRes.ok) {
      const json = (await rawRes.json()) as {
        latest_version_code?: number;
        latest_version_name?: string;
        min_native_version_code?: number;
        vendor_asset?: string;
        download_url?: string;
        patch_url?: string;
        delta_url?: string;
        apk_size_bytes?: number;
        patch_size_bytes?: number;
        delta_size_bytes?: number;
        changelog?: string[] | string;
      };
      const vCode = Number(json?.latest_version_code);
      const vName = typeof json?.latest_version_name === 'string' ? json.latest_version_name.trim() : '';
      const apkUrl = typeof json?.download_url === 'string' ? json.download_url.trim() : '';
      const patchUrl =
        typeof json?.patch_url === 'string' && json.patch_url.trim().startsWith('https://')
          ? json.patch_url.trim()
          : undefined;
      const deltaUrl =
        typeof json?.delta_url === 'string' && json.delta_url.trim().startsWith('https://')
          ? json.delta_url.trim()
          : undefined;
      const vendorAsset =
        typeof json?.vendor_asset === 'string' && json.vendor_asset.trim()
          ? json.vendor_asset.trim()
          : undefined;
      const minNative = Number(json?.min_native_version_code) || vCode;

      if (Number.isFinite(vCode) && vCode > installed.versionCode && vName && apkUrl.startsWith('https://')) {
        const notes = Array.isArray(json.changelog)
          ? json.changelog.map((n) => String(n).trim()).filter(Boolean)
          : parseReleaseNotes(json.changelog);
        return {
          versionCode: vCode,
          versionName: vName,
          updateMode: await resolveUpdateMode(installed, deltaUrl, vendorAsset, patchUrl, minNative),
          apkUrl,
          patchUrl,
          deltaUrl,
          vendorAsset,
          apkSizeBytes: Number(json.apk_size_bytes) > 0 ? Number(json.apk_size_bytes) : undefined,
          patchSizeBytes: Number(json.patch_size_bytes) > 0 ? Number(json.patch_size_bytes) : undefined,
          deltaSizeBytes: Number(json.delta_size_bytes) > 0 ? Number(json.delta_size_bytes) : undefined,
          minNativeVersionCode: minNative,
          notes,
          tagName: `el-moshaf-v${vName}`,
        };
      }
    }

    // Last resort: GitHub Releases API filtered for el-moshaf-v* in public downloads repo
    const repoSlug = installed.githubRepo || DEFAULT_DOWNLOADS_REPO;
    const res = await fetch(`https://api.github.com/repos/${repoSlug}/releases?per_page=10`, {
      method: 'GET',
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return null;

    const releases = (await res.json()) as Array<{
      draft?: boolean;
      prerelease?: boolean;
      tag_name?: string;
      body?: string;
      assets?: Array<{ name?: string; size?: number; browser_download_url?: string }>;
    }>;

    const release = (Array.isArray(releases) ? releases : []).find(
      (r) =>
        !r.draft &&
        !r.prerelease &&
        typeof r.tag_name === 'string' &&
        r.tag_name.startsWith('el-moshaf-v'),
    );
    if (!release) return null;

    const parsedTag = parseTagVersion(release.tag_name);
    if (!parsedTag) return null;

    // Prefer attached EL-MOSHAF-version.json if present for accurate versionCode & notes
    const jsonAsset = (release.assets ?? []).find(
      (a) => a?.name === VERSION_JSON_FILENAME && typeof a.browser_download_url === 'string',
    );
    const resolvedVersionCode = parsedTag.versionCode ?? installed.versionCode + 1;

    if (jsonAsset?.browser_download_url && parsedTag.versionName === installed.versionName && !parsedTag.versionCode) {
      return null;
    }
    if (parsedTag.versionCode && parsedTag.versionCode <= installed.versionCode) return null;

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
      versionCode: resolvedVersionCode,
      versionName: parsedTag.versionName,
      updateMode: 'apk',
      apkUrl: apkAsset.browser_download_url,
      apkSizeBytes: Number(apkAsset.size) > 0 ? Number(apkAsset.size) : undefined,
      notes,
      tagName: release.tag_name ?? `el-moshaf-v${parsedTag.versionName}`,
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function getNativeDownloadStatus(): Promise<NativeDownloadStateEvent | null> {
  const plugin = getNativeUpdaterPlugin();
  if (!plugin || typeof plugin.getDownloadStatus !== 'function') return null;
  try {
    return await plugin.getDownloadStatus();
  } catch {
    return null;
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
      if (active) callback(data as UpdateDownloadProgress);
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

export function subscribeDownloadState(
  callback: (event: NativeDownloadStateEvent) => void,
): () => void {
  const plugin = getNativeUpdaterPlugin();
  if (!plugin || typeof plugin.addListener !== 'function') {
    return () => {};
  }
  let active = true;
  let removeFn: (() => void) | null = null;
  Promise.resolve(
    plugin.addListener('downloadState', (data) => {
      if (active) callback(data as NativeDownloadStateEvent);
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

export async function downloadAndInstallUpdate(
  update: RemoteUpdateInfo,
): Promise<{ started: boolean; background?: boolean; permissionRequired?: boolean }> {
  const plugin = getNativeUpdaterPlugin();
  if (!plugin) {
    throw new Error('التحديث الداخلي متاح داخل تطبيق أندرويد المثبت فقط.');
  }
  savePendingUpdateNotes(update);
  const useDelta = update.updateMode === 'delta' && Boolean(update.deltaUrl);
  const usePatch = !useDelta && update.updateMode === 'patch' && Boolean(update.patchUrl);
  const mode: UpdateDownloadMode = useDelta ? 'delta' : usePatch ? 'patch' : 'apk';
  const targetUrl = useDelta ? update.deltaUrl! : usePatch ? update.patchUrl! : update.apkUrl;

  const res = await plugin.downloadAndInstall({
    url: targetUrl,
    mode,
    versionCode: update.versionCode,
    versionName: update.versionName,
  });
  if (res && res.started === false && res.permissionRequired) {
    await plugin.openInstallPermissionSettings();
  }
  return res ?? { started: true };
}

export function isNightAutoUpdateWindow(date: Date = new Date()): boolean {
  const hour = date.getHours();
  return hour >= 0 && hour < 5;
}

export async function isDeviceOnWifi(): Promise<boolean> {
  const plugin = getNativeUpdaterPlugin();
  if (!plugin || typeof plugin.isWifiConnected !== 'function') return false;
  try {
    const res = await plugin.isWifiConnected();
    return Boolean(res?.connected);
  } catch {
    return false;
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
