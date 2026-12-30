/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  KHATM_DUA_PAGE,
  MAX_READER_PAGE,
  TOTAL_MUSHAF_PAGES,
  getHizbForPage,
  getSurahMeta,
  toArabicDigits,
} from './data/quranMeta';
import { fetchMushafPage } from './services/quranApi';
import {
  checkWebReminders,
  isNativeNotificationsAvailable,
  requestNotificationPermission,
  syncScheduledReminders,
} from './services/notifications';
import {
  calculateAfterFajrReminder,
  requestGpsPrayerLocation,
  silentlyRefreshGpsIfGranted,
} from './services/fajrTime';
import {
  getLocalDateKey,
  isNativeMorningPluginAvailable,
  morningQuranController,
  shouldTriggerWebMorningStream,
  syncNativeMorningSchedule,
  type MorningPlaybackState,
} from './services/morningQuran';
import {
  loadLastRead,
  loadMorningQuran,
  loadReadPages,
  loadReminders,
  loadRemindersPromptSeen,
  loadSavedBookmark,
  loadSettings,
  saveLastRead,
  saveMorningQuran,
  saveReadPages,
  saveReminders,
  saveRemindersPromptSeen,
  saveSavedBookmark,
  saveSettings,
} from './services/storage';
import type {
  LastReadState,
  MorningQuranConfig,
  MorningReciterId,
  QuranAyah,
  ReaderSettings,
  RemindersConfig,
  SavedBookmark,
} from './types/quran';
import { IndexDrawer, type IndexTab } from './components/IndexDrawer';
import { MushafSlidePager } from './components/MushafSlidePager';
import { BottomHud } from './components/BottomHud';
import { MorningAudioBar } from './components/MorningAudioBar';
import { SettingsModal } from './components/SettingsModal';
import { SplashScreen } from './components/SplashScreen';
import { RemindersPrompt } from './components/RemindersPrompt';
import { TafsirModal } from './components/TafsirModal';
import { AppUpdateModal, type UpdateFlowPhase } from './components/AppUpdateModal';
import { WhatsNewModal } from './components/WhatsNewModal';
import {
  applyPendingOta,
  canInstallPackages,
  checkForAppUpdateDetailed,
  downloadAndInstallUpdate,
  getNativeDownloadStatus,
  isDeviceOnWifi,
  isNightAutoUpdateWindow,
  markWhatsNewSeen,
  openInstallPermissionSettings,
  resolveWhatsNewOnLaunch,
  subscribeDownloadProgress,
  subscribeDownloadState,
  type RemoteUpdateInfo,
  type UpdateDownloadProgress,
  type WhatsNewInfo,
} from './services/appUpdater';

