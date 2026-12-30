import appVersion from '../../app-version.json';

const DEFAULT_DOWNLOADS_REPO = 'diablsolo11/diablsolo11-downloads';
const VERSION_JSON_PATH = 'el-moshaf/version.json';
export const PUBLIC_VERSION_JSON_URL = `https://raw.githubusercontent.com/${DEFAULT_DOWNLOADS_REPO}/main/${VERSION_JSON_PATH}`;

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
    fetchFailed?: boolean;
    error?: string;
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
  applyPendingOta?: () => Promise<{ applied: boolean }>;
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
  const fallbackCode = Number(appVersion.versionCode) || 1;
  const fallback: InstalledVersionInfo = {
    versionCode: fallbackCode,
    versionName: String(appVersion.versionName || '1.0.0'),
    nativeVersionCode: fallbackCode,
    supportsPatch: false,
    supportsDelta: false,
    updateVersionUrl: PUBLIC_VERSION_JSON_URL,
    githubRepo: DEFAULT_DOWNLOADS_REPO,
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

    if (Number.isFinite(code) && code > 0 && name) {
      return {
        versionCode: code,
        versionName: name,
        nativeVersionCode: Number.isFinite(nativeCode) && nativeCode > 0 ? nativeCode : code,
        supportsPatch: Boolean(info?.supportsPatch),
        supportsDelta: Boolean(info?.supportsDelta),
        updateVersionUrl: PUBLIC_VERSION_JSON_URL,
        githubRepo: DEFAULT_DOWNLOADS_REPO,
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

export interface UpdateCheckResult {
  status: 'found' | 'up_to_date' | 'offline' | 'error' | 'web';
  update: RemoteUpdateInfo | null;
  errorMessage?: string;
}

/**
 * Checks ONLY the public raw URL:
 * https://raw.githubusercontent.com/diablsolo11/diablsolo11-downloads/main/el-moshaf/version.json?t=<timestamp>
 * No GitHub token or Authorization header is ever sent from the app.
 */
export async function checkForAppUpdateDetailed(): Promise<UpdateCheckResult> {
  if (!isNativeAppUpdaterAvailable()) {
    return { status: 'web', update: null };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      status: 'offline',
      update: null,
      errorMessage: 'لا يوجد اتصال بالإنترنت حالياً.',
    };
  }

  const installed = await getInstalledVersion();
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 10000);

  try {
    // 1. Direct fetch from public el-moshaf/version.json with cache-busting timestamp (no token/auth header)
    const rawRes = await fetch(`${PUBLIC_VERSION_JSON_URL}?t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (rawRes.ok) {
      let json: {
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
      try {
        json = (await rawRes.json()) as typeof json;
      } catch {
        return {
          status: 'error',
          update: null,
          errorMessage: 'تعذر قراءة ملف version.json (تنسيق JSON غير صالح).',
        };
      }
      const vCode = Number(json?.latest_version_code);
      const vName = typeof json?.latest_version_name === 'string' ? json.latest_version_name.trim() : '';
      const apkUrl = typeof json?.download_url === 'string' ? json.download_url.trim() : '';

      if (!Number.isFinite(vCode) || vCode <= 0) {
        return {
          status: 'error',
          update: null,
          errorMessage: `تعذر مقارنة رقم الإصدار (المثبت: ${installed.versionCode}، المتاح: ${String(json?.latest_version_code ?? '')}).`,
        };
      }

      if (!vName || !apkUrl.startsWith('https://')) {
        return {
          status: 'error',
          update: null,
          errorMessage: 'ملف version.json يفتقد اسم الإصدار أو رابط download_url الصالح.',
        };
      }

      if (vCode <= installed.versionCode) {
        return { status: 'up_to_date', update: null };
      }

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
      const notes = Array.isArray(json.changelog)
        ? json.changelog.map((n) => String(n).trim()).filter(Boolean)
        : parseReleaseNotes(json.changelog);

      return {
        status: 'found',
        update: {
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
        },
      };
    }

    // 2. Native plugin fallback reading the exact same public URL (bypasses any WebView CORS quirks)
    const plugin = getNativeUpdaterPlugin();
    if (plugin && typeof plugin.checkLatestRelease === 'function') {
      const res = await plugin.checkLatestRelease();
      if (res?.found && res.apkUrl && res.versionName) {
        const vCode = Number(res.versionCode);
        if (Number.isFinite(vCode) && vCode > installed.versionCode) {
          const notes = Array.isArray(res.changelog)
            ? res.changelog.map((n) => String(n).trim()).filter(Boolean)
            : [];
          const patchUrl =
            typeof res.patchUrl === 'string' && res.patchUrl.startsWith('https://')
              ? res.patchUrl
              : undefined;
          const deltaUrl =
            typeof res.deltaUrl === 'string' && res.deltaUrl.startsWith('https://')
              ? res.deltaUrl
              : undefined;
          const vendorAsset =
            typeof res.vendorAsset === 'string' && res.vendorAsset.trim()
              ? res.vendorAsset.trim()
              : undefined;
          const minNative = Number(res.minNativeVersionCode) || vCode;
          return {
            status: 'found',
            update: {
              versionCode: vCode,
              versionName: res.versionName,
              updateMode: await resolveUpdateMode(
                installed,
                deltaUrl,
                vendorAsset,
                patchUrl,
                minNative,
                res.updateMode,
              ),
              apkUrl: res.apkUrl,
              patchUrl,
              deltaUrl,
              vendorAsset,
              apkSizeBytes: Number(res.apkSizeBytes) > 0 ? Number(res.apkSizeBytes) : undefined,
              patchSizeBytes: Number(res.patchSizeBytes) > 0 ? Number(res.patchSizeBytes) : undefined,
              deltaSizeBytes: Number(res.deltaSizeBytes) > 0 ? Number(res.deltaSizeBytes) : undefined,
              minNativeVersionCode: minNative,
              notes,
              tagName: res.tagName ?? `el-moshaf-v${res.versionName}`,
            },
          };
        }
      }
      if (res && !res.fetchFailed) {
        return { status: 'up_to_date', update: null };
      }
      if (res?.fetchFailed && res.error) {
        return {
          status: 'error',
          update: null,
          errorMessage: res.error,
        };
      }
    }

    return {
      status: 'error',
      update: null,
      errorMessage: `تعذر جلب ملف version.json (HTTP ${rawRes.status}).`,
    };
  } catch (err) {
    const detail = err instanceof Error && err.name === 'AbortError' ? 'انتهت مهلة الاتصال' : 'تعذر الاتصال بخادم التحديثات';
    return {
      status: 'error',
      update: null,
      errorMessage: `${detail}. يرجى التحقق من الإنترنت وإعادة المحاولة.`,
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/** Convenience wrapper returning the update payload when a newer version is available. */
export async function checkForAppUpdate(): Promise<RemoteUpdateInfo | null> {
  const res = await checkForAppUpdateDetailed();
  return res.status === 'found' ? res.update : null;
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

export async function applyPendingOta(): Promise<boolean> {
  const plugin = getNativeUpdaterPlugin();
  if (!plugin || typeof plugin.applyPendingOta !== 'function') return false;
  try {
    const res = await plugin.applyPendingOta();
    return Boolean(res?.applied);
  } catch {
    return false;
  }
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
