/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { TOTAL_MUSHAF_PAGES, getSurahMeta, toArabicDigits } from './data/quranMeta';
import { fetchMushafPage, getSurahAudioUrl } from './services/quranApi';
import {
  checkWebReminders,
  isNativeNotificationsAvailable,
  requestNotificationPermission,
  syncScheduledReminders,
} from './services/notifications';
import {
  loadLastRead,
  loadReadPages,
  loadReminders,
  loadRemindersPromptSeen,
  loadSavedBookmark,
  loadSettings,
  saveLastRead,
  saveReadPages,
  saveReminders,
  saveRemindersPromptSeen,
  saveSavedBookmark,
  saveSettings,
} from './services/storage';
import type {
  LastReadState,
  QuranAyah,
  ReaderSettings,
  RemindersConfig,
  SavedBookmark,
} from './types/quran';
import { IndexDrawer, type IndexTab } from './components/IndexDrawer';
import { MushafSlidePager } from './components/MushafSlidePager';
import { BottomHud } from './components/BottomHud';
import { SettingsModal } from './components/SettingsModal';
import { AudioBar } from './components/AudioBar';
import { SplashScreen } from './components/SplashScreen';
import { RemindersPrompt } from './components/RemindersPrompt';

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
  const [savedBookmark, setSavedBookmark] = useState<SavedBookmark | null>(() =>
    loadSavedBookmark(),
  );
  const [readPages, setReadPages] = useState<number[]>(() => loadReadPages());

  const [currentPage, setCurrentPage] = useState<number>(() => loadLastRead()?.page ?? 1);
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
  const [showRemindersPrompt, setShowRemindersPrompt] = useState(
    () => !loadRemindersPromptSeen(),
  );

  // Full-Surah Audio playback (Play & Stop only + auto-advance to next Surah!)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingSurahNumber, setPlayingSurahNumber] = useState<number | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);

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
    surahNumber: currentSurahNumber,
    surahName: getSurahMeta(currentSurahNumber)?.name ?? '',
    updatedAt: Date.now(),
  });

  useEffect(() => {
    const first = pagesData[currentPage]?.[0];
    const sNum = first?.surah?.number ?? currentSurahNumber;
    const sName =
      first?.surah?.name?.replace(/^سُورَةُ\s*/u, '').trim() ??
      getSurahMeta(sNum)?.name ??
      '';
    const nextPos: LastReadState = {
      page: currentPage,
      surahNumber: sNum,
      surahName: sName,
      ayahNumber: first?.number,
      numberInSurah: first?.numberInSurah,
      updatedAt: Date.now(),
    };
    currentPosRef.current = nextPos;
    saveLastRead(nextPos);
  }, [currentPage, currentSurahNumber, pagesData]);

  // Auto-save reading position immediately & stop background JS/audio on app exit so battery never drains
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
      // Release audio playback on full app exit so only scheduled OS reminders remain active
      if (audioRef.current) {
        audioRef.current.pause();
      }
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
    const controller = new AbortController();
    const alreadyHave = Boolean(pagesData[currentPage]?.length);
    if (!alreadyHave) {
      setLoading(true);
    }
    setError(null);

    ensurePageLoaded(currentPage, controller.signal)
      .then((ayahs) => {
        setLoading(false);
        const first = ayahs[0];
        if (first) {
          const sNum = first.surah?.number ?? 1;
          const sMeta = getSurahMeta(sNum);
          const sName =
            first.surah?.name?.replace(/^سُورَةُ\s*/u, '').trim() ?? sMeta?.name ?? '';
          setCurrentSurahNumber(sNum);
          const nextLast: LastReadState = {
            page: currentPage,
            surahNumber: sNum,
            surahName: sName,
            ayahNumber: first.number,
            numberInSurah: first.numberInSurah,
            updatedAt: Date.now(),
          };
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
        setError('تعذر تحميل هذه الصفحة. يرجى التحقق من الاتصال بالإنترنت وإعادة المحاولة.');
        setLoading(false);
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, reloadToken]);

  // Quietly mark page as read after spending 2 seconds on it
  useEffect(() => {
    if (loading || error) return;
    const timer = window.setTimeout(() => {
      setReadPages((prev) => (prev.includes(currentPage) ? prev : [...prev, currentPage]));
    }, 2000);
    return () => clearTimeout(timer);
  }, [currentPage, loading, error]);

  // Full-Surah Audio handlers (Play & Stop + Auto-Advance to Next Surah!)
  const playFullSurah = useCallback(
    (surahNum: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      const safe = Math.max(1, Math.min(114, surahNum));
      const url = getSurahAudioUrl(safe, settings.reciterId);
      if (audio.src !== url) {
        audio.src = url;
      }
      setPlayingSurahNumber(safe);
      audio
        .play()
        .then(() => setIsAudioPlaying(true))
        .catch(() => {
          setIsAudioPlaying(false);
          showToast('تعذر تشغيل التلاوة. تحقق من الاتصال بالإنترنت.');
        });
    },
    [settings.reciterId, showToast],
  );

  const stopAudio = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsAudioPlaying(false);
    setPlayingSurahNumber(null);
  }, []);

  const handleSurahEnded = useCallback(() => {
    if (playingSurahNumber !== null && playingSurahNumber < 114) {
      const nextSurah = playingSurahNumber + 1;
      const nextMeta = getSurahMeta(nextSurah);
      playFullSurah(nextSurah);
      if (nextMeta) {
        showToast(`الانتقال تلقائياً إلى سورة ${nextMeta.name}`);
      }
    } else {
      stopAudio();
    }
  }, [playingSurahNumber, playFullSurah, stopAudio, showToast]);

  const handleToggleSurahAudio = useCallback(
    (surahNum: number) => {
      if (isAudioPlaying && playingSurahNumber === surahNum) {
        stopAudio();
      } else {
        playFullSurah(surahNum);
      }
    },
    [isAudioPlaying, playingSurahNumber, playFullSurah, stopAudio],
  );

  // Switch reciter seamlessly while reciting
  useEffect(() => {
    if (playingSurahNumber === null || !audioRef.current) return;
    const url = getSurahAudioUrl(playingSurahNumber, settings.reciterId);
    if (audioRef.current.src !== url) {
      audioRef.current.src = url;
      if (isAudioPlaying) {
        audioRef.current.play().catch(() => setIsAudioPlaying(false));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.reciterId]);

  const currentPageAyahs = pagesData[currentPage] ?? [];

  const handleSaveBookmark = useCallback(() => {
    const first = currentPageAyahs[0];
    const sNum = first?.surah?.number ?? currentSurahNumber;
    const sMeta = getSurahMeta(sNum);
    const sName =
      first?.surah?.name?.replace(/^سُورَةُ\s*/u, '').trim() ?? sMeta?.name ?? '';

    setSavedBookmark({
      page: currentPage,
      surahNumber: sNum,
      surahName: sName,
      updatedAt: Date.now(),
    });
    showToast(`تم حفظ العلامة عند صفحة ${toArabicDigits(currentPage)}`);
  }, [currentPage, currentPageAyahs, currentSurahNumber, showToast]);

  const handleGoToBookmark = useCallback(() => {
    if (!savedBookmark) {
      showToast('لا توجد علامة محفوظة بعد');
      return;
    }
    setCurrentPage(savedBookmark.page);
    setCurrentSurahNumber(savedBookmark.surahNumber);
    setHudVisible(false);
    showToast(`انتقلت إلى العلامة · صفحة ${toArabicDigits(savedBookmark.page)}`);
  }, [savedBookmark, showToast]);

  const goToPage = useCallback((page: number) => {
    const safe = Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, Math.floor(page)));
    setCurrentPage(safe);
  }, []);

  const goToSurah = useCallback((surahNum: number) => {
    const safe = Math.max(1, Math.min(114, Math.floor(surahNum)));
    const meta = getSurahMeta(safe);
    setCurrentSurahNumber(safe);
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
    if (perm === 'granted') {
      const enabledConfig: RemindersConfig = {
        kahfFriday: { ...reminders.kahfFriday, enabled: true },
        dailyWird: { ...reminders.dailyWird, enabled: true },
        afterFajr: { ...reminders.afterFajr, enabled: true },
      };
      setReminders(enabledConfig);
      saveReminders(enabledConfig);
      await syncScheduledReminders(enabledConfig);
      showToast('تم تفعيل تنبيهات الكهف والورد وبعد الفجر');
    } else if (perm === 'denied') {
      showToast('لم يُمنح إذن الإشعارات بعد');
    } else {
      showToast('المتصفح الحالي لا يدعم الإشعارات');
    }
  }, [reminders, showToast]);

  // Keyboard arrow navigation (RTL)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        setSettingsOpen(false);
        setIndexOpen(false);
        setHudVisible(false);
        return;
      }

      if (settingsOpen || indexOpen) return;

      if (e.key === 'ArrowLeft' && currentPage < TOTAL_MUSHAF_PAGES) {
        goToPage(currentPage + 1);
      } else if (e.key === 'ArrowRight' && currentPage > 1) {
        goToPage(currentPage - 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPage, settingsOpen, indexOpen, goToPage]);

  const currentSurahMeta = getSurahMeta(currentSurahNumber);
  const currentSurahName =
    currentPageAyahs[0]?.surah?.name?.replace(/^سُورَةُ\s*/u, '').trim() ??
    currentSurahMeta?.name ??
    '';
  const currentJuz = currentPageAyahs[0]?.juz ?? currentSurahMeta?.juz ?? 1;
  const playingSurahMeta = playingSurahNumber ? getSurahMeta(playingSurahNumber) : undefined;

  return (
    <div
      className="h-[100dvh] w-full overflow-hidden flex flex-col relative select-none"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-ink)',
        paddingTop: 'var(--safe-top)',
        paddingBottom: 'var(--safe-bottom)',
        WebkitUserSelect: 'none',
        userSelect: 'none',
      }}
    >
      {showSplash && <SplashScreen onFinish={handleSplashFinish} />}

      {/* Hidden Full-Surah Audio Element (auto-advances to next Surah on end!) */}
      <audio
        ref={audioRef}
        preload="none"
        onEnded={handleSurahEnded}
        onPause={() => setIsAudioPlaying(false)}
        onPlay={() => setIsAudioPlaying(true)}
      />

      {/* Full-Screen Slide-Only Mushaf Reading Area */}
      <main className="flex-1 min-h-0 w-full overflow-hidden">
        <MushafSlidePager
          currentPage={currentPage}
          pagesData={pagesData}
          loadingCurrent={loading}
          errorCurrent={error}
          onRetry={() => setReloadToken((n) => n + 1)}
          onPageChange={goToPage}
          onTapPage={handleTapPage}
          playingSurahNumber={playingSurahNumber}
          isAudioPlaying={isAudioPlaying}
          savedBookmarkPage={savedBookmark?.page ?? null}
        />
      </main>

      {/* Hidden-until-tap Bottom Icon Dock & Safe-Area Top Strip */}
      <BottomHud
        visible={hudVisible}
        currentPage={currentPage}
        currentSurahName={currentSurahName}
        currentJuz={currentJuz}
        savedBookmark={savedBookmark}
        isSurahPlaying={Boolean(isAudioPlaying && playingSurahNumber === currentSurahNumber)}
        toastMessage={toastMessage}
        onOpenSurahs={() => {
          setIndexTab('surahs');
          setIndexOpen(true);
          setHudVisible(false);
        }}
        onOpenJuz={() => {
          setIndexTab('juz');
          setIndexOpen(true);
          setHudVisible(false);
        }}
        onToggleAudio={() => handleToggleSurahAudio(currentSurahNumber)}
        onSaveBookmark={handleSaveBookmark}
        onGoToBookmark={handleGoToBookmark}
        onOpenSettings={() => {
          setSettingsOpen(true);
          setHudVisible(false);
        }}
        onScrubPage={goToPage}
      />

      {/* Modals & Drawers */}
      <IndexDrawer
        isOpen={indexOpen}
        activeTab={indexTab}
        onTabChange={setIndexTab}
        onClose={() => setIndexOpen(false)}
        currentPage={currentPage}
        currentSurahNumber={currentSurahNumber}
        savedBookmark={savedBookmark}
        readPagesCount={readPages.length}
        onSelectPage={(page) => {
          goToPage(page);
          setHudVisible(false);
        }}
        onSelectSurah={goToSurah}
      />

      <SettingsModal
        isOpen={settingsOpen}
        settings={settings}
        reminders={reminders}
        onUpdate={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
        onUpdateReminders={setReminders}
        onClose={() => setSettingsOpen(false)}
      />

      {!showSplash && (
        <RemindersPrompt
          isOpen={showRemindersPrompt}
          onAccept={handleAcceptReminders}
        />
      )}

      {playingSurahNumber !== null && (
        <AudioBar
          surahName={playingSurahMeta?.name ?? currentSurahName}
          reciterId={settings.reciterId}
          isPlaying={isAudioPlaying}
          liftForHud={hudVisible}
          onPlay={() => playFullSurah(playingSurahNumber)}
          onStop={stopAudio}
        />
      )}
    </div>
  );
}
