/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  TOTAL_MUSHAF_PAGES,
  getSurahMeta,
  stripLeadingBasmala,
  toArabicDigits,
} from './data/quranMeta';
import {
  fetchMushafPage,
  fetchPageTafsirMap,
  fetchSurah,
  getAyahAudioUrl,
} from './services/quranApi';
import {
  loadBookmarks,
  loadLastRead,
  loadReadPages,
  loadSavedBookmark,
  loadSettings,
  saveBookmarks,
  saveLastRead,
  saveReadPages,
  saveSavedBookmark,
  saveSettings,
} from './services/storage';
import type {
  BookmarkItem,
  LastReadState,
  QuranAyah,
  ReaderSettings,
  SavedBookmark,
} from './types/quran';
import { IndexDrawer, type IndexTab } from './components/IndexDrawer';
import { MushafSlidePager } from './components/MushafSlidePager';
import { SurahListView } from './components/SurahListView';
import { BottomHud } from './components/BottomHud';
import { AyahSheet } from './components/AyahSheet';
import { SettingsModal } from './components/SettingsModal';
import { AudioBar } from './components/AudioBar';
import { SplashScreen } from './components/SplashScreen';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [settings, setSettings] = useState<ReaderSettings>(() => loadSettings());
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => loadBookmarks());
  const [savedBookmark, setSavedBookmark] = useState<SavedBookmark | null>(() =>
    loadSavedBookmark(),
  );
  const [readPages, setReadPages] = useState<number[]>(() => loadReadPages());

  const [currentPage, setCurrentPage] = useState<number>(() => loadLastRead()?.page ?? 1);
  const [currentSurahNumber, setCurrentSurahNumber] = useState<number>(
    () => loadLastRead()?.surahNumber ?? 1,
  );

  // Dictionary of loaded Mushaf pages for seamless instant swiping
  const [pagesData, setPagesData] = useState<Record<number, QuranAyah[]>>({});
  const [tafsirMaps, setTafsirMaps] = useState<Record<number, Record<number, string>>>({});
  const [surahData, setSurahData] = useState<{
    ayahs: QuranAyah[];
    name: string;
    englishName: string;
    revelationType: 'Meccan' | 'Medinan';
    numberOfAyahs: number;
  } | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState<number>(0);

  // Hidden-until-tap HUD state (strictly false on launch!)
  const [hudVisible, setHudVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Drawers / Modals
  const [indexOpen, setIndexOpen] = useState(false);
  const [indexTab, setIndexTab] = useState<IndexTab>('surahs');
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Ayah selection
  const [selectedAyah, setSelectedAyah] = useState<QuranAyah | null>(null);

  // Audio playback
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingAyah, setPlayingAyah] = useState<QuranAyah | null>(null);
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

  // Sync theme on <html> element
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', settings.theme);
    if (settings.theme === 'night') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveBookmarks(bookmarks);
  }, [bookmarks]);

  useEffect(() => {
    saveSavedBookmark(savedBookmark);
  }, [savedBookmark]);

  useEffect(() => {
    saveReadPages(readPages);
  }, [readPages]);

  // Helper to fetch and cache a page inside React state
  const ensurePageLoaded = useCallback(async (pageNum: number, signal?: AbortSignal) => {
    const safe = Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, pageNum));
    const ayahs = await fetchMushafPage(safe, signal);
    setPagesData((prev) => (prev[safe] ? prev : { ...prev, [safe]: ayahs }));
    return ayahs;
  }, []);

  // Load current page and prefetch adjacent pages for instant swiping
  useEffect(() => {
    if (settings.readingMode !== 'page') return;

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

        // Prefetch neighboring pages so slide transitions never flicker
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
  }, [currentPage, settings.readingMode, reloadToken]);

  // Quietly mark page as read after spending 2 seconds on it
  useEffect(() => {
    if (settings.readingMode !== 'page' || loading || error) return;
    const timer = window.setTimeout(() => {
      setReadPages((prev) => (prev.includes(currentPage) ? prev : [...prev, currentPage]));
    }, 2000);
    return () => clearTimeout(timer);
  }, [currentPage, settings.readingMode, loading, error]);

  // Fetch inline Tafsir map for current page only when toggled on
  useEffect(() => {
    if (settings.readingMode !== 'page' || !settings.showInlineTranslation) return;
    if (tafsirMaps[currentPage]) return;
    const controller = new AbortController();
    fetchPageTafsirMap(currentPage, controller.signal)
      .then((map) => setTafsirMaps((prev) => ({ ...prev, [currentPage]: map })))
      .catch(() => {});
    return () => controller.abort();
  }, [currentPage, settings.readingMode, settings.showInlineTranslation, tafsirMaps]);

  // Fetch Surah data when in 'surah' mode
  useEffect(() => {
    if (settings.readingMode !== 'surah') return;

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchSurah(currentSurahNumber, controller.signal)
      .then((data) => {
        setSurahData(data);
        setLoading(false);
        const first = data.ayahs[0];
        if (first) {
          const cleanName = data.name.replace(/^سُورَةُ\s*/u, '').trim();
          setCurrentPage(first.page);
          saveLastRead({
            page: first.page,
            surahNumber: currentSurahNumber,
            surahName: cleanName,
            ayahNumber: first.number,
            numberInSurah: first.numberInSurah,
            updatedAt: Date.now(),
          });
        }
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setError('تعذر تحميل السورة. يرجى التحقق من الاتصال بالإنترنت وإعادة المحاولة.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [currentSurahNumber, settings.readingMode, reloadToken]);

  const currentPageAyahs = pagesData[currentPage] ?? [];
  const activeAyahList = useMemo(
    () => (settings.readingMode === 'page' ? currentPageAyahs : surahData?.ayahs ?? []),
    [settings.readingMode, currentPageAyahs, surahData],
  );

  // Audio playback helpers
  const startAudioForAyah = useCallback(
    (ayah: QuranAyah) => {
      const audio = audioRef.current;
      if (!audio) return;
      const url = getAyahAudioUrl(ayah.number, settings.reciterId);
      if (audio.src !== url) {
        audio.src = url;
      }
      setPlayingAyah(ayah);
      audio
        .play()
        .then(() => setIsAudioPlaying(true))
        .catch(() => setIsAudioPlaying(false));
    },
    [settings.reciterId],
  );

  useEffect(() => {
    if (!playingAyah || !audioRef.current) return;
    const url = getAyahAudioUrl(playingAyah.number, settings.reciterId);
    if (audioRef.current.src !== url) {
      const wasPlaying = isAudioPlaying;
      audioRef.current.src = url;
      if (wasPlaying) {
        audioRef.current.play().catch(() => setIsAudioPlaying(false));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.reciterId]);

  const handlePlayToggleAyah = useCallback(
    (ayah: QuranAyah) => {
      const audio = audioRef.current;
      if (!audio) return;
      if (playingAyah?.number === ayah.number) {
        if (isAudioPlaying) {
          audio.pause();
          setIsAudioPlaying(false);
        } else {
          audio
            .play()
            .then(() => setIsAudioPlaying(true))
            .catch(() => setIsAudioPlaying(false));
        }
      } else {
        startAudioForAyah(ayah);
      }
    },
    [playingAyah, isAudioPlaying, startAudioForAyah],
  );

  const handleNextAudioAyah = useCallback(() => {
    if (!playingAyah) return;
    const idx = activeAyahList.findIndex((a) => a.number === playingAyah.number);
    if (idx !== -1 && idx + 1 < activeAyahList.length) {
      startAudioForAyah(activeAyahList[idx + 1]);
    } else if (settings.readingMode === 'page' && currentPage < TOTAL_MUSHAF_PAGES) {
      const nextP = currentPage + 1;
      setCurrentPage(nextP);
      ensurePageLoaded(nextP)
        .then((nextAyahs) => {
          if (nextAyahs[0]) {
            startAudioForAyah(nextAyahs[0]);
          }
        })
        .catch(() => setIsAudioPlaying(false));
    } else {
      setIsAudioPlaying(false);
    }
  }, [playingAyah, activeAyahList, settings.readingMode, currentPage, startAudioForAyah, ensurePageLoaded]);

  const handlePrevAudioAyah = useCallback(() => {
    if (!playingAyah) return;
    const idx = activeAyahList.findIndex((a) => a.number === playingAyah.number);
    if (idx > 0) {
      startAudioForAyah(activeAyahList[idx - 1]);
    }
  }, [playingAyah, activeAyahList, startAudioForAyah]);

  const handleCloseAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    setIsAudioPlaying(false);
    setPlayingAyah(null);
  }, []);

  // Direct single-bookmark actions requested by the user
  const handleSaveBookmark = useCallback(() => {
    const first = currentPageAyahs[0];
    const sNum = first?.surah?.number ?? currentSurahNumber;
    const sMeta = getSurahMeta(sNum);
    const sName =
      first?.surah?.name?.replace(/^سُورَةُ\s*/u, '').trim() ?? sMeta?.name ?? '';

    const bm: SavedBookmark = {
      page: currentPage,
      surahNumber: sNum,
      surahName: sName,
      updatedAt: Date.now(),
    };
    setSavedBookmark(bm);
    showToast(`تم حفظ العلامة عند صفحة ${toArabicDigits(currentPage)}`);
  }, [currentPage, currentPageAyahs, currentSurahNumber, showToast]);

  const handleGoToBookmark = useCallback(() => {
    if (!savedBookmark) {
      showToast('لا توجد علامة محفوظة بعد');
      return;
    }
    setSettings((prev) => (prev.readingMode === 'page' ? prev : { ...prev, readingMode: 'page' }));
    setCurrentPage(savedBookmark.page);
    setCurrentSurahNumber(savedBookmark.surahNumber);
    setHudVisible(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
    showToast(`انتقلت إلى العلامة · صفحة ${toArabicDigits(savedBookmark.page)}`);
  }, [savedBookmark, showToast]);

  // Per-ayah note/bookmark handlers for AyahSheet
  const handleToggleAyahBookmark = useCallback(
    (ayah: QuranAyah, note?: string) => {
      setBookmarks((prev) => {
        const existing = prev.find((b) => b.ayahNumber === ayah.number);
        if (existing) {
          return prev.filter((b) => b.ayahNumber !== ayah.number);
        }
        const sNum = ayah.surah?.number ?? currentSurahNumber;
        const sMeta = getSurahMeta(sNum);
        const sName =
          ayah.surah?.name?.replace(/^سُورَةُ\s*/u, '').trim() ?? sMeta?.name ?? '';
        const snippet = stripLeadingBasmala(ayah.text, sNum, ayah.numberInSurah);
        return [
          {
            id: `bm_${ayah.number}`,
            surahNumber: sNum,
            surahName: sName,
            ayahNumber: ayah.number,
            numberInSurah: ayah.numberInSurah,
            page: ayah.page,
            textSnippet: snippet,
            note: note || undefined,
            createdAt: Date.now(),
          },
          ...prev,
        ];
      });
    },
    [currentSurahNumber],
  );

  const handleUpdateBookmarkNote = useCallback((bookmarkId: string, note: string) => {
    setBookmarks((prev) =>
      prev.map((b) => (b.id === bookmarkId ? { ...b, note: note || undefined } : b)),
    );
  }, []);

  // Navigation
  const goToPage = useCallback((page: number) => {
    const safe = Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, Math.floor(page)));
    setSettings((prev) => (prev.readingMode === 'page' ? prev : { ...prev, readingMode: 'page' }));
    setCurrentPage(safe);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const goToSurah = useCallback(
    (surahNum: number) => {
      const safe = Math.max(1, Math.min(114, Math.floor(surahNum)));
      const meta = getSurahMeta(safe);
      setCurrentSurahNumber(safe);
      if (settings.readingMode === 'page' && meta) {
        setCurrentPage(meta.startPage);
      }
      setHudVisible(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [settings.readingMode],
  );

  // Subtle RTL keyboard arrow support (no buttons!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        setSelectedAyah(null);
        setSettingsOpen(false);
        setIndexOpen(false);
        setHudVisible(false);
        return;
      }

      if (selectedAyah || settingsOpen || indexOpen) return;

      if (settings.readingMode === 'page') {
        if (e.key === 'ArrowLeft' && currentPage < TOTAL_MUSHAF_PAGES) {
          goToPage(currentPage + 1);
        } else if (e.key === 'ArrowRight' && currentPage > 1) {
          goToPage(currentPage - 1);
        }
      } else {
        if (e.key === 'ArrowLeft' && currentSurahNumber < 114) {
          goToSurah(currentSurahNumber + 1);
        } else if (e.key === 'ArrowRight' && currentSurahNumber > 1) {
          goToSurah(currentSurahNumber - 1);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    currentPage,
    currentSurahNumber,
    settings.readingMode,
    selectedAyah,
    settingsOpen,
    indexOpen,
    goToPage,
    goToSurah,
  ]);

  const currentSurahMeta = getSurahMeta(currentSurahNumber);
  const currentSurahName =
    currentPageAyahs[0]?.surah?.name?.replace(/^سُورَةُ\s*/u, '').trim() ??
    currentSurahMeta?.name ??
    '';
  const currentJuz = currentPageAyahs[0]?.juz ?? currentSurahMeta?.juz ?? 1;
  const selectedBookmark = selectedAyah
    ? bookmarks.find((b) => b.ayahNumber === selectedAyah.number)
    : undefined;

  return (
    <div
      className="min-h-screen flex flex-col relative"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-ink)' }}
    >
      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}

      {/* Hidden Audio Element */}
      <audio
        ref={audioRef}
        preload="none"
        onEnded={handleNextAudioAyah}
        onPause={() => setIsAudioPlaying(false)}
        onPlay={() => setIsAudioPlaying(true)}
      />

      {/* Full-Screen Immersive Reading Canvas (Zero permanent chrome!) */}
      <main className="flex-1 w-full flex flex-col justify-center">
        {settings.readingMode === 'page' ? (
          <MushafSlidePager
            currentPage={currentPage}
            pagesData={pagesData}
            loadingCurrent={loading}
            errorCurrent={error}
            onRetry={() => setReloadToken((n) => n + 1)}
            onPageChange={(page) => setCurrentPage(page)}
            onTapPage={() => setHudVisible((v) => !v)}
            fontSize={settings.fontSize}
            selectedAyahNumber={selectedAyah?.number ?? null}
            playingAyahNumber={playingAyah?.number ?? null}
            bookmarks={bookmarks}
            savedBookmarkPage={savedBookmark?.page ?? null}
            onSelectAyah={(ayah) => setSelectedAyah(ayah)}
            tafsirMaps={tafsirMaps}
            showInlineTafsir={settings.showInlineTranslation}
          />
        ) : (
          <div
            className="w-full px-2 sm:px-5 py-3 sm:py-5 cursor-pointer"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest('button, a, input, select, textarea')) return;
              setHudVisible((v) => !v);
            }}
          >
            {loading ? (
              <div
                className="mushaf-sheet mx-auto w-full max-w-[820px] min-h-[calc(100svh-2rem)] rounded-sm border flex flex-col items-center justify-center gap-3"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <Loader2
                  className="w-6 h-6 animate-spin"
                  style={{ color: 'var(--accent-primary)' }}
                />
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  جارٍ تحميل السورة...
                </p>
              </div>
            ) : error ? (
              <div
                className="mushaf-sheet mx-auto w-full max-w-[820px] min-h-[420px] rounded-sm border flex flex-col items-center justify-center gap-4 px-6 text-center"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  {error}
                </p>
                <button
                  type="button"
                  onClick={() => setReloadToken((n) => n + 1)}
                  className="px-5 py-2 text-sm font-medium rounded-sm cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-on-primary)',
                  }}
                >
                  إعادة المحاولة
                </button>
              </div>
            ) : surahData ? (
              <SurahListView
                surahNumber={currentSurahNumber}
                surahName={surahData.name}
                revelationType={surahData.revelationType}
                ayahCount={surahData.numberOfAyahs}
                ayahs={surahData.ayahs}
                fontSize={settings.fontSize}
                selectedAyahNumber={selectedAyah?.number ?? null}
                playingAyahNumber={playingAyah?.number ?? null}
                isAudioPlaying={isAudioPlaying}
                bookmarks={bookmarks}
                onSelectAyah={(ayah) => setSelectedAyah(ayah)}
                onPlayAyah={handlePlayToggleAyah}
                onToggleBookmark={(ayah) => handleToggleAyahBookmark(ayah)}
              />
            ) : null}
          </div>
        )}
      </main>

      {/* Hidden-until-tap Bottom Icon Bar & Quiet Top Strip */}
      <BottomHud
        visible={hudVisible}
        currentPage={currentPage}
        currentSurahName={currentSurahName}
        currentJuz={currentJuz}
        savedBookmark={savedBookmark}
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

      <AyahSheet
        ayah={selectedAyah}
        bookmark={selectedBookmark}
        isPlaying={Boolean(
          selectedAyah && playingAyah?.number === selectedAyah.number && isAudioPlaying,
        )}
        onClose={() => setSelectedAyah(null)}
        onPlayToggle={handlePlayToggleAyah}
        onToggleBookmark={handleToggleAyahBookmark}
        onUpdateBookmarkNote={handleUpdateBookmarkNote}
      />

      <SettingsModal
        isOpen={settingsOpen}
        settings={settings}
        onUpdate={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
        onClose={() => setSettingsOpen(false)}
      />

      {playingAyah && (
        <AudioBar
          ayah={playingAyah}
          reciterId={settings.reciterId}
          isPlaying={isAudioPlaying}
          liftForHud={hudVisible}
          onTogglePlay={() => handlePlayToggleAyah(playingAyah)}
          onPrevAyah={handlePrevAudioAyah}
          onNextAyah={handleNextAudioAyah}
          onClose={handleCloseAudio}
        />
      )}
    </div>
  );
}