/** Keep at most ±6 pages around the current page in RAM so mobile devices stay fast & cool */
function trimPageCache(
  prev: Record<number, QuranAyah[]>,
  centerPage: number,
): Record<number, QuranAyah[]> {
  const keys = Object.keys(prev);
  if (keys.length <= 14) return prev;
  const next: Record<number, QuranAyah[]> = {};
  for (const k of keys) {
    const p = Number(k);
    if (Math.abs(p - centerPage) <= 6) {
      next[p] = prev[p];
    }
  }
  return next;
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [settings, setSettings] = useState<ReaderSettings>(() => loadSettings());
  const [reminders, setReminders] = useState<RemindersConfig>(() => loadReminders());
  const [morningQuran, setMorningQuran] = useState<MorningQuranConfig>(() => loadMorningQuran());
  const [morningPlayback, setMorningPlayback] = useState<MorningPlaybackState>(() =>
    morningQuranController.getState(),
  );
  const [savedBookmark, setSavedBookmark] = useState<SavedBookmark | null>(() =>
    loadSavedBookmark(),
  );
  const [readPages, setReadPages] = useState<number[]>(() => loadReadPages());

  const [currentPage, setCurrentPage] = useState<number>(() => loadLastRead()?.page ?? 1);
  const [currentSubPage, setCurrentSubPage] = useState<number>(() => loadLastRead()?.subPage ?? 0);
  const [currentSurahNumber, setCurrentSurahNumber] = useState<number>(
    () => loadLastRead()?.surahNumber ?? 1,
  );

  // Bounded in-memory cache of Mushaf pages for smooth, low-RAM swiping
  const [pagesData, setPagesData] = useState<Record<number, QuranAyah[]>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState<number>(0);

  // Hidden-until-tap HUD state (strictly hidden on launch)
  const [hudVisible, setHudVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Drawers / Modals
  const [indexOpen, setIndexOpen] = useState(false);
  const [indexTab, setIndexTab] = useState<IndexTab>('surahs');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tafsirOpen, setTafsirOpen] = useState(false);
  const [showRemindersPrompt, setShowRemindersPrompt] = useState(
    () => !loadRemindersPromptSeen(),
  );

  // Mandatory In-App Update & Post-Update What's New state
  const [remoteUpdate, setRemoteUpdate] = useState<RemoteUpdateInfo | null>(null);
  const [updatePhase, setUpdatePhase] = useState<UpdateFlowPhase>('available');
  const [updateProgress, setUpdateProgress] = useState<UpdateDownloadProgress>({
    progress: 0,
    downloadedBytes: 0,
    totalBytes: 0,
  });
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [whatsNew, setWhatsNew] = useState<WhatsNewInfo | null>(null);
  const updateBusyRef = useRef(false);
  const lastUpdateCheckAtRef = useRef(0);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Sync theme on <html> element (automatically follows phone light/dark mode when set to 'system')
  useEffect(() => {
    const applyTheme = () => {
      const root = document.documentElement;
      const prefersDark =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const resolved =
        settings.theme === 'system'
          ? prefersDark
            ? 'night'
            : 'parchment'
          : settings.theme;
      root.setAttribute('data-theme', resolved);
      if (resolved === 'night') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    applyTheme();
    saveSettings(settings);

    if (settings.theme !== 'system' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', applyTheme);
      return () => mq.removeEventListener('change', applyTheme);
    }
    // Fallback for older Android WebViews
    mq.addListener(applyTheme);
    return () => mq.removeListener(applyTheme);
  }, [settings]);

  useEffect(() => {
    saveSavedBookmark(savedBookmark);
  }, [savedBookmark]);

  useEffect(() => {
    saveReadPages(readPages);
  }, [readPages]);

  // Always keep latest reading position in a ref for instant synchronous save on exit/background
  const currentPosRef = useRef<LastReadState>({
    page: currentPage,
    subPage: currentSubPage,
    surahNumber: currentSurahNumber,
    surahName: getSurahMeta(currentSurahNumber)?.name ?? '',
    updatedAt: Date.now(),
  });

  // Remembers explicitly selected Surah (e.g. Al-Kahf on page 293 where Al-Isra ends at the top)
  const preferredSurahRef = useRef<number | null>(loadLastRead()?.surahNumber ?? null);

  useEffect(() => {
    if (currentPage === KHATM_DUA_PAGE) {
      const nextPos: LastReadState = {
        page: KHATM_DUA_PAGE,
        subPage: currentSubPage,
        surahNumber: 114,
        surahName: 'دعاء ختم القرآن',
        updatedAt: Date.now(),
      };
      currentPosRef.current = nextPos;
      saveLastRead(nextPos);
      return;
    }
    const pageAyahs = pagesData[currentPage];
    const preferred = preferredSurahRef.current;
    const matchedPreferred =
      preferred !== null && pageAyahs?.some((a) => a.surah?.number === preferred);
    const chosenAyah = matchedPreferred
      ? pageAyahs?.find((a) => a.surah?.number === preferred)
      : pageAyahs?.[0];
    const sNum = chosenAyah?.surah?.number ?? (matchedPreferred ? preferred! : currentSurahNumber);
    const sName =
      chosenAyah?.surah?.name?.replace(/^سُورَةُ\s*/u, '').trim() ??
      getSurahMeta(sNum)?.name ??
      '';
    const nextPos: LastReadState = {
      page: currentPage,
      subPage: currentSubPage,
      surahNumber: sNum,
      surahName: sName,
      ayahNumber: chosenAyah?.number,
      numberInSurah: chosenAyah?.numberInSurah,
      updatedAt: Date.now(),
    };
    currentPosRef.current = nextPos;
    saveLastRead(nextPos);
  }, [currentPage, currentSubPage, currentSurahNumber, pagesData]);

  // Auto-save reading position immediately on app exit/background
  useEffect(() => {
    const persistNow = () => {
      saveLastRead({ ...currentPosRef.current, updatedAt: Date.now() });
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        persistNow();
      }
    };

    const handlePageExit = () => {
      persistNow();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageExit);
    window.addEventListener('beforeunload', handlePageExit);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageExit);
      window.removeEventListener('beforeunload', handlePageExit);
    };
  }, []);

  // Persist & schedule native exact reminders whenever config changes
  // Zero background polling on native Android (AlarmManager handles it at 0% CPU)
  // On Web browsers, poll strictly while visible in foreground and pause immediately when hidden
  useEffect(() => {
    saveReminders(reminders);
    syncScheduledReminders(reminders);

    const anyEnabled =
      reminders.kahfFriday.enabled ||
      reminders.dailyWird.enabled ||
      reminders.afterFajr.enabled;
    if (!anyEnabled || isNativeNotificationsAvailable()) return;

    let intervalId: number | null = null;

    const startPolling = () => {
      if (intervalId !== null || document.hidden) return;
      checkWebReminders(reminders);
      intervalId = window.setInterval(() => {
        if (!document.hidden) checkWebReminders(reminders);
      }, 60_000);
    };

    const stopPolling = () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    };

    const onVisibility = () => {
      if (document.hidden) stopPolling();
      else startPolling();
    };

    startPolling();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stopPolling();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [reminders]);

  // Persist & schedule Morning Online Quran audio (native AlarmManager on APK, foreground timer on Web)
  useEffect(() => {
    const unsubState = morningQuranController.subscribe(setMorningPlayback);
    const unsubProgress = morningQuranController.onProgressSave((resumeSurah, resumePositionMs) => {
      setMorningQuran((prev) => {
        if (prev.resumeSurah === resumeSurah && prev.resumePositionMs === resumePositionMs) {
          return prev;
        }
        const next = { ...prev, resumeSurah, resumePositionMs };
        saveMorningQuran(next);
        return next;
      });
    });
    return () => {
      unsubState();
      unsubProgress();
    };
  }, []);

  useEffect(() => {
    saveMorningQuran(morningQuran);
    syncNativeMorningSchedule(morningQuran, false);

    if (!morningQuran.enabled || isNativeMorningPluginAvailable()) return;

    let timerId: number | null = null;
    const maybeTrigger = () => {
      if (document.hidden) return;
      if (!shouldTriggerWebMorningStream(morningQuran)) return;
      const todayKey = getLocalDateKey();
      setMorningQuran((prev) => ({ ...prev, lastPlayedDate: todayKey }));
      void morningQuranController.play(
        morningQuran.reciterId,
        morningQuran.resumeSurah,
        morningQuran.resumePositionMs,
        morningQuran.durationMinutes,
      );
    };

    const startTimer = () => {
      if (timerId !== null || document.hidden) return;
      maybeTrigger();
      timerId = window.setInterval(maybeTrigger, 30_000);
    };

    const stopTimer = () => {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    };

    const onVisibility = () => {
      if (document.hidden) stopTimer();
      else startTimer();
    };

    startTimer();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stopTimer();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [morningQuran]);

  // Keep native MorningQuranService playback state synced with React UI (e.g. if user stops from notification)
  useEffect(() => {
    if (!isNativeMorningPluginAvailable()) return;
    void morningQuranController.syncFromNative();

    const onVisibility = () => {
      if (!document.hidden) {
        void morningQuranController.syncFromNative();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    let pollId: number | null = null;
    if (morningPlayback.isPlaying || morningPlayback.isBuffering) {
      const intervalMs = morningPlayback.isBuffering ? 400 : 4000;
      pollId = window.setInterval(() => {
        if (!document.hidden) {
          void morningQuranController.syncFromNative();
        }
      }, intervalMs);
    }

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      if (pollId !== null) window.clearInterval(pollId);
    };
  }, [morningPlayback.isPlaying, morningPlayback.isBuffering]);

  // Silently refresh exact GPS coordinates on launch only if user already granted permission
  useEffect(() => {
    let alive = true;
    silentlyRefreshGpsIfGranted().then((loc) => {
      if (!alive || !loc) return;
      const info = calculateAfterFajrReminder(new Date(), 15, loc);
      setReminders((prev) => {
        if (prev.afterFajr.autoFajr === false) return prev;
        return {
          ...prev,
          afterFajr: {
            ...prev.afterFajr,
            hour: info.hour,
            minute: info.minute,
            autoFajr: true,
          },
        };
      });
    });
    return () => {
      alive = false;
    };
  }, []);

  const updateProgressUnsubRef = useRef<(() => void) | null>(null);
  const updateStateUnsubRef = useRef<(() => void) | null>(null);

  const attachLiveUpdateListeners = useCallback(() => {
    if (!updateProgressUnsubRef.current) {
      updateProgressUnsubRef.current = subscribeDownloadProgress((p) => {
        setUpdateProgress(p);
      });
    }
    if (!updateStateUnsubRef.current) {
      updateStateUnsubRef.current = subscribeDownloadState((ev) => {
        if (ev.status === 'downloading') {
          setUpdatePhase('downloading');
          updateBusyRef.current = true;
        } else if (ev.status === 'installing') {
          setUpdatePhase('installing');
          updateBusyRef.current = false;
        } else if (ev.status === 'patch_ready') {
          setUpdateProgress((prev) => ({
            ...prev,
            progress: 100,
          }));
          updateBusyRef.current = false;
          showToast('تم تحميل التحديث الفوري · جاري التفعيل...');
          window.setTimeout(() => {
            void applyPendingOta().then((applied) => {
              if (!applied) window.location.reload();
            });
          }, 1200);
        } else if (ev.status === 'error') {
          const msg =
            ev.error || 'تعذر تحميل أو تثبيت التحديث. يرجى التحقق من الإنترنت وإعادة المحاولة.';
          setUpdateError(msg);
          setUpdatePhase('error');
          updateBusyRef.current = false;
          showToast(msg);
        }
      });
    }
  }, [showToast]);

  useEffect(() => {
    return () => {
      updateProgressUnsubRef.current?.();
      updateProgressUnsubRef.current = null;
      updateStateUnsubRef.current?.();
      updateStateUnsubRef.current = null;
    };
  }, []);

  const startUpdateDownload = useCallback(
    async (target: RemoteUpdateInfo) => {
      if (target.updateMode !== 'patch' && target.updateMode !== 'delta') {
        const allowed = await canInstallPackages();
        if (!allowed) {
          setUpdatePhase('permission_needed');
          await openInstallPermissionSettings();
          return;
        }
      }

      if (updateBusyRef.current) return;
      updateBusyRef.current = true;
      setUpdateError(null);
      setUpdatePhase('downloading');
      setUpdateProgress({ progress: 0, downloadedBytes: 0, totalBytes: 0 });
      attachLiveUpdateListeners();

      try {
        const res = await downloadAndInstallUpdate(target);
        if (res.started === false && res.permissionRequired) {
          setUpdatePhase('permission_needed');
          updateBusyRef.current = false;
        }
      } catch (err) {
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'تعذر تحميل أو تثبيت التحديث. يرجى التحقق من الإنترنت وإعادة المحاولة.';
        setUpdateError(msg);
        setUpdatePhase('error');
        updateBusyRef.current = false;
        showToast(msg);
      }
    },
    [attachLiveUpdateListeners, showToast],
  );

  const remoteUpdateRef = useRef<RemoteUpdateInfo | null>(null);
  const updatePhaseRef = useRef<UpdateFlowPhase>('available');
  const updateCheckInFlightRef = useRef(false);

  useEffect(() => {
    remoteUpdateRef.current = remoteUpdate;
  }, [remoteUpdate]);

  useEffect(() => {
    updatePhaseRef.current = updatePhase;
  }, [updatePhase]);

  // Check for post-update "What's New" notes & remote releases immediately on launch, reconnect & resume
  useEffect(() => {
    let active = true;

    void resolveWhatsNewOnLaunch().then((info) => {
      if (active && info) setWhatsNew(info);
    });

    const syncNativeDownloadState = () => {
      void getNativeDownloadStatus().then((st) => {
        if (!active || !st || st.status === 'idle') return;
        attachLiveUpdateListeners();
        if (st.status === 'downloading') {
          updateBusyRef.current = true;
          setUpdatePhase('downloading');
          setUpdateProgress({
            progress: Number(st.progress) || 0,
            downloadedBytes: Number(st.downloadedBytes) || 0,
            totalBytes: Number(st.totalBytes) || 0,
          });
        } else if (st.status === 'installing') {
          updateBusyRef.current = false;
          setUpdatePhase('installing');
          setUpdateProgress((prev) => ({ ...prev, progress: 100 }));
        } else if (st.status === 'patch_ready') {
          updateBusyRef.current = false;
          setUpdateProgress((prev) => ({ ...prev, progress: 100 }));
          void applyPendingOta();
        } else if (st.status === 'error') {
          updateBusyRef.current = false;
          if (remoteUpdateRef.current) {
            setUpdateError(st.error || 'تعذر تحميل التحديث. يرجى إعادة المحاولة.');
            setUpdatePhase('error');
          }
        }
      });
    };

    let shownFetchErrorToast = false;
    const runUpdateCheck = (force = false) => {
      if (!active || remoteUpdateRef.current || updateCheckInFlightRef.current) return;
      const now = Date.now();
      if (!force && now - lastUpdateCheckAtRef.current < 2500) return;
      lastUpdateCheckAtRef.current = now;
      updateCheckInFlightRef.current = true;

      void checkForAppUpdateDetailed()
        .then((res) => {
          if (!active) return;
          if (res.status === 'found' && res.update) {
            const found = res.update;
            setRemoteUpdate(found);
            setSettingsOpen(false);
            setIndexOpen(false);
            setTafsirOpen(false);
            syncNativeDownloadState();
            if (isNightAutoUpdateWindow() && !updateBusyRef.current) {
              void isDeviceOnWifi().then((onWifi) => {
                if (!active || !onWifi || updateBusyRef.current) return;
                void getNativeDownloadStatus().then((st) => {
                  if (!active || updateBusyRef.current) return;
                  if (st && (st.status === 'downloading' || st.status === 'installing' || st.status === 'patch_ready')) {
                    return;
                  }
                  void startUpdateDownload(found);
                });
              });
            }
          } else if (res.status === 'error' && !shownFetchErrorToast) {
            shownFetchErrorToast = true;
            showToast(res.errorMessage || 'تعذر جلب معلومات التحديث من الخادم.');
          }
        })
        .finally(() => {
          updateCheckInFlightRef.current = false;
        });
    };

    runUpdateCheck(true);
    syncNativeDownloadState();

    // Quick cold-boot retry in case Wi-Fi / mobile data finished connecting right after launch
    const bootRetryTimer = window.setTimeout(() => {
      if (!document.hidden && !remoteUpdateRef.current) {
        runUpdateCheck(true);
      }
    }, 3500);

    // Periodic foreground check every 60 seconds so newly published updates appear promptly
    const periodicTimer = window.setInterval(() => {
      if (!document.hidden && !remoteUpdateRef.current) {
        runUpdateCheck(false);
      }
    }, 60_000);

    const handleResume = () => {
      if (document.hidden) return;
      syncNativeDownloadState();
      if (remoteUpdateRef.current && updatePhaseRef.current === 'permission_needed') {
        const pendingTarget = remoteUpdateRef.current;
        void canInstallPackages().then((allowed) => {
          if (active && allowed) {
            void startUpdateDownload(pendingTarget);
          }
        });
        return;
      }
      if (!remoteUpdateRef.current) {
        runUpdateCheck(false);
      }
    };

    const handleOnline = () => {
      if (!document.hidden && !remoteUpdateRef.current) {
        runUpdateCheck(true);
      }
    };

    document.addEventListener('visibilitychange', handleResume);
    document.addEventListener('resume', handleResume);
    window.addEventListener('focus', handleResume);
    window.addEventListener('online', handleOnline);

    return () => {
      active = false;
      window.clearTimeout(bootRetryTimer);
      window.clearInterval(periodicTimer);
      document.removeEventListener('visibilitychange', handleResume);
      document.removeEventListener('resume', handleResume);
      window.removeEventListener('focus', handleResume);
      window.removeEventListener('online', handleOnline);
    };
  }, [startUpdateDownload, attachLiveUpdateListeners, showToast]);

  const ensurePageLoaded = useCallback(async (pageNum: number, signal?: AbortSignal) => {
    const safe = Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, pageNum));
    const ayahs = await fetchMushafPage(safe, signal);
    setPagesData((prev) => {
      if (prev[safe]) return prev;
      return trimPageCache({ ...prev, [safe]: ayahs }, safe);
    });
    return ayahs;
  }, []);

  // Load current page & prefetch adjacent pages for instant slide transitions
  useEffect(() => {
    if (currentPage === KHATM_DUA_PAGE) {
      setLoading(false);
      setError(null);
      ensurePageLoaded(TOTAL_MUSHAF_PAGES).catch(() => {});
      return;
    }

    const controller = new AbortController();
    const alreadyHave = Boolean(pagesData[currentPage]?.length);
    if (!alreadyHave) {
      setLoading(true);
    }
    setError(null);

    ensurePageLoaded(currentPage, controller.signal)
      .then((ayahs) => {
        setLoading(false);
        const preferred = preferredSurahRef.current;
        const matchedPreferred =
          preferred !== null && ayahs.some((a) => a.surah?.number === preferred);
        const chosen = matchedPreferred
          ? ayahs.find((a) => a.surah?.number === preferred)
          : ayahs[0];

        if (chosen) {
          const sNum = chosen.surah?.number ?? 1;
          const sMeta = getSurahMeta(sNum);
          const sName =
            chosen.surah?.name?.replace(/^سُورَةُ\s*/u, '').trim() ?? sMeta?.name ?? '';
          if (!matchedPreferred) {
            preferredSurahRef.current = null;
          }
          setCurrentSurahNumber(sNum);
          const nextLast: LastReadState = {
            page: currentPage,
            subPage: currentSubPage,
            surahNumber: sNum,
            surahName: sName,
            ayahNumber: chosen.number,
            numberInSurah: chosen.numberInSurah,
            updatedAt: Date.now(),
          };
          currentPosRef.current = nextLast;
          saveLastRead(nextLast);
        }

        if (currentPage < TOTAL_MUSHAF_PAGES) {
          ensurePageLoaded(currentPage + 1).catch(() => {});
        }
        if (currentPage > 1) {
          ensurePageLoaded(currentPage - 1).catch(() => {});
        }
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setError('تعذر تحميل الصفحة حالياً. يرجى إعادة المحاولة.');
        setLoading(false);
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, reloadToken]);

  // Quietly mark page as read after spending 2 seconds on it
  useEffect(() => {
    if (loading || error || currentPage === KHATM_DUA_PAGE) return;
    const timer = window.setTimeout(() => {
      setReadPages((prev) => (prev.includes(currentPage) ? prev : [...prev, currentPage]));
    }, 2000);
    return () => clearTimeout(timer);
  }, [currentPage, loading, error]);

  const currentPageAyahs = pagesData[currentPage] ?? [];

  const handleSaveBookmark = useCallback(() => {
    if (currentPage === KHATM_DUA_PAGE) {
      setSavedBookmark({
        page: KHATM_DUA_PAGE,
        subPage: currentSubPage,
        surahNumber: 114,
        surahName: 'دعاء ختم القرآن',
        updatedAt: Date.now(),
      });
      showToast('تم حفظ العلامة عند دعاء ختم القرآن');
      return;
    }

    const matched =
      currentPageAyahs.find((a) => a.surah?.number === currentSurahNumber) ??
      currentPageAyahs[0];
    const sNum = matched?.surah?.number ?? currentSurahNumber;
    const sMeta = getSurahMeta(sNum);
    const sName =
      matched?.surah?.name?.replace(/^سُورَةُ\s*/u, '').trim() ?? sMeta?.name ?? '';

    setSavedBookmark({
      page: currentPage,
      subPage: currentSubPage,
      surahNumber: sNum,
      surahName: sName,
      updatedAt: Date.now(),
    });
    showToast(`تم حفظ العلامة عند صفحة ${toArabicDigits(currentPage)}`);
  }, [currentPage, currentSubPage, currentPageAyahs, currentSurahNumber, showToast]);

  const handleGoToBookmark = useCallback(() => {
    if (!savedBookmark) {
      showToast('لا توجد علامة محفوظة بعد');
      return;
    }
    setCurrentPage(savedBookmark.page);
    setCurrentSubPage(settings.fontScale === 'large' ? savedBookmark.subPage ?? 0 : 0);
    setCurrentSurahNumber(savedBookmark.surahNumber);
    setHudVisible(false);
    showToast(
      savedBookmark.page === KHATM_DUA_PAGE
        ? 'انتقلت إلى العلامة · دعاء ختم القرآن'
        : `انتقلت إلى العلامة · صفحة ${toArabicDigits(savedBookmark.page)}`,
    );
  }, [savedBookmark, settings.fontScale, showToast]);

  const goToPage = useCallback((page: number) => {
    const safe = Math.max(1, Math.min(MAX_READER_PAGE, Math.floor(page)));
    preferredSurahRef.current = null;
    setCurrentPage(safe);
    setCurrentSubPage(0);
  }, []);

  const handleSlideChange = useCallback((page: number, subPage: number) => {
    const safe = Math.max(1, Math.min(MAX_READER_PAGE, Math.floor(page)));
    if (safe !== currentPage) {
      preferredSurahRef.current = null;
    }
    setCurrentPage(safe);
    setCurrentSubPage(Math.max(0, subPage));
  }, [currentPage]);

  const goToSurah = useCallback((surahNum: number) => {
    const safe = Math.max(1, Math.min(114, Math.floor(surahNum)));
    const meta = getSurahMeta(safe);
    preferredSurahRef.current = safe;
    setCurrentSurahNumber(safe);
    setCurrentSubPage(0);
    if (meta) {
      setCurrentPage(meta.startPage);
    }
    setHudVisible(false);
  }, []);

  const handleTapPage = useCallback(() => {
    setHudVisible((v) => !v);
  }, []);

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
  }, []);

  const handleAcceptReminders = useCallback(async () => {
    saveRemindersPromptSeen(true);
    setShowRemindersPrompt(false);

    const perm = await requestNotificationPermission();
    const gpsLoc = await requestGpsPrayerLocation();
    const fajrInfo = calculateAfterFajrReminder(new Date(), 15, gpsLoc ?? undefined);

    if (perm === 'granted') {
      const enabledConfig: RemindersConfig = {
        kahfFriday: { ...reminders.kahfFriday, enabled: true },
        dailyWird: { ...reminders.dailyWird, enabled: true },
        afterFajr: {
          enabled: true,
          hour: fajrInfo.hour,
          minute: fajrInfo.minute,
          autoFajr: true,
        },
      };
      setReminders(enabledConfig);
      saveReminders(enabledConfig);
      await syncScheduledReminders(enabledConfig);
      showToast('تم تفعيل التنبيهات وضبط وقت الفجر تلقائياً');
    } else if (perm === 'denied') {
      showToast('لم يُمنح إذن الإشعارات بعد');
    } else {
      showToast('المتصفح الحالي لا يدعم الإشعارات');
    }
  }, [reminders, showToast]);

  const handlePlayMorningNow = useCallback(
    (reciterId: MorningReciterId) => {
      void morningQuranController.play(
        reciterId,
        morningQuran.resumeSurah,
        morningQuran.resumePositionMs,
        morningQuran.durationMinutes,
      );
    },
    [morningQuran.resumeSurah, morningQuran.resumePositionMs, morningQuran.durationMinutes],
  );

  const handleStopMorningNow = useCallback(() => {
    void morningQuranController.stop();
  }, []);

  const handleRetryPage = useCallback(() => {
    setReloadToken((n) => n + 1);
  }, []);

  const handlePlayMorningResume = useCallback(() => {
    void morningQuranController.play(
      morningPlayback.reciterId,
      morningPlayback.surahNumber || morningQuran.resumeSurah,
      morningPlayback.positionMs || morningQuran.resumePositionMs,
      morningQuran.durationMinutes,
    );
  }, [
    morningPlayback.reciterId,
    morningPlayback.surahNumber,
    morningPlayback.positionMs,
    morningQuran.resumeSurah,
    morningQuran.resumePositionMs,
    morningQuran.durationMinutes,
  ]);

  const handleNextMorningSurah = useCallback(() => {
    void morningQuranController.nextSurah();
  }, []);

  const handlePrevMorningSurah = useCallback(() => {
    void morningQuranController.prevSurah();
  }, []);

  const handleOpenSurahs = useCallback(() => {
    setIndexTab('surahs');
    setIndexOpen(true);
    setHudVisible(false);
  }, []);

  const handleOpenTafsir = useCallback(() => {
    if (currentPage === KHATM_DUA_PAGE) {
      showToast('هذه صفحة دعاء ختم القرآن');
      return;
    }
    setTafsirOpen(true);
    setHudVisible(false);
  }, [currentPage, showToast]);

  const handleOpenSettings = useCallback(() => {
    setSettingsOpen(true);
    setHudVisible(false);
  }, []);

  const handleCloseIndex = useCallback(() => setIndexOpen(false), []);
  const handleCloseTafsir = useCallback(() => setTafsirOpen(false), []);
  const handleSelectIndexPage = useCallback(
    (page: number) => {
      goToPage(page);
      setHudVisible(false);
    },
    [goToPage],
  );

  const handleManualUpdateCheck = useCallback(async (): Promise<
    'found' | 'up_to_date' | 'offline' | 'error'
  > => {
    const res = await checkForAppUpdateDetailed();
    if (res.status === 'found' && res.update) {
      setRemoteUpdate(res.update);
      setSettingsOpen(false);
      return 'found';
    }
    if (res.status === 'offline') {
      showToast(res.errorMessage || 'لا يوجد اتصال بالإنترنت حالياً.');
      return 'offline';
    }
    if (res.status === 'error') {
      showToast(res.errorMessage || 'تعذر جلب معلومات التحديث من الخادم.');
      return 'error';
    }
    return 'up_to_date';
  }, [showToast]);

  // Android Hardware Back button & Keyboard arrow navigation (RTL)
  useEffect(() => {
    const win = window as unknown as { __handleAndroidBack?: () => boolean };
    win.__handleAndroidBack = () => {
      if (remoteUpdate) {
        // Mandatory update dialog stays locked
        return true;
      }
      if (whatsNew) {
        markWhatsNewSeen(whatsNew.versionCode);
        setWhatsNew(null);
        return true;
      }
      if (showRemindersPrompt) {
        return true;
      }
      if (tafsirOpen) {
        setTafsirOpen(false);
        return true;
      }
      if (settingsOpen) {
        setSettingsOpen(false);
        return true;
      }
      if (indexOpen) {
        setIndexOpen(false);
        return true;
      }
      if (hudVisible) {
        setHudVisible(false);
        return true;
      }
      return false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (remoteUpdate) {
        if (e.key === 'Escape') {
          e.preventDefault();
        }
        return;
      }

      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        setTafsirOpen(false);
        setSettingsOpen(false);
        setIndexOpen(false);
        setHudVisible(false);
        return;
      }

      if (settingsOpen || indexOpen || tafsirOpen) return;

      if (e.key === 'ArrowLeft' && currentPage < MAX_READER_PAGE) {
        goToPage(currentPage + 1);
      } else if (e.key === 'ArrowRight' && currentPage > 1) {
        goToPage(currentPage - 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      delete win.__handleAndroidBack;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [
    currentPage,
    settingsOpen,
    indexOpen,
    tafsirOpen,
    hudVisible,
    whatsNew,
    showRemindersPrompt,
    remoteUpdate,
    goToPage,
  ]);

  // Keep screen gently awake while reading on mobile browsers / PWAs (releases automatically in background)
  useEffect(() => {
    const nav = navigator as unknown as {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    if (!nav?.wakeLock) return;
    let sentinel: { release: () => Promise<void> } | null = null;
    let active = true;

    const acquire = () => {
      if (!active || document.hidden) return;
      nav.wakeLock
        ?.request('screen')
        .then((s) => {
          if (!active) {
            void s.release();
          } else {
            sentinel = s;
          }
        })
        .catch(() => {});
    };

    const onVis = () => {
      if (document.hidden) {
        if (sentinel) {
          void sentinel.release();
          sentinel = null;
        }
      } else {
        acquire();
      }
    };

    acquire();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVis);
      if (sentinel) void sentinel.release();
    };
  }, []);

  const currentSurahMeta = getSurahMeta(currentSurahNumber);
  const activeSurahAyah =
    currentPageAyahs.find((a) => a.surah?.number === currentSurahNumber) ??
    currentPageAyahs[0];
  const currentSurahName =
    activeSurahAyah?.surah?.name?.replace(/^سُورَةُ\s*/u, '').trim() ??
    currentSurahMeta?.name ??
    '';
  const currentHizb = activeSurahAyah?.hizbQuarter
    ? Math.ceil(activeSurahAyah.hizbQuarter / 4)
    : getHizbForPage(currentPage);

  return (
    <div
      className="app-shell w-full overflow-hidden flex flex-col relative select-none"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-ink)',
        paddingTop: 'var(--safe-top)',
        paddingBottom: 'var(--safe-bottom)',
        WebkitUserSelect: 'none',
        userSelect: 'none',
      }}
    >
      {showSplash && (
        <SplashScreen
          ready={
            currentPage === KHATM_DUA_PAGE ||
            !loading ||
            Boolean(pagesData[currentPage]?.length)
          }
          onFinish={handleSplashFinish}
        />
      )}

      {/* Full-Screen Slide-Only Mushaf Reading Area */}
      <main className="flex-1 min-h-0 w-full overflow-hidden">
        <MushafSlidePager
          currentPage={currentPage}
          currentSubPage={currentSubPage}
          pagesData={pagesData}
          loadingCurrent={loading}
          errorCurrent={error}
          onRetry={handleRetryPage}
          onSlideChange={handleSlideChange}
          onTapPage={handleTapPage}
          savedBookmarkPage={savedBookmark?.page ?? null}
          fontScale={settings.fontScale}
        />
      </main>

      <MorningAudioBar
        playback={morningPlayback}
        hudVisible={hudVisible}
        onPlayResume={handlePlayMorningResume}
        onStop={handleStopMorningNow}
        onNextSurah={handleNextMorningSurah}
        onPrevSurah={handlePrevMorningSurah}
      />

      {/* Hidden-until-tap Bottom Icon Dock & Safe-Area Top Strip */}
      <BottomHud
        visible={hudVisible}
        currentPage={currentPage}
        currentSurahName={currentSurahName}
        currentHizb={currentHizb}
        savedBookmark={savedBookmark}
        toastMessage={toastMessage}
        onOpenSurahs={handleOpenSurahs}
        onOpenTafsir={handleOpenTafsir}
        onSaveBookmark={handleSaveBookmark}
        onGoToBookmark={handleGoToBookmark}
        onOpenSettings={handleOpenSettings}
      />

      {/* Modals & Drawers */}
      <IndexDrawer
        isOpen={indexOpen}
        activeTab={indexTab}
        onTabChange={setIndexTab}
        onClose={handleCloseIndex}
        currentPage={currentPage}
        currentSurahNumber={currentSurahNumber}
        savedBookmark={savedBookmark}
        readPagesCount={readPages.length}
        onSelectPage={handleSelectIndexPage}
        onSelectSurah={goToSurah}
      />

      <TafsirModal
        isOpen={tafsirOpen}
        page={currentPage}
        activeSurahNumber={currentSurahNumber}
        ayahs={currentPageAyahs}
        fontScale={settings.fontScale}
        onClose={handleCloseTafsir}
      />

      <SettingsModal
        isOpen={settingsOpen}
        settings={settings}
        reminders={reminders}
        morningQuran={morningQuran}
        morningPlayback={morningPlayback}
        onUpdate={(patch) => {
          if (patch.fontScale && patch.fontScale !== settings.fontScale) {
            setCurrentSubPage(0);
          }
          setSettings((prev) => ({ ...prev, ...patch }));
        }}
        onUpdateReminders={setReminders}
        onUpdateMorningQuran={setMorningQuran}
        onPlayMorningNow={handlePlayMorningNow}
        onStopMorningNow={handleStopMorningNow}
        onCheckForUpdate={handleManualUpdateCheck}
        onClose={() => setSettingsOpen(false)}
      />

      {!showSplash && !remoteUpdate && (
        <RemindersPrompt
          isOpen={showRemindersPrompt}
          onAccept={handleAcceptReminders}
        />
      )}

      {!showSplash && !remoteUpdate && (
        <WhatsNewModal
          info={whatsNew}
          onDismiss={() => {
            if (whatsNew) {
              markWhatsNewSeen(whatsNew.versionCode);
            }
            setWhatsNew(null);
          }}
        />
      )}

      {!showSplash && (
        <AppUpdateModal
          update={remoteUpdate}
          phase={updatePhase}
          progress={updateProgress}
          errorMessage={updateError}
          onStartUpdate={() => {
            if (remoteUpdate) void startUpdateDownload(remoteUpdate);
          }}
          onOpenPermissionSettings={() => {
            void openInstallPermissionSettings();
          }}
          onRecheckPermissionAndContinue={() => {
            if (remoteUpdate) void startUpdateDownload(remoteUpdate);
          }}
        />
      )}
    </div>
  );
}
