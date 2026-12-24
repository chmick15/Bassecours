import * as alphaTab from '@coderline/alphatab';
import {
  FileDown,
  FolderPlus,
  Loader2,
  Mic,
  Moon,
  Music2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  SkipBack,
  SlidersHorizontal,
  Square,
  Sun,
  Timer,
  Upload,
  Volume2,
  VolumeX,
  Youtube,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BassTunerStrip, LiveNoteMatchStatus } from './components/BassTunerStrip';
import { GalluAvatar, galluMascot, GalluTip, GalluTourModal } from './components/GalluGuide';
import { HomeView } from './components/HomeView';
import { BatchImportReport, LibraryBrowserView } from './components/LibraryBrowserView';
import {
  ActiveBeatSnapshot,
  PracticeKaraokeHud,
  SpeedTrainerConfig,
} from './components/PracticeKaraokeHud';
import { SaveToLibraryModal } from './components/SaveToLibraryModal';
import { SongsterrHarModal } from './components/SongsterrHarModal';
import { TrackMixerPanel } from './components/TrackMixerPanel';
import { LiveLyricsBar } from './components/LiveLyricsBar';
import {
  extractScoreLyricsLayout,
  RenderedSystemLayout,
  ScoreLyricsOverlay,
} from './components/ScoreLyricsOverlay';
import {
  YouTubeMasterTickPayload,
  YouTubeReadinessStatus,
  YouTubeSyncController,
  YouTubeSyncPanel,
} from './components/YouTubeSyncPanel';
import {
  ActiveCourseExerciseContext,
  COURSE_HAR_SONGS,
} from './features/pedagogy/courseModel';
import {
  addMeasuredPracticeTime,
  CourseProgressState,
  loadCourseProgress,
  saveCourseProgress,
} from './features/pedagogy/courseProgressStore';
import { ParcoursView } from './features/pedagogy/ParcoursView';
import {
  buildOpenStringAlphaTexFromScore,
  GLOBAL_OPEN_STRING_DRILLS,
  OPEN_STRING_OPTIONS,
  OpenStringNum,
} from './features/pedagogy/alphaTexPedagogy';
import {
  extractRhythmBarsFromScore,
  RhythmComposerLab,
} from './features/pedagogy/RhythmComposerLab';
import {
  installAudioMasteringHook,
  MasteringPreset,
  setMasteringPreset,
} from './lib/audioMastering';
import {
  CountInHandle,
  loadMetronomeConfig,
  MetronomeConfig,
  playMetronomeClick,
  preloadMetronomeAudio,
  saveMetronomeConfig,
  scheduleCountIn,
} from './lib/customMetronome';
import {
  buildPreviewMidiFile,
  findMasterBarForTick,
  isLoopWrapDetected,
  resolveMetronomeSlot,
} from './engines/alphatab/playerHelpers';
import {
  applyAdaptationsToScore,
  buildInitialAdaptations,
  getTracksForPracticeMode,
  InstrumentPracticeMode,
  TrackAdaptationConfig,
} from './lib/instrumentAdapter';
import {
  buildLearnerPlayabilityProfile,
  computeSongPlayability,
  getPlayabilityTone,
} from './lib/songPlayability';
import {
  base64ToUint8,
  deleteLibraryFolder,
  deleteLibrarySong,
  deleteLibrarySongsBatch,
  findDuplicateSong,
  initializeAndLoadLibrary,
  LibraryFolder,
  LibrarySong,
  parseLibraryBackupJson,
  saveLibraryBatch,
  saveLibraryFolder,
  saveLibrarySong,
  SongContentFormat,
  SongSourceType,
  uint8ToBase64,
} from './lib/libraryStore';
import { exportScoreToPdf } from './lib/pdfExporter';
import { formatTuningLabel, parseSongsterrHar } from './lib/songsterrHarParser';
import {
  buildLyricPhrases,
  buildPlaybackLyricCues,
  getLyricCues,
  hasAvailableLyrics,
  LyricPhrase,
  midiTickToScoreTick,
  scoreTickToMidiTick,
  shiftLyricCuesByTicks,
  TimedLyricCue,
} from './lib/lyricsSync';
import {
  parseBarRange,
  sliceSongsterrJsonToBars,
  SongsterrExportFile,
  songsterrJsonToMusicXml,
  SongVideoSyncPoint,
  SongYoutubeVideo,
} from './lib/songsterrJson';

interface PendingSaveDraft {
  title: string;
  artist: string;
  tempoBpm: number;
  tuningLabel: string;
  measureCount: number;
  trackCount: number;
  hasBassTrack: boolean;
  source: SongSourceType;
  fileFormat: SongContentFormat;
  fileName: string;
  songsterrSongId?: number;
  payload: string;
  songsterrJsonPayload?: string;
}

const EMPTY_SNAPSHOT: ActiveBeatSnapshot = {
  beat: null,
  nextBeat: null,
  barIndex: 0,
  totalBars: 1,
  beatInBar: 0,
  beatsPerBar: 4,
  beatProgress: 0,
  currentMs: 0,
  endMs: 0,
  tempoBpm: 92,
};

type ScoreTheme = 'light' | 'dark';
type ScoreStaffMode = 'tab' | 'both';
const SCORE_THEME_STORAGE_KEY = 'basscours.scoreTheme.v1';
const SCORE_STAFF_MODE_STORAGE_KEY = 'basscours.scoreStaffMode.v1';
const SHOW_TAB_RHYTHM_STORAGE_KEY = 'basscours.showTabRhythm.v1';
const LYRIC_OFFSET_STORAGE_KEY = 'basscours.lyricOffsetTicks.v1';

function applyScoreThemeResources(settings: alphaTab.Settings, theme: ScoreTheme): void {
  const res = settings.display.resources;
  if (theme === 'dark') {
    res.staffLineColor = new alphaTab.model.Color(88, 88, 96, 255);
    res.barSeparatorColor = new alphaTab.model.Color(138, 138, 148, 255);
    res.barNumberColor = new alphaTab.model.Color(156, 156, 166, 255);
    res.mainGlyphColor = new alphaTab.model.Color(240, 240, 244, 255);
    res.secondaryGlyphColor = new alphaTab.model.Color(168, 168, 178, 210);
    res.scoreInfoColor = new alphaTab.model.Color(226, 226, 234, 255);
  } else {
    res.staffLineColor = new alphaTab.model.Color(165, 165, 165, 255);
    res.barSeparatorColor = new alphaTab.model.Color(34, 34, 17, 255);
    res.barNumberColor = new alphaTab.model.Color(200, 0, 0, 255);
    res.mainGlyphColor = new alphaTab.model.Color(0, 0, 0, 255);
    res.secondaryGlyphColor = new alphaTab.model.Color(0, 0, 0, 102);
    res.scoreInfoColor = new alphaTab.model.Color(0, 0, 0, 255);
  }
}

function applyScoreStaffMode(
  score: alphaTab.model.Score | null,
  settings: alphaTab.Settings,
  mode: ScoreStaffMode,
  showTabRhythm: boolean
): void {
  settings.notation.rhythmMode = showTabRhythm
    ? alphaTab.TabRhythmMode.ShowWithBars
    : alphaTab.TabRhythmMode.Hidden;
  if (!score) return;
  for (const track of score.tracks) {
    for (const staff of track.staves) {
      if (staff.isPercussion) continue;
      if (staff.showTablature) {
        staff.showStandardNotation = mode === 'both';
      }
    }
  }
}

export default function App() {
  const scoreHostRef = useRef<HTMLDivElement | null>(null);
  const alphaTabHostRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<alphaTab.AlphaTabApi | null>(null);

  const scoreRef = useRef<alphaTab.model.Score | null>(null);
  const configsRef = useRef<Record<number, TrackAdaptationConfig>>({});
  const focusTrackIndexRef = useRef<number>(0);
  const visibleIndexesRef = useRef<number[]>([]);
  const librarySongsRef = useRef<LibrarySong[]>([]);
  const lastSavedSongIdRef = useRef<string | null>(null);

  const pendingScoreRenderRef = useRef<{
    score: alphaTab.model.Score;
    visible: number[];
  } | null>(null);
  const needsVisibleRerenderRef = useRef<boolean>(false);

  const [activeView, setActiveView] = useState<
    'home' | 'parcours' | 'library' | 'practice'
  >('home');
  const [tourOpen, setTourOpen] = useState(false);
  const [openingHarSongId, setOpeningHarSongId] = useState<number | null>(null);
  const [folders, setFolders] = useState<LibraryFolder[]>([]);
  const [librarySongs, setLibrarySongs] = useState<LibrarySong[]>([]);
  const [activeLibrarySongId, setActiveLibrarySongId] = useState<string | null>(null);
  const [pendingDraft, setPendingDraft] = useState<PendingSaveDraft | null>(null);

  const [scoreTitle, setScoreTitle] = useState<string>('Aucune partition chargée');
  const [scoreSubtitle, setScoreSubtitle] = useState<string>(
    'Cliquez sur Importer ou lancez un exercice'
  );
  const [tracks, setTracks] = useState<alphaTab.model.Track[]>([]);
  const [configs, setConfigs] = useState<Record<number, TrackAdaptationConfig>>({});
  const [visibleTrackIndexes, setVisibleTrackIndexes] = useState<number[]>([]);
  const [focusTrackIndex, setFocusTrackIndex] = useState<number>(0);

  const [showFretboard, setShowFretboard] = useState(true);
  const [showMixer, setShowMixer] = useState(false);
  const [showTuner, setShowTuner] = useState(false);
  const [showYoutube, setShowYoutube] = useState(false);
  const [showPlayabilityDetail, setShowPlayabilityDetail] = useState(false);
  const [measureSpacingMode, setMeasureSpacingMode] = useState<'wide' | 'normal' | 'auto'>('normal');
  const [openStringPanelOpen, setOpenStringPanelOpen] = useState(false);
  const [rhythmComposerOpen, setRhythmComposerOpen] = useState(false);
  const [globalOpenStringNum, setGlobalOpenStringNum] = useState<OpenStringNum>(4);
  const [activeOpenStringLabel, setActiveOpenStringLabel] = useState<string | null>(null);
  const savedSongBeforeOpenRef = useRef<LibrarySong | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [youtubeVideos, setYoutubeVideos] = useState<SongYoutubeVideo[]>([]);
  const [selectedYoutubeVideoId, setSelectedYoutubeVideoId] = useState<string>('');
  const [youtubeOffsetSec, setYoutubeOffsetSec] = useState<number>(0);
  const [youtubeSyncPointsMap, setYoutubeSyncPointsMap] = useState<Record<string, SongVideoSyncPoint[]>>({});
  const [synthMutedForYoutube, setSynthMutedForYoutube] = useState(false);
  const [loadingSongLabel, setLoadingSongLabel] = useState<string | null>(null);
  const [liveMatchStatus, setLiveMatchStatus] = useState<LiveNoteMatchStatus>('idle');

  const [playerReady, setPlayerReady] = useState(false);
  const [soundFontReady, setSoundFontReady] = useState(false);
  const [soundFontProgress, setSoundFontProgress] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [baseTempoBpm, setBaseTempoBpm] = useState(92);
  const [targetBpm, setTargetBpm] = useState(92);
  const [speedTrainer, setSpeedTrainer] = useState<SpeedTrainerConfig>({
    enabled: false,
    startBpm: 65,
    goalBpm: 92,
    stepBpm: 5,
    loopsPerStep: 2,
    currentLoopPass: 0,
  });
  const [masteringPreset, setMasteringPresetState] = useState<MasteringPreset>('songsterr');
  const [masterVolume, setMasterVolume] = useState(0.9);
  const lastNonZeroVolumeRef = useRef(0.9);
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [metronomeConfig, setMetronomeConfig] = useState<MetronomeConfig>(() =>
    loadMetronomeConfig()
  );
  const [countInOn, setCountInOn] = useState(false);
  const [countingIn, setCountingIn] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [hasRange, setHasRange] = useState(false);
  const [snapshot, setSnapshot] = useState<ActiveBeatSnapshot>(EMPTY_SNAPSHOT);
  const [tabSongMs, setTabSongMs] = useState<number>(0);
  const [tabSeekSeq, setTabSeekSeq] = useState<number>(0);
  const tabSongMsRef = useRef<number>(0);
  const suppressYtSeekUntilRef = useRef<number>(0);
  const lastYtSpeedAdjustAtRef = useRef<number>(0);
  const lastYtCursorSnapAtRef = useRef<number>(0);
  const ytInitialSnapDoneRef = useRef<boolean>(false);
  const ytSmoothedErrRef = useRef<number>(0);
  const [ytPlayCommandSeq, setYtPlayCommandSeq] = useState<number>(0);
  const ytControllerRef = useRef<YouTubeSyncController | null>(null);
  const [youtubeReadyStatus, setYoutubeReadyStatus] = useState<YouTubeReadinessStatus>({
    ready: true,
    buffering: false,
    playing: false,
    hasVideo: false,
    error: '',
  });
  const [showLyrics, setShowLyrics] = useState<boolean>(true);
  const [hasLyrics, setHasLyrics] = useState<boolean>(false);
  const [lyricPhrases, setLyricPhrases] = useState<LyricPhrase[]>([]);
  const [lyricCues, setLyricCues] = useState<TimedLyricCue[]>([]);
  const lyricCuesRef = useRef<TimedLyricCue[]>([]);
  lyricCuesRef.current = lyricCues;
  const [lyricOffsetsBySong, setLyricOffsetsBySong] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(LYRIC_OFFSET_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
    } catch {
      return {};
    }
  });
  const lyricOffsetsBySongRef = useRef<Record<string, number>>(lyricOffsetsBySong);
  lyricOffsetsBySongRef.current = lyricOffsetsBySong;
  const [activeLyricSongKey, setActiveLyricSongKey] = useState<string>('');
  const activeLyricSongKeyRef = useRef<string>(activeLyricSongKey);
  activeLyricSongKeyRef.current = activeLyricSongKey;
  const [lyricsSystems, setLyricsSystems] = useState<RenderedSystemLayout[]>([]);
  const [currentTick, setCurrentTick] = useState<number>(0);
  const [scoreTheme, setScoreTheme] = useState<ScoreTheme>(() => {
    try {
      const saved = localStorage.getItem(SCORE_THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
      return 'dark';
    } catch {
      return 'dark';
    }
  });
  const scoreThemeRef = useRef<ScoreTheme>(scoreTheme);
  scoreThemeRef.current = scoreTheme;
  const [scoreStaffMode, setScoreStaffMode] = useState<ScoreStaffMode>(() => {
    try {
      const saved = localStorage.getItem(SCORE_STAFF_MODE_STORAGE_KEY);
      if (saved === 'tab' || saved === 'both') return saved;
      return 'tab';
    } catch {
      return 'tab';
    }
  });
  const scoreStaffModeRef = useRef<ScoreStaffMode>(scoreStaffMode);
  scoreStaffModeRef.current = scoreStaffMode;
  const [showTabRhythm, setShowTabRhythm] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(SHOW_TAB_RHYTHM_STORAGE_KEY);
      if (saved === '0' || saved === 'false') return false;
      return true;
    } catch {
      return true;
    }
  });
  const showTabRhythmRef = useRef<boolean>(showTabRhythm);
  showTabRhythmRef.current = showTabRhythm;
  const lastLiveTickRef = useRef<number>(-1);
  const showLyricsRef = useRef<boolean>(true);
  showLyricsRef.current = showLyrics;
  const activeSongJsonRef = useRef<SongsterrExportFile | null>(null);
  const synthMutedForYoutubeRef = useRef<boolean>(false);
  synthMutedForYoutubeRef.current = synthMutedForYoutube;
  const masterVolumeRef = useRef<number>(0.9);
  masterVolumeRef.current = masterVolume;
  // Block Play ONLY until the YouTube iframe player initializes (never lock on transient paused buffering!)
  const youtubeBlockingPlay =
    showYoutube &&
    isOnline &&
    Boolean(selectedYoutubeVideoId) &&
    !youtubeReadyStatus.error &&
    !youtubeReadyStatus.ready;
  const [practiceMode, setPracticeMode] = useState<InstrumentPracticeMode>('bass');
  const [scoreZoom, setScoreZoom] = useState<number>(1);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [harModalOpen, setHarModalOpen] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [batchReport, setBatchReport] = useState<BatchImportReport | null>(null);

  const [courseProgress, setCourseProgress] = useState<CourseProgressState>(() =>
    loadCourseProgress()
  );
  const [activeExercise, setActiveExercise] = useState<ActiveCourseExerciseContext | null>(
    null
  );
  const [resumeTriggerNonce, setResumeTriggerNonce] = useState(0);

  // Lifted live stopwatch so time stays visible & running inside the integrated Exercise player
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const timerStartMsRef = useRef<number | null>(null);
  const timerSessionIdRef = useRef<string>('S01-A1');

  useEffect(() => {
    saveCourseProgress(courseProgress);
  }, [courseProgress]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      if (timerStartMsRef.current !== null) {
        setElapsedSeconds(Math.floor((Date.now() - timerStartMsRef.current) / 1000));
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const handleToggleTimer = useCallback((sessionId: string) => {
    if (timerStartMsRef.current !== null) {
      const secs = Math.floor((Date.now() - timerStartMsRef.current) / 1000);
      const targetSid = timerSessionIdRef.current;
      timerStartMsRef.current = null;
      setTimerRunning(false);
      setElapsedSeconds(0);
      if (secs >= 1) {
        setCourseProgress((prev) => addMeasuredPracticeTime(prev, targetSid, secs));
      }
    } else {
      timerSessionIdRef.current = sessionId;
      timerStartMsRef.current = Date.now();
      setElapsedSeconds(0);
      setTimerRunning(true);
    }
  }, []);

  const handleResetTimer = useCallback(() => {
    timerStartMsRef.current = null;
    setTimerRunning(false);
    setElapsedSeconds(0);
  }, []);

  const handleCourseProgressChange = useCallback(
    (updater: (prev: CourseProgressState) => CourseProgressState) => {
      setCourseProgress((prev) => updater(prev));
    },
    []
  );

  const baseTempoBpmRef = useRef(baseTempoBpm);
  const targetBpmRef = useRef(targetBpm);
  const speedTrainerRef = useRef(speedTrainer);
  const practiceModeRef = useRef(practiceMode);
  const metronomeOnRef = useRef(metronomeOn);
  const metronomeConfigRef = useRef(metronomeConfig);
  const lastMetronomeSlotRef = useRef<string | null>(null);
  const countInHandleRef = useRef<CountInHandle | null>(null);
  const prevLoopTickRef = useRef<number | null>(null);
  const lastManualSeekAtRef = useRef<number>(0);
  const lastSnapshotCommitRef = useRef<{
    barIndex: number;
    beatInBar: number;
    beatsPerBar: number;
    totalBars: number;
    tempoBpm: number;
    msBucket: number;
    endMs: number;
  }>({
    barIndex: -1,
    beatInBar: -1,
    beatsPerBar: 4,
    totalBars: 1,
    tempoBpm: 92,
    msBucket: -1,
    endMs: -1,
  });
  const midiReloadTimerRef = useRef<number | null>(null);
  const pendingMidiRestoreRef = useRef<{
    wasPlaying: boolean;
    savedTick: number;
    savedRange: alphaTab.synth.PlaybackRange | null;
    savedLooping: boolean;
  } | null>(null);

  useEffect(() => {
    baseTempoBpmRef.current = baseTempoBpm;
  }, [baseTempoBpm]);

  useEffect(() => {
    targetBpmRef.current = targetBpm;
  }, [targetBpm]);

  useEffect(() => {
    speedTrainerRef.current = speedTrainer;
  }, [speedTrainer]);

  useEffect(() => {
    practiceModeRef.current = practiceMode;
  }, [practiceMode]);

  useEffect(() => {
    metronomeOnRef.current = metronomeOn;
    if (!metronomeOn) {
      lastMetronomeSlotRef.current = null;
    }
  }, [metronomeOn]);

  useEffect(() => {
    metronomeConfigRef.current = metronomeConfig;
  }, [metronomeConfig]);

  useEffect(() => {
    librarySongsRef.current = librarySongs;
  }, [librarySongs]);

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

  const extractYoutubeVideosFromSong = useCallback((song: LibrarySong): SongYoutubeVideo[] => {
    if (Array.isArray(song.youtubeVideos) && song.youtubeVideos.length > 0) {
      return song.youtubeVideos;
    }
    if (song.songsterrJsonPayload) {
      try {
        const parsed = JSON.parse(song.songsterrJsonPayload) as {
          song?: { videos?: SongYoutubeVideo[] };
        };
        if (Array.isArray(parsed?.song?.videos) && parsed.song.videos.length > 0) {
          return parsed.song.videos.filter(
            (v): v is SongYoutubeVideo => Boolean(v && typeof v.videoId === 'string')
          );
        }
      } catch {
        // Ignore malformed optional JSON
      }
    }
    return [];
  }, []);

  const applyYoutubeContext = useCallback(
    (
      videos: SongYoutubeVideo[],
      opts?: {
        selectedVideoId?: string;
        offsetSec?: number;
        offsetByVideoId?: Record<string, number>;
        syncPointsMap?: Record<string, SongVideoSyncPoint[]>;
        autoOpen?: boolean;
      }
    ) => {
      ytInitialSnapDoneRef.current = false;
      ytSmoothedErrRef.current = 0;
      setYoutubeVideos(videos);
      const initVideoId =
        opts?.selectedVideoId && videos.some((v) => v.videoId === opts.selectedVideoId)
          ? opts.selectedVideoId
          : videos[0]?.videoId ?? '';
      setSelectedYoutubeVideoId(initVideoId);
      const perVideoOffset =
        initVideoId && typeof opts?.offsetByVideoId?.[initVideoId] === 'number'
          ? opts.offsetByVideoId[initVideoId]
          : typeof opts?.offsetSec === 'number'
          ? opts.offsetSec
          : 0;
      setYoutubeOffsetSec(perVideoOffset);
      const seededSyncMap: Record<string, SongVideoSyncPoint[]> = {
        ...(opts?.syncPointsMap ?? {}),
      };
      for (const v of videos) {
        if (!seededSyncMap[v.videoId] && v.syncPoints?.length) {
          seededSyncMap[v.videoId] = v.syncPoints;
        }
      }
      setYoutubeSyncPointsMap(seededSyncMap);
      if (opts?.autoOpen !== false) {
        const shouldAutoOpen = videos.length > 0 && isOnline;
        setSynthMutedForYoutube(shouldAutoOpen);
        if (apiRef.current) {
          apiRef.current.masterVolume = shouldAutoOpen ? 0 : masterVolume;
        }
        setShowYoutube(shouldAutoOpen);
      }
    },
    [isOnline, masterVolume]
  );

  const loadAdaptedScore = useCallback(
    (rawScore: alphaTab.model.Score, sourceHint?: string): alphaTab.model.Score | null => {
      const api = apiRef.current;
      if (!api) return null;

      const initialConfigs = buildInitialAdaptations(rawScore);
      const selection = getTracksForPracticeMode(rawScore, initialConfigs, practiceModeRef.current);
      if (selection.resolvedMode === 'guitar') {
        for (const t of rawScore.tracks) {
          if (initialConfigs[t.index]?.role === 'guitar') {
            initialConfigs[t.index].displayMode = 'both';
          }
        }
      }
      applyAdaptationsToScore(rawScore, initialConfigs, api.settings);
      applyScoreStaffMode(rawScore, api.settings, scoreStaffModeRef.current, showTabRhythmRef.current);

      const { visible, focus, resolvedMode } = selection;

      scoreRef.current = rawScore;
      configsRef.current = initialConfigs;
      visibleIndexesRef.current = visible;
      focusTrackIndexRef.current = focus;
      practiceModeRef.current = resolvedMode;

      const songKey =
        activeSongJsonRef.current?.song?.songId !== undefined
          ? `songsterr:${activeSongJsonRef.current.song.songId}`
          : (rawScore.title?.trim() || sourceHint || 'untitled').toLowerCase();
      activeLyricSongKeyRef.current = songKey;
      setActiveLyricSongKey(songKey);
      const savedOffset = lyricOffsetsBySongRef.current[songKey] ?? 0;

      const extractedCues = getLyricCues(rawScore, activeSongJsonRef.current);
      const shiftedCues =
        savedOffset !== 0
          ? shiftLyricCuesByTicks(extractedCues, rawScore, savedOffset)
          : extractedCues;
      const lyricsAvailable =
        extractedCues.length > 0 || hasAvailableLyrics(rawScore, activeSongJsonRef.current);
      lyricCuesRef.current = extractedCues;
      setLyricCues(extractedCues);
      const playbackCues = buildPlaybackLyricCues(shiftedCues, rawScore, api.tickCache);
      setLyricPhrases(buildLyricPhrases(playbackCues, rawScore));
      if (!lyricsAvailable) {
        setLyricsSystems([]);
      }
      lastLiveTickRef.current = 0;
      setCurrentTick(0);
      setHasLyrics(lyricsAvailable);
      // Reserve clean vertical room below every TAB system row for Songsterr-style lyrics
      api.settings.display.systemPaddingBottom = showLyricsRef.current && lyricsAvailable ? 34 : 12;
      api.settings.display.lastSystemPaddingBottom = showLyricsRef.current && lyricsAvailable ? 42 : 16;
      api.updateSettings();

      setConfigs(initialConfigs);
      setTracks([...rawScore.tracks]);
      setVisibleTrackIndexes(visible);
      setFocusTrackIndex(focus);
      setPracticeMode(resolvedMode);

      const title = rawScore.title?.trim() || sourceHint || 'Partition sans titre';
      const artist = rawScore.artist?.trim() || '';
      setScoreTitle(title);
      setScoreSubtitle(
        [artist, `${rawScore.tracks.length} piste(s)`, `${rawScore.masterBars.length} mesures`]
          .filter(Boolean)
          .join(' · ')
      );
      setError('');
      setIsPlaying(false);
      setHasRange(false);
      setIsLooping(false);

      const firstBeat =
        rawScore.tracks[focus]?.staves[0]?.bars[0]?.voices[0]?.beats.find((b) => !b.isRest) ??
        rawScore.tracks[focus]?.staves[0]?.bars[0]?.voices[0]?.beats[0] ??
        null;

      const songTempo = Math.max(30, Math.round(rawScore.tempo || 120));
      baseTempoBpmRef.current = songTempo;
      targetBpmRef.current = songTempo;
      setBaseTempoBpm(songTempo);
      setTargetBpm(songTempo);
      setSpeedTrainer((prev) => ({
        ...prev,
        enabled: false,
        startBpm: Math.max(35, Math.round(songTempo * 0.7)),
        goalBpm: songTempo,
        currentLoopPass: 0,
      }));
      prevLoopTickRef.current = null;
      lastMetronomeSlotRef.current = null;
      countInHandleRef.current?.cancel();
      countInHandleRef.current = null;
      setCountingIn(false);
      if (midiReloadTimerRef.current !== null) {
        window.clearTimeout(midiReloadTimerRef.current);
        midiReloadTimerRef.current = null;
      }
      pendingMidiRestoreRef.current = null;
      lastSnapshotCommitRef.current = {
        barIndex: -1,
        beatInBar: -1,
        beatsPerBar: rawScore.masterBars[0]?.timeSignatureNumerator || 4,
        totalBars: rawScore.masterBars.length,
        tempoBpm: songTempo,
        msBucket: -1,
        endMs: -1,
      };

      setSnapshot({
        beat: firstBeat,
        nextBeat: firstBeat?.nextBeat ?? null,
        barIndex: 0,
        totalBars: rawScore.masterBars.length,
        beatInBar: 0,
        beatsPerBar: rawScore.masterBars[0]?.timeSignatureNumerator || 4,
        beatProgress: 0,
        currentMs: 0,
        endMs: 0,
        tempoBpm: songTempo,
      });
      setTabSongMs(0);

      api.playbackSpeed = 1;
      api.playbackRange = null;
      api.isLooping = false;

      // Critical anti-silent-exercise guard: clear any previous song's mute/solo channel state
      try {
        api.player?.resetChannelStates();
      } catch {
        // Ignore if player not ready yet
      }

      // Critical anti-blank-score guard: never call api.renderScore() into a hidden (0px) container!
      const hostWidth = scoreHostRef.current?.clientWidth ?? 0;
      if (hostWidth < 120) {
        pendingScoreRenderRef.current = { score: rawScore, visible };
        needsVisibleRerenderRef.current = true;
      } else {
        pendingScoreRenderRef.current = null;
        needsVisibleRerenderRef.current = false;
        api.renderScore(rawScore, visible);
      }
      return rawScore;
    },
    []
  );

  const handleOpenCourseExercise = useCallback(
    async (ctx: ActiveCourseExerciseContext, initialBpm?: number) => {
      const api = apiRef.current;
      if (!api) return;
      try {
        let parsedScore: alphaTab.model.Score | null = null;
        let isMultiTrack = false;

        // Upgrade lesson excerpts to a LONGER real multi-track band slice (8–16 bars)
        // sourced directly from the user's own imported library (or any available HAR pack).
        const range = parseBarRange(ctx.barRange);
        if (
          ctx.sourceSongId &&
          range &&
          ctx.stageRole !== 'play_along' &&
          ctx.stageRole !== 'base'
        ) {
          const resolvedSourceSongId =
            ctx.sourceSongId === 14 ? 531236 : ctx.sourceSongId;
          try {
            let sourceSongJson: ReturnType<typeof JSON.parse> | null = null;
            const libMatch = librarySongsRef.current.find(
              (s) => !s.deletedAt && s.songsterrSongId === resolvedSourceSongId && s.songsterrJsonPayload
            );
            if (libMatch?.songsterrJsonPayload) {
              sourceSongJson = JSON.parse(libMatch.songsterrJsonPayload);
            }

            if (sourceSongJson) {
              // Expand short 2-4 bar excerpts into a full musical phrase (min 8 bars, up to 16 bars)
              const reqLen = Math.max(1, range.endBar - range.startBar + 1);
              const targetLen = Math.min(16, Math.max(8, reqLen));
              const expandedEndBar = range.startBar + targetLen - 1;
              const sliced = sliceSongsterrJsonToBars(
                sourceSongJson,
                range.startBar,
                expandedEndBar,
                8
              );
              if (sliced) {
                const xml = songsterrJsonToMusicXml(sliced);
                const xmlBytes = new TextEncoder().encode(xml);
                parsedScore = alphaTab.importer.ScoreLoader.loadScoreFromBytes(
                  xmlBytes,
                  api.settings
                );
                isMultiTrack = (parsedScore?.tracks.length ?? 0) > 1;
              }
            }
          } catch {
            // Fall back seamlessly to standalone alphaTex exercise below
            parsedScore = null;
          } finally {
            setLoadingSongLabel(null);
          }
        }

        if (!parsedScore) {
          const importer = new alphaTab.importer.AlphaTexImporter();
          importer.initFromString(ctx.alphaTex, api.settings);
          parsedScore = importer.readScore();
        }

        practiceModeRef.current = 'bass';
        const adapted = loadAdaptedScore(parsedScore, `${ctx.sessionId} — ${ctx.exerciseName}`);
        if (!adapted) return;

        // Avoid keeping an unrelated full-song YouTube video running over a lesson exercise
        if (ctx.stageRole !== 'play_along') {
          setShowYoutube(false);
        }

        // Critical anti-silent-exercise fix: always restore synth volume & clear YouTube mute!
        setSynthMutedForYoutube(false);
        const restoredVol = masterVolume > 0.01 ? masterVolume : lastNonZeroVolumeRef.current || 0.9;
        api.masterVolume = restoredVol;
        try {
          api.player?.resetChannelStates();
        } catch {
          // Ignore if player not initialized yet
        }

        // Auto-loop exercise excerpts so the player can repeat smoothly
        setIsLooping(true);
        api.isLooping = true;

        // Auto-apply a progressive band mix matched to the lesson stage (or ensure single-track is unmuted!)
        const nextConfigs: Record<number, TrackAdaptationConfig> = { ...configsRef.current };
        if (isMultiTrack) {
          const stageMode =
            ctx.stageRole === 'base'
              ? 'bass_only'
              : ctx.stageRole === 'build'
              ? 'bass_drums'
              : ctx.stageRole === 'section'
              ? 'bass_harmony'
              : 'full_band';
          let hasDrums = false;
          for (const tr of adapted.tracks) {
            const c = nextConfigs[tr.index];
            if (!c) continue;
            if (c.role === 'drums') hasDrums = true;
            const keepOn =
              stageMode === 'bass_only'
                ? c.role === 'bass'
                : stageMode === 'bass_drums'
                ? c.role === 'bass' || c.role === 'drums'
                : stageMode === 'bass_harmony'
                ? c.role === 'bass' ||
                  c.role === 'drums' ||
                  c.role === 'guitar' ||
                  c.role === 'piano_lh' ||
                  c.role === 'piano_rh'
                : true;
            const shouldMute = !keepOn;
            nextConfigs[tr.index] = { ...c, muted: shouldMute, solo: false, volume: Math.max(0.7, c.volume || 1) };
          }
          configsRef.current = nextConfigs;
          setConfigs(nextConfigs);

          const mixLabel =
            stageMode === 'bass_only'
              ? 'Basse seule'
              : stageMode === 'bass_drums'
              ? hasDrums
                ? 'Basse + Batterie'
                : 'Basse seule'
              : stageMode === 'bass_harmony'
              ? 'Basse + Batterie + Harmonie'
              : `Tout le groupe (${adapted.tracks.length} pistes)`;
          setNotice(
            `Extrait long multi-pistes (${mixLabel}) · Boucle active · Ajoutez ou coupez chaque instrument ci-dessus.`
          );
        } else {
          for (const tr of adapted.tracks) {
            const c = nextConfigs[tr.index];
            if (!c) continue;
            nextConfigs[tr.index] = { ...c, muted: false, solo: false, volume: 1 };
          }
          configsRef.current = nextConfigs;
          setConfigs(nextConfigs);
          setNotice('Exercice autonome actif (sans musique requise) · Boucle active · Paliers BPM prêts.');
        }

        const chosenBpm = initialBpm ?? ctx.activeBpm;
        if (typeof chosenBpm === 'number' && Number.isFinite(chosenBpm)) {
          const clamped = Math.max(30, Math.min(240, Math.round(chosenBpm)));
          targetBpmRef.current = clamped;
          setTargetBpm(clamped);
          api.playbackSpeed = clamped / Math.max(1, baseTempoBpmRef.current);
        }

        // Queue mix, BPM, and loop restoration so api.midiLoaded ALWAYS applies them cleanly
        // even when alphaTab's render was deferred while the score container was hidden!
        pendingMidiRestoreRef.current = {
          wasPlaying: false,
          savedTick: 0,
          savedRange: null,
          savedLooping: true,
        };

        // Apply immediately as well in case MIDI is already loaded
        for (const tr of adapted.tracks) {
          const c = configsRef.current[tr.index];
          if (!c) continue;
          api.changeTrackVolume([tr], c.volume);
          api.changeTrackMute([tr], c.muted);
          api.changeTrackSolo([tr], false);
        }

        // Auto-enable 1-bar countdown for every lesson exercise so the player starts ready
        setCountInOn(true);
        preloadMetronomeAudio();
        api.countInVolume = 0;

        setActiveLibrarySongId(null);
        setPendingDraft(null);
        setActiveExercise(ctx);
        // Stay right inside Parcours! Integrated 2-column exercise player opens in place.
        setActiveView('parcours');
        setError('');
        // Queue a guaranteed visible render once the flex/grid container widens > 0px
        needsVisibleRerenderRef.current = true;
        if (!pendingScoreRenderRef.current) {
          pendingScoreRenderRef.current = {
            score: adapted,
            visible: visibleIndexesRef.current,
          };
        }
      } catch (err) {
        setLoadingSongLabel(null);
        setError(
          err instanceof Error
            ? `Impossible de charger cet exercice : ${err.message}`
            : 'Impossible de charger cet exercice.'
        );
      }
    },
    [loadAdaptedScore, masterVolume]
  );

  const handleExitCourseExercise = useCallback(() => {
    cancelActiveCountIn();
    lastMetronomeSlotRef.current = null;
    apiRef.current?.stop();
    setIsPlaying(false);
    setActiveExercise(null);
  }, [cancelActiveCountIn]);

  const loadScoreFromBytes = useCallback(
    async (
      fileName: string,
      bytes: Uint8Array,
      sourceHint?: string,
      options?: {
        source?: SongSourceType;
        librarySongId?: string | null;
        songsterrSongId?: number;
        fileFormat?: SongContentFormat;
        songsterrJson?: SongsterrExportFile | null;
      }
    ) => {
      const api = apiRef.current;
      if (!api) return;
      setError('');
      setNotice('');

      try {
        const lower = fileName.toLowerCase();
        const explicitFmt = options?.fileFormat;
        let parsedScore: alphaTab.model.Score;
        let fileFormat: SongContentFormat = explicitFmt ?? 'binary-base64';
        let payload = '';
        let songsterrJsonPayload: string | undefined;
        let parsedSongJson: SongsterrExportFile | null = options?.songsterrJson ?? null;
        let detectedSongsterrId = options?.songsterrSongId;

        if (explicitFmt === 'musicxml') {
          parsedScore = alphaTab.importer.ScoreLoader.loadScoreFromBytes(bytes, api.settings);
          fileFormat = 'musicxml';
          payload = new TextDecoder().decode(bytes);
        } else if (explicitFmt === 'alphatex') {
          const tex = new TextDecoder().decode(bytes);
          const importer = new alphaTab.importer.AlphaTexImporter();
          importer.initFromString(tex, api.settings);
          parsedScore = importer.readScore();
          fileFormat = 'alphatex';
          payload = tex;
        } else if (explicitFmt === 'binary-base64') {
          parsedScore = alphaTab.importer.ScoreLoader.loadScoreFromBytes(bytes, api.settings);
          fileFormat = 'binary-base64';
          payload = uint8ToBase64(bytes);
        } else if (lower.endsWith('.har') || lower.endsWith('.txt')) {
          const rawText = new TextDecoder().decode(bytes);
          const candidates = parseSongsterrHar(rawText, fileName);
          const first = candidates[0];
          const xmlBytes = new TextEncoder().encode(first.musicXml);
          parsedScore = alphaTab.importer.ScoreLoader.loadScoreFromBytes(xmlBytes, api.settings);
          fileFormat = 'musicxml';
          payload = first.musicXml;
          songsterrJsonPayload = JSON.stringify(first.songJson, null, 2);
          parsedSongJson = first.songJson;
          detectedSongsterrId = first.songId;
        } else if (lower.endsWith('.json')) {
          const rawText = new TextDecoder().decode(bytes);
          const raw = JSON.parse(rawText);
          if (raw?.log?.entries) {
            const candidates = parseSongsterrHar(rawText, fileName);
            const first = candidates[0];
            const xmlBytes = new TextEncoder().encode(first.musicXml);
            parsedScore = alphaTab.importer.ScoreLoader.loadScoreFromBytes(xmlBytes, api.settings);
            fileFormat = 'musicxml';
            payload = first.musicXml;
            songsterrJsonPayload = JSON.stringify(first.songJson, null, 2);
            parsedSongJson = first.songJson;
            detectedSongsterrId = first.songId;
          } else {
            const xml = songsterrJsonToMusicXml(raw);
            const xmlBytes = new TextEncoder().encode(xml);
            parsedScore = alphaTab.importer.ScoreLoader.loadScoreFromBytes(xmlBytes, api.settings);
            fileFormat = 'musicxml';
            payload = xml;
            songsterrJsonPayload = rawText;
            parsedSongJson = raw as SongsterrExportFile;
            if (typeof raw?.songId === 'number') {
              detectedSongsterrId = raw.songId;
            }
          }
        } else if (lower.endsWith('.atx')) {
          const tex = new TextDecoder().decode(bytes);
          const importer = new alphaTab.importer.AlphaTexImporter();
          importer.initFromString(tex, api.settings);
          parsedScore = importer.readScore();
          fileFormat = 'alphatex';
          payload = tex;
        } else if (lower.endsWith('.musicxml') || lower.endsWith('.xml')) {
          parsedScore = alphaTab.importer.ScoreLoader.loadScoreFromBytes(bytes, api.settings);
          fileFormat = 'musicxml';
          payload = new TextDecoder().decode(bytes);
        } else {
          parsedScore = alphaTab.importer.ScoreLoader.loadScoreFromBytes(bytes, api.settings);
          fileFormat = 'binary-base64';
          payload = uint8ToBase64(bytes);
        }

        activeSongJsonRef.current = parsedSongJson;
        if (parsedSongJson?.song?.videos?.length) {
          const jsonVids = parsedSongJson.song.videos.filter(
            (v): v is SongYoutubeVideo => Boolean(v && typeof v.videoId === 'string')
          );
          const jsonSyncMap: Record<string, SongVideoSyncPoint[]> = {
            ...((parsedSongJson.song as { videoSyncPoints?: Record<string, SongVideoSyncPoint[]> }).videoSyncPoints ?? {}),
          };
          applyYoutubeContext(jsonVids, { syncPointsMap: jsonSyncMap });
        } else if (!options?.librarySongId) {
          applyYoutubeContext([]);
        }
        const adapted = loadAdaptedScore(parsedScore, sourceHint ?? fileName);
        if (!adapted) return;
        setActiveExercise(null);

        if (options?.librarySongId) {
          setActiveLibrarySongId(options.librarySongId);
          setPendingDraft(null);
          return;
        }

        const resolvedTitle =
          adapted.title?.trim() || sourceHint || fileName.replace(/\.[^.]+$/, '');
        const resolvedArtist = adapted.artist?.trim() || 'Artiste inconnu';

        const duplicate = findDuplicateSong(librarySongsRef.current, {
          title: resolvedTitle,
          artist: resolvedArtist,
          songsterrSongId: detectedSongsterrId,
          payload,
        });

        if (duplicate) {
          setActiveLibrarySongId(duplicate.id);
          setPendingDraft(null);
          setNotice(
            `« ${duplicate.title} — ${duplicate.artist} » est déjà enregistré dans votre bibliothèque. Aucun doublon créé.`
          );
          return;
        }

        setActiveLibrarySongId(null);
        const cfgs = configsRef.current;
        const bassTrack = adapted.tracks.find((t) => cfgs[t.index]?.role === 'bass');
        setPendingDraft({
          title: resolvedTitle,
          artist: resolvedArtist,
          tempoBpm: adapted.tempo || 120,
          tuningLabel: formatTuningLabel(bassTrack?.staves[0]?.tuning),
          measureCount: adapted.masterBars.length,
          trackCount: adapted.tracks.length,
          hasBassTrack: Boolean(bassTrack),
          source: options?.source ?? 'local',
          fileFormat,
          fileName,
          songsterrSongId: detectedSongsterrId,
          payload,
          songsterrJsonPayload,
        });
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : String(cause));
      }
    },
    [applyYoutubeContext, loadAdaptedScore]
  );

  const playLibrarySong = useCallback(
    async (
      song: LibrarySong,
      targetRange?: { startBar: number; endBar: number; label?: string }
    ) => {
      const api = apiRef.current;
      if (!api) return;
      setError('');
      setNotice('');
      setActiveOpenStringLabel(null);
      cancelActiveCountIn();
      try {
        api.stop();
      } catch {
        // Ignore if nothing playing
      }
      setIsPlaying(false);
      // Immediately reflect selected song & switch view so the previous song never flashes!
      setActiveLibrarySongId(song.id);
      setScoreTitle(song.title);
      setScoreSubtitle(`${song.artist} · Chargement de la partition…`);
      setLoadingSongLabel(`${song.title} — ${song.artist}`);
      setActiveExercise(null);
      setPendingDraft(null);

      // Load YouTube videos immediately from song metadata or Songsterr JSON payload
      const videos = extractYoutubeVideosFromSong(song);
      applyYoutubeContext(videos, {
        selectedVideoId: song.selectedYoutubeVideoId,
        offsetSec: song.youtubeOffsetSec,
        offsetByVideoId: song.youtubeOffsetByVideoId,
        syncPointsMap: song.youtubeSyncPoints,
      });

      setActiveView('practice');

      try {
        let bytes: Uint8Array;
        let fileName = song.fileName;
        let parsedSongJsonForLyrics: SongsterrExportFile | null = null;
        if (song.fileFormat === 'binary-base64') {
          bytes = base64ToUint8(song.payload);
        } else if (song.songsterrJsonPayload) {
          // Regenerate MusicXML live from source Songsterr JSON so cached songs
          // automatically receive grace-note & tempo audio/tab sync fixes!
          try {
            parsedSongJsonForLyrics = JSON.parse(song.songsterrJsonPayload) as SongsterrExportFile;
            const freshXml = songsterrJsonToMusicXml(parsedSongJsonForLyrics);
            bytes = new TextEncoder().encode(freshXml);
          } catch {
            bytes = new TextEncoder().encode(song.payload);
          }
        } else {
          bytes = new TextEncoder().encode(song.payload);
          if (song.fileFormat === 'alphatex' && !fileName.endsWith('.atx')) {
            fileName = `${song.fileName}.atx`;
          }
        }
        // Wait 1 frame so practice container is visible (>120px) and alphaTab renders directly into it
        await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
        await loadScoreFromBytes(fileName, bytes, song.title, {
          source: song.source,
          librarySongId: song.id,
          songsterrSongId: song.songsterrSongId,
          fileFormat: song.fileFormat,
          songsterrJson: parsedSongJsonForLyrics,
        });

        const loadedScore = scoreRef.current;
        if (loadedScore) {
          if (targetRange && targetRange.startBar >= 1 && loadedScore.masterBars.length > 0) {
            const sIdx = Math.max(0, Math.min(loadedScore.masterBars.length - 1, targetRange.startBar - 1));
            const eIdx = Math.max(sIdx, Math.min(loadedScore.masterBars.length - 1, targetRange.endBar - 1));
            const startMb = loadedScore.masterBars[sIdx];
            const endMb = loadedScore.masterBars[eIdx];
            if (startMb && endMb && apiRef.current) {
              const startMidi = scoreTickToMidiTick(
                apiRef.current.tickCache,
                loadedScore,
                startMb.start
              );
              const endMidi = Math.max(
                startMidi + Math.max(240, endMb.calculateDuration()),
                scoreTickToMidiTick(
                  apiRef.current.tickCache,
                  loadedScore,
                  endMb.start + endMb.calculateDuration()
                )
              );
              const range = new alphaTab.synth.PlaybackRange();
              range.startTick = startMidi;
              range.endTick = endMidi;
              apiRef.current.playbackRange = range;
              apiRef.current.isLooping = true;
              apiRef.current.tickPosition = startMidi;
              lastLiveTickRef.current = startMidi;
              setCurrentTick(startMidi);
              setHasRange(true);
              setIsLooping(true);
              setNotice(
                `Extrait sélectionné : ${targetRange.label ?? `m.${sIdx + 1}–${eIdx + 1}`} (${eIdx - sIdx + 1} mesures en boucle).`
              );
            }
          } else {
            // Surface bass entry cue when a song starts with intro rest bars
            const bassEntry = loadedScore.tracks.find((tr) => configsRef.current[tr.index]?.role === 'bass') ?? loadedScore.tracks[0];
            const bars = bassEntry?.staves?.[0]?.bars ?? [];
            let firstPlayableBar = 0;
            for (let bi = 0; bi < bars.length; bi++) {
              const hasNote = (bars[bi]?.voices ?? []).some((v) =>
                (v?.beats ?? []).some((b) => !b.isRest && (b.notes?.length ?? 0) > 0)
              );
              if (hasNote) {
                firstPlayableBar = bi + 1;
                break;
              }
            }
            if (firstPlayableBar > 1) {
              setNotice(
                `Entrée de la basse à la mesure ${firstPlayableBar} (${firstPlayableBar - 1} mesure(s) d’intro avant).`
              );
            }
          }
        }

        const updated: LibrarySong = { ...song, lastPlayedAt: Date.now() };
        await saveLibrarySong(updated);
        setLibrarySongs((prev) => prev.map((item) => (item.id === song.id ? updated : item)));
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : String(cause));
      } finally {
        setLoadingSongLabel(null);
      }
    },
    [applyYoutubeContext, cancelActiveCountIn, extractYoutubeVideosFromSong, loadScoreFromBytes]
  );

  // Boot alphaTab with SoundFont3 (sonivox.sf3) + IndexedDB library
  useEffect(() => {
    if (!scoreHostRef.current || !alphaTabHostRef.current) return;

    installAudioMasteringHook();

    let cancelled = false;
    let fallbackAttempted = false;

    const settings = new alphaTab.Settings();
    settings.core.fontDirectory = `${import.meta.env.BASE_URL}font/`;
    settings.core.useWorkers = true;
    settings.notation.elements.set(alphaTab.NotationElement.TrackNames, true);
    settings.notation.elements.set(alphaTab.NotationElement.BarNumber, true);
    // Disable alphaTab's above-staff EffectLyrics (collides with markers and crushes TAB spacing);
    // ScoreLyricsOverlay draws clean Songsterr-style time-synced lyrics underneath every row.
    settings.notation.elements.set(alphaTab.NotationElement.EffectLyrics, false);
    settings.notation.elements.set(alphaTab.NotationElement.EffectDynamics, true);
    settings.notation.elements.set(alphaTab.NotationElement.EffectMarker, true);
    settings.notation.elements.set(alphaTab.NotationElement.EffectTempo, true);
    // Match Songsterr's clean 4-bars-per-row rhythm layout by default (Parcours switches to 2 wide bars automatically)
    settings.display.barsPerRow = 4;
    settings.display.stretchForce = 1.05;
    settings.display.padding = [20, 14, 24, 14];
    settings.display.systemPaddingBottom = 12;
    settings.display.lastSystemPaddingBottom = 16;
    settings.notation.rhythmMode = showTabRhythmRef.current
      ? alphaTab.TabRhythmMode.ShowWithBars
      : alphaTab.TabRhythmMode.Hidden;
    settings.player.enablePlayer = true;
    settings.player.soundFont = `${import.meta.env.BASE_URL}soundfont/sonivox.sf3`;
    settings.player.scrollElement = scoreHostRef.current;
    settings.player.enableCursor = true;
    settings.player.enableAnimatedBeatCursor = true;
    settings.player.enableElementHighlighting = true;
    settings.player.scrollMode = alphaTab.ScrollMode.Continuous;
    settings.player.positionUpdateIntervalInMilliseconds = 50;
    applyScoreThemeResources(settings, scoreThemeRef.current);

    const api = new alphaTab.AlphaTabApi(alphaTabHostRef.current, settings);
    apiRef.current = api;
    api.masterVolume = 0.9;
    api.metronomeVolume = 0;
    api.countInVolume = 0;

    api.customCursorHandler = {
      onAttach() {},
      onDetach() {},
      placeBarCursor(barCursor, beatBounds) {
        const barBounds = beatBounds.barBounds.masterBarBounds.visualBounds;
        barCursor.setBounds(barBounds.x, barBounds.y, barBounds.w, barBounds.h);
      },
      placeBeatCursor(beatCursor, beatBounds, startBeatX) {
        const barBounds = beatBounds.barBounds.masterBarBounds.visualBounds;
        beatCursor.transitionToX(0, startBeatX);
        beatCursor.setBounds(startBeatX, Math.max(0, barBounds.y - 2), 22, barBounds.h + 4);
      },
      transitionBeatCursor(beatCursor, _beatBounds, startBeatX, nextBeatX, duration, cursorMode) {
        const factor = Number(cursorMode) === 1 ? 2 : 1;
        const targetX = startBeatX + (nextBeatX - startBeatX) * factor;
        // Let alphaTab animate the rounded green pill smoothly across X (no note-to-note jump!)
        beatCursor.transitionToX(duration * factor, targetX);
      },
    };

    api.soundFontLoad.on((args) => {
      if (cancelled) return;
      if (args.total > 0) {
        setSoundFontProgress(Math.min(99, Math.round((args.loaded / args.total) * 100)));
      }
    });

    api.soundFontLoaded.on(() => {
      if (cancelled) return;
      setSoundFontReady(true);
      setSoundFontProgress(100);
    });

    api.playerReady.on(() => {
      if (cancelled) return;
      setPlayerReady(true);
    });

    api.midiLoaded.on(() => {
      if (cancelled) return;
      const loadedScore = scoreRef.current;
      if (loadedScore && lyricCuesRef.current.length > 0) {
        const savedOffset = lyricOffsetsBySongRef.current[activeLyricSongKeyRef.current] ?? 0;
        const shiftedCues =
          savedOffset !== 0
            ? shiftLyricCuesByTicks(lyricCuesRef.current, loadedScore, savedOffset)
            : lyricCuesRef.current;
        const playbackCues = buildPlaybackLyricCues(
          shiftedCues,
          loadedScore,
          api.tickCache
        );
        setLyricPhrases(buildLyricPhrases(playbackCues, loadedScore));
      } else {
        setLyricPhrases([]);
      }
      const restore = pendingMidiRestoreRef.current;
      if (!restore) return;
      pendingMidiRestoreRef.current = null;

      const score = scoreRef.current;
      if (score) {
        for (const tr of score.tracks) {
          const c = configsRef.current[tr.index];
          if (!c) continue;
          api.changeTrackVolume([tr], c.volume);
          api.changeTrackMute([tr], c.muted);
          api.changeTrackSolo([tr], c.solo);
        }
      }

      api.playbackRange = restore.savedRange;
      api.isLooping = restore.savedLooping;
      api.playbackSpeed = targetBpmRef.current / Math.max(1, baseTempoBpmRef.current);

      if (restore.savedTick > 0) {
        api.tickPosition = restore.savedTick;
      }
      if (restore.wasPlaying) {
        api.play();
      }
    });

    api.playerStateChanged.on((args) => {
      const playing = args.state === alphaTab.synth.PlayerState.Playing;
      setIsPlaying(playing);
      if (!playing) {
        lastMetronomeSlotRef.current = null;
      }
    });

    api.playerFinished.on(() => {
      setIsPlaying(false);
      lastMetronomeSlotRef.current = null;
    });

    api.postRenderFinished.on(() => {
      if (cancelled) return;
      setLyricsSystems(extractScoreLyricsLayout(api, scoreRef.current));
    });

    api.activeBeatsChanged.on((args) => {
      const targetIdx = focusTrackIndexRef.current;
      const beat =
        args.activeBeats.find((b) => b.voice.bar.staff.track.index === targetIdx) ??
        args.activeBeats[0] ??
        null;
      if (beat) {
        setSnapshot((prev) => ({
          ...prev,
          beat,
          nextBeat: beat.nextBeat,
        }));
      }
    });

    api.beatMouseDown.on((beat) => {
      lastManualSeekAtRef.current = performance.now();
      prevLoopTickRef.current = null;
      lastMetronomeSlotRef.current = null;
      const score = scoreRef.current;
      if (!beat || !score) return;
      const barInfo = findMasterBarForTick(score, beat.absolutePlaybackStart);
      const midiTick = scoreTickToMidiTick(api.tickCache, score, beat.absolutePlaybackStart);
      lastLiveTickRef.current = midiTick;
      setCurrentTick(midiTick);
      setSnapshot((prev) => ({
        ...prev,
        beat,
        nextBeat: beat.nextBeat,
        barIndex: barInfo.barIndex,
        beatInBar: barInfo.beatInBar,
        beatsPerBar: barInfo.beatsPerBar,
      }));
    });

    api.playerPositionChanged.on((args) => {
      const score = scoreRef.current;
      if (!score) return;
      const scoreTickNow = midiTickToScoreTick(api.tickCache, args.currentTick);
      const barInfo = findMasterBarForTick(score, scoreTickNow);
      const totalBars = score.masterBars.length;
      const tempoBpm =
        args.originalTempo && Number.isFinite(args.originalTempo) && args.originalTempo > 10
          ? Math.round(args.originalTempo)
          : score.tempo || baseTempoBpmRef.current;
      const msBucket = Math.floor(args.currentTime / 250);
      const last = lastSnapshotCommitRef.current;
      const isSeekEvent = Boolean(args.isSeek);
      const isPausedNow = api.playerState !== alphaTab.synth.PlayerState.Playing;

      // Always keep unthrottled live playback position in tabSongMsRef so YouTube PLL sync
      // never compares against a stale 250ms-bucketed timestamp!
      const liveSpeedAlways =
        args.originalTempo && args.modifiedTempo && args.originalTempo > 0
          ? args.modifiedTempo / args.originalTempo
          : Math.max(0.1, api.playbackSpeed || 1);
      const liveUnscaledMs = Math.max(0, args.currentTime * liveSpeedAlways);
      tabSongMsRef.current = liveUnscaledMs;

      // Unthrottled live karaoke tick (runs at 50ms alphaTab player interval) so syllable
      // highlighting stays locked tightly to the audio and gliding green cursor pill!
      if (
        isSeekEvent ||
        isPausedNow ||
        Math.abs(args.currentTick - lastLiveTickRef.current) >= 20
      ) {
        lastLiveTickRef.current = args.currentTick;
        setCurrentTick(args.currentTick);
      }

      // Throttle heavier snapshot commits during playback, but ALWAYS commit immediately on seeks / pauses
      // so YouTube sync anchors (+ Repère / Caler ici) and jumps stay millisecond-accurate.
      if (
        isSeekEvent ||
        isPausedNow ||
        barInfo.barIndex !== last.barIndex ||
        barInfo.beatInBar !== last.beatInBar ||
        barInfo.beatsPerBar !== last.beatsPerBar ||
        totalBars !== last.totalBars ||
        tempoBpm !== last.tempoBpm ||
        msBucket !== last.msBucket ||
        args.endTime !== last.endMs
      ) {
        lastSnapshotCommitRef.current = {
          barIndex: barInfo.barIndex,
          beatInBar: barInfo.beatInBar,
          beatsPerBar: barInfo.beatsPerBar,
          totalBars,
          tempoBpm,
          msBucket,
          endMs: args.endTime,
        };
        setSnapshot((prev) => ({
          ...prev,
          barIndex: barInfo.barIndex,
          totalBars,
          beatInBar: barInfo.beatInBar,
          beatsPerBar: barInfo.beatsPerBar,
          currentMs: args.currentTime,
          endMs: args.endTime,
          tempoBpm,
        }));
        const liveSpeed =
          args.originalTempo && args.modifiedTempo && args.originalTempo > 0
            ? args.modifiedTempo / args.originalTempo
            : Math.max(0.1, api.playbackSpeed || 1);
        const unscaledMs = Math.max(0, args.currentTime * liveSpeed);
        tabSongMsRef.current = unscaledMs;
        setTabSongMs(unscaledMs);
        if (isSeekEvent && performance.now() > suppressYtSeekUntilRef.current) {
          setTabSeekSeq((s) => s + 1);
        }
      }

      // Customizable Web Audio metronome synced with playback ticks & subdivisions
      if (metronomeOnRef.current && api.playerState === alphaTab.synth.PlayerState.Playing) {
        const slot = resolveMetronomeSlot(
          score,
          args.currentTick,
          barInfo,
          metronomeConfigRef.current.subdivision,
          metronomeConfigRef.current.pattern
        );
        if (slot && slot.slotKey !== lastMetronomeSlotRef.current) {
          lastMetronomeSlotRef.current = slot.slotKey;
          playMetronomeClick(metronomeConfigRef.current, slot.kind);
        }
      }

      // Progressive BPM Speed Trainer loop wrap detection
      const st = speedTrainerRef.current;
      const range = api.playbackRange;
      if (st.enabled && api.isLooping && range && api.playerState === alphaTab.synth.PlayerState.Playing) {
        const wrapped = isLoopWrapDetected({
          prevTick: prevLoopTickRef.current,
          currentTick: args.currentTick,
          rangeStartTick: range.startTick,
          rangeEndTick: range.endTick,
          recentlySeeked: performance.now() - lastManualSeekAtRef.current < 400,
        });
        if (wrapped) {
          const nextPass = st.currentLoopPass + 1;
          if (nextPass >= st.loopsPerStep) {
            const currentBpm = targetBpmRef.current;
            const nextBpm = Math.min(st.goalBpm, currentBpm + st.stepBpm);
            if (nextBpm > currentBpm) {
              targetBpmRef.current = nextBpm;
              setTargetBpm(nextBpm);
              api.playbackSpeed = nextBpm / Math.max(1, baseTempoBpmRef.current);
            }
            const nextState = { ...st, currentLoopPass: 0 };
            speedTrainerRef.current = nextState;
            setSpeedTrainer(nextState);
          } else {
            const nextState = { ...st, currentLoopPass: nextPass };
            speedTrainerRef.current = nextState;
            setSpeedTrainer(nextState);
          }
        }
        prevLoopTickRef.current = args.currentTick;
      } else {
        prevLoopTickRef.current = null;
      }
    });

    api.playbackRangeChanged.on((args) => {
      lastManualSeekAtRef.current = performance.now();
      prevLoopTickRef.current = null;
      setHasRange(Boolean(args.playbackRange));
    });

    api.error.on((event) => {
      const msg = event instanceof Error ? event.message : String(event);
      if (!fallbackAttempted && /soundfont/i.test(msg)) {
        fallbackAttempted = true;
        api.loadSoundFont(`${import.meta.env.BASE_URL}soundfont/sonivox.sf2`, false);
        return;
      }
      setError(msg);
    });

    void (async () => {
      try {
        const { folders: loadedFolders, songs: loadedSongs } = await initializeAndLoadLibrary(
          import.meta.env.BASE_URL
        );
        if (typeof localStorage !== 'undefined' && !localStorage.getItem(LYRIC_OFFSET_STORAGE_KEY)) {
          lyricOffsetsBySongRef.current = {};
          setLyricOffsetsBySong({});
        }
        librarySongsRef.current = loadedSongs;
        setFolders(loadedFolders);
        setLibrarySongs(loadedSongs);

        const activeInitialPool = loadedSongs.filter((s) => !s.deletedAt);
        const mostRecentPlayed = [...activeInitialPool]
          .filter((s) => typeof s.lastPlayedAt === 'number')
          .sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0))[0];
        const initialSong = mostRecentPlayed ?? activeInitialPool[0];
        if (initialSong) {
          const videos = extractYoutubeVideosFromSong(initialSong);
          setYoutubeVideos(videos);
          const initVideoId =
            initialSong.selectedYoutubeVideoId &&
            videos.some((v) => v.videoId === initialSong.selectedYoutubeVideoId)
              ? initialSong.selectedYoutubeVideoId
              : videos[0]?.videoId ?? '';
          setSelectedYoutubeVideoId(initVideoId);
          const initPerVideoOffset =
            initVideoId && typeof initialSong.youtubeOffsetByVideoId?.[initVideoId] === 'number'
              ? initialSong.youtubeOffsetByVideoId[initVideoId]
              : typeof initialSong.youtubeOffsetSec === 'number'
              ? initialSong.youtubeOffsetSec
              : 0;
          setYoutubeOffsetSec(initPerVideoOffset);
          const initSyncMap: Record<string, SongVideoSyncPoint[]> = { ...(initialSong.youtubeSyncPoints ?? {}) };
          for (const v of videos) {
            if (!initSyncMap[v.videoId] && v.syncPoints?.length) {
              initSyncMap[v.videoId] = v.syncPoints;
            }
          }
          setYoutubeSyncPointsMap(initSyncMap);
          let bytes: Uint8Array;
          let initFileName = initialSong.fileName;
          let parsedInitialSongJson: SongsterrExportFile | null = null;
          let initFormat: SongContentFormat = initialSong.fileFormat;
          if (initialSong.fileFormat === 'binary-base64') {
            bytes = base64ToUint8(initialSong.payload);
          } else if (initialSong.songsterrJsonPayload) {
            try {
              parsedInitialSongJson = JSON.parse(initialSong.songsterrJsonPayload) as SongsterrExportFile;
              bytes = new TextEncoder().encode(songsterrJsonToMusicXml(parsedInitialSongJson));
              initFileName = `${initialSong.fileName.replace(/\.[^.]+$/, '')}.xml`;
              initFormat = 'musicxml';
            } catch {
              bytes = new TextEncoder().encode(initialSong.payload);
            }
          } else {
            bytes = new TextEncoder().encode(initialSong.payload);
          }
          await loadScoreFromBytes(initFileName, bytes, initialSong.title, {
            source: initialSong.source,
            librarySongId: initialSong.id,
            songsterrSongId: initialSong.songsterrSongId,
            fileFormat: initFormat,
            songsterrJson: parsedInitialSongJson,
          });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    })();

    return () => {
      cancelled = true;
      countInHandleRef.current?.cancel();
      countInHandleRef.current = null;
      if (midiReloadTimerRef.current !== null) {
        window.clearTimeout(midiReloadTimerRef.current);
        midiReloadTimerRef.current = null;
      }
      api.destroy();
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handlePreviewMidi(midi: number) {
    const api = apiRef.current;
    if (!api?.player || !soundFontReady) return;
    const focusTrack = scoreRef.current?.tracks[focusTrackIndexRef.current];
    const focusCfg = configsRef.current[focusTrackIndexRef.current];
    const isPercussion = Boolean(focusTrack?.staves[0]?.isPercussion || focusCfg?.role === 'drums');
    const program = focusCfg?.program ?? 33;
    api.player.playOneTimeMidiFile(buildPreviewMidiFile(midi, program, isPercussion));
  }

  function handleTargetBpmChange(nextBpm: number) {
    const clamped = Math.max(30, Math.min(240, Math.round(nextBpm)));
    targetBpmRef.current = clamped;
    setTargetBpm(clamped);
    if (apiRef.current) {
      apiRef.current.playbackSpeed = clamped / Math.max(1, baseTempoBpmRef.current);
    }
  }

  function handleToggleSpeedTrainer() {
    const prev = speedTrainerRef.current;
    const nextEnabled = !prev.enabled;
    if (nextEnabled) {
      if (!hasRange) {
        handleLoopCurrentBar();
      } else if (!isLooping && apiRef.current) {
        apiRef.current.isLooping = true;
        setIsLooping(true);
      }
      const start = Math.max(30, Math.min(prev.goalBpm, prev.startBpm));
      handleTargetBpmChange(start);
      prevLoopTickRef.current = null;
      const next: SpeedTrainerConfig = {
        ...prev,
        enabled: true,
        startBpm: start,
        currentLoopPass: 0,
      };
      speedTrainerRef.current = next;
      setSpeedTrainer(next);
    } else {
      const next: SpeedTrainerConfig = { ...prev, enabled: false, currentLoopPass: 0 };
      speedTrainerRef.current = next;
      setSpeedTrainer(next);
    }
  }

  function handleUpdateSpeedTrainer(patch: Partial<SpeedTrainerConfig>) {
    const prev = speedTrainerRef.current;
    const merged: SpeedTrainerConfig = { ...prev, ...patch };
    if (merged.startBpm > merged.goalBpm) {
      if (patch.startBpm !== undefined) {
        merged.goalBpm = merged.startBpm;
      } else {
        merged.startBpm = merged.goalBpm;
      }
    }
    speedTrainerRef.current = merged;
    setSpeedTrainer(merged);
    if (patch.startBpm !== undefined && merged.currentLoopPass === 0) {
      handleTargetBpmChange(merged.startBpm);
    }
  }

  function handleResetSpeedTrainer() {
    prevLoopTickRef.current = null;
    const prev = speedTrainerRef.current;
    handleTargetBpmChange(prev.startBpm);
    const next: SpeedTrainerConfig = { ...prev, currentLoopPass: 0 };
    speedTrainerRef.current = next;
    setSpeedTrainer(next);
  }

  const handleLiveMatchChange = useCallback(
    (status: LiveNoteMatchStatus) => {
      setLiveMatchStatus(status);
    },
    []
  );

  function handleMasteringPresetChange(preset: MasteringPreset) {
    setMasteringPresetState(preset);
    setMasteringPreset(preset);
  }

  function formatTransportTime(ms: number): string {
    if (!Number.isFinite(ms) || ms <= 0) return '0:00';
    const totalSec = Math.floor(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${min}:${String(sec).padStart(2, '0')}`;
  }

  function handleMasterVolumeChange(nextVolume: number) {
    if (nextVolume > 0.01) {
      lastNonZeroVolumeRef.current = nextVolume;
    }
    setMasterVolume(nextVolume);
    if (apiRef.current && !synthMutedForYoutube) {
      apiRef.current.masterVolume = nextVolume;
    }
  }

  function handleToggleMuteVolume() {
    if (synthMutedForYoutube) {
      setSynthMutedForYoutube(false);
      try {
        apiRef.current?.player?.output?.activate?.();
      } catch {
        // Ignore if unsupported
      }
      const restore = masterVolume > 0.01 ? masterVolume : lastNonZeroVolumeRef.current || 0.9;
      setMasterVolume(restore);
      if (apiRef.current) {
        apiRef.current.masterVolume = restore;
      }
      return;
    }
    if (masterVolume > 0.01) {
      lastNonZeroVolumeRef.current = masterVolume;
      handleMasterVolumeChange(0);
    } else {
      handleMasterVolumeChange(lastNonZeroVolumeRef.current || 0.9);
    }
  }

  function handleSeekByRatio(ratio: number) {
    const api = apiRef.current;
    const score = scoreRef.current;
    if (!api || !score || !score.masterBars.length) return;
    const clamped = Math.max(0, Math.min(0.999, ratio));
    lastManualSeekAtRef.current = performance.now();
    prevLoopTickRef.current = null;
    lastMetronomeSlotRef.current = null;
    const lastMb = score.masterBars[score.masterBars.length - 1];
    const totalTicks = lastMb.start + lastMb.calculateDuration();
    const targetTick = Math.round(totalTicks * clamped);
    api.tickPosition = targetTick;
  }

  function handleJumpToStart() {
    const api = apiRef.current;
    if (!api) return;
    cancelActiveCountIn();
    lastManualSeekAtRef.current = performance.now();
    prevLoopTickRef.current = null;
    lastMetronomeSlotRef.current = null;
    const startTick = api.isLooping && api.playbackRange ? api.playbackRange.startTick : 0;
    api.tickPosition = startTick;
  }

  function handleYoutubeOffsetChange(nextOffset: number) {
    ytInitialSnapDoneRef.current = false;
    ytSmoothedErrRef.current = 0;
    setYoutubeOffsetSec(nextOffset);
    if (!activeLibrarySongId) return;
    const target = librarySongsRef.current.find((s) => s.id === activeLibrarySongId);
    if (!target) return;
    const nextOffsetMap: Record<string, number> = {
      ...(target.youtubeOffsetByVideoId ?? {}),
    };
    if (selectedYoutubeVideoId) {
      nextOffsetMap[selectedYoutubeVideoId] = nextOffset;
    }
    const updated: LibrarySong = {
      ...target,
      youtubeOffsetSec: nextOffset,
      youtubeOffsetByVideoId: nextOffsetMap,
    };
    void saveLibrarySong(updated);
    setLibrarySongs((prev) => {
      const next = prev.map((item) => (item.id === target.id ? updated : item));
      librarySongsRef.current = next;
      return next;
    });
  }

  function handleYoutubeSyncPointsChange(nextPoints: SongVideoSyncPoint[]) {
    if (!selectedYoutubeVideoId) return;
    ytInitialSnapDoneRef.current = false;
    ytSmoothedErrRef.current = 0;
    const nextMap: Record<string, SongVideoSyncPoint[]> = {
      ...youtubeSyncPointsMap,
      [selectedYoutubeVideoId]: nextPoints,
    };
    if (nextPoints.length === 0) {
      delete nextMap[selectedYoutubeVideoId];
    }
    setYoutubeSyncPointsMap(nextMap);
    if (!activeLibrarySongId) return;
    const target = librarySongsRef.current.find((s) => s.id === activeLibrarySongId);
    if (!target) return;
    const updated: LibrarySong = { ...target, youtubeSyncPoints: nextMap };
    void saveLibrarySong(updated);
    setLibrarySongs((prev) => {
      const next = prev.map((item) => (item.id === target.id ? updated : item));
      librarySongsRef.current = next;
      return next;
    });
  }

  function handleYouTubeMasterTick(payload: YouTubeMasterTickPayload) {
    const api = apiRef.current;
    if (!api || !playerReady || !soundFontReady) return;
    if (api.playerState !== alphaTab.synth.PlayerState.Playing) return;

    const now = performance.now();
    const baseRate = Math.max(0.25, Math.min(2, payload.ytRate * payload.localRate));
    const currentTabSec = tabSongMsRef.current / 1000;
    const err = payload.tabSec - currentTabSec; // positive = tab is behind video, speed up
    const absErr = Math.abs(err);

    // 1. Clean initial snap once on video play start (>0.12s) or big user scrub (>1.15s)
    const shouldHardSnap =
      payload.forceSnap ||
      (!ytInitialSnapDoneRef.current && absErr > 0.12) ||
      absErr > 1.15;
    if (!ytInitialSnapDoneRef.current) {
      ytInitialSnapDoneRef.current = true;
    }

    const snapCooldownMs = payload.forceSnap ? 220 : 650;
    if (shouldHardSnap && now - lastYtCursorSnapAtRef.current > snapCooldownMs) {
      lastYtCursorSnapAtRef.current = now;
      suppressYtSeekUntilRef.current = now + 450;
      ytSmoothedErrRef.current = 0;
      api.playbackSpeed = baseRate;
      const targetScaledMs = (Math.max(0, payload.tabSec) * 1000) / baseRate;
      tabSongMsRef.current = Math.max(0, payload.tabSec) * 1000;
      api.timePosition = targetScaledMs;
      return;
    }

    // 2. Smooth EMA-filtered PLL speed lock (eliminates jitter from ~250ms YT timestamp steps!)
    ytSmoothedErrRef.current = ytSmoothedErrRef.current * 0.65 + err * 0.35;
    const smoothErr = ytSmoothedErrRef.current;
    const correction =
      Math.abs(smoothErr) > 0.04 ? Math.max(-0.12, Math.min(0.12, smoothErr * 0.32)) : 0;
    const desiredSpeed = Math.max(
      Math.max(0.25, baseRate * 0.85),
      Math.min(Math.min(2, baseRate * 1.15), baseRate + correction)
    );
    const currentSpeed = Math.max(0.1, api.playbackSpeed || 1);
    if (Math.abs(desiredSpeed - currentSpeed) > 0.008 && now - lastYtSpeedAdjustAtRef.current > 140) {
      lastYtSpeedAdjustAtRef.current = now;
      api.playbackSpeed = desiredSpeed;
    }
  }

  function handleYouTubePlayStateChange(ytPlaying: boolean) {
    const api = apiRef.current;
    if (!api || !playerReady || !soundFontReady) return;
    if (ytPlaying && api.playerState !== alphaTab.synth.PlayerState.Playing) {
      ytInitialSnapDoneRef.current = false;
      ytSmoothedErrRef.current = 0;
      cancelActiveCountIn();
      try {
        api.player?.output?.activate?.();
      } catch {
        // Ignore if output activation unsupported
      }
      if (!synthMutedForYoutubeRef.current && api.masterVolume <= 0.01) {
        const restoreVol =
          masterVolumeRef.current > 0.01
            ? masterVolumeRef.current
            : lastNonZeroVolumeRef.current || 0.9;
        api.masterVolume = restoreVol;
      }
      api.play();
    } else if (!ytPlaying && api.playerState === alphaTab.synth.PlayerState.Playing) {
      ytInitialSnapDoneRef.current = false;
      ytSmoothedErrRef.current = 0;
      api.pause();
      api.playbackSpeed = Math.max(
        0.25,
        Math.min(2, targetBpmRef.current / Math.max(1, baseTempoBpmRef.current))
      );
    }
  }

  function handleApplyBandMixPreset(mode: 'bass_only' | 'bass_drums' | 'bass_harmony' | 'full_band') {
    const api = apiRef.current;
    const score = scoreRef.current;
    if (!api || !score) return;
    const nextConfigs: Record<number, TrackAdaptationConfig> = { ...configsRef.current };
    for (const tr of score.tracks) {
      const c = nextConfigs[tr.index];
      if (!c) continue;
      const keepOn =
        mode === 'bass_only'
          ? c.role === 'bass'
          : mode === 'bass_drums'
          ? c.role === 'bass' || c.role === 'drums'
          : mode === 'bass_harmony'
          ? c.role === 'bass' ||
            c.role === 'drums' ||
            c.role === 'guitar' ||
            c.role === 'piano_lh' ||
            c.role === 'piano_rh'
          : true;
      const shouldMute = !keepOn;
      nextConfigs[tr.index] = { ...c, muted: shouldMute, solo: false };
      api.changeTrackMute([tr], shouldMute);
      api.changeTrackSolo([tr], false);
    }
    configsRef.current = nextConfigs;
    setConfigs(nextConfigs);
  }

  function cancelActiveCountIn() {
    countInHandleRef.current?.cancel();
    countInHandleRef.current = null;
    setCountingIn(false);
  }

  function handleToggleMetronome() {
    const next = !metronomeOn;
    setMetronomeOn(next);
    metronomeOnRef.current = next;
    lastMetronomeSlotRef.current = null;
    if (apiRef.current) {
      apiRef.current.metronomeVolume = 0;
    }
    if (next) {
      preloadMetronomeAudio();
      playMetronomeClick(metronomeConfigRef.current, 'downbeat');
    }
  }

  function handleUpdateMetronomeConfig(patch: Partial<MetronomeConfig>) {
    const merged: MetronomeConfig = { ...metronomeConfigRef.current, ...patch };
    metronomeConfigRef.current = merged;
    setMetronomeConfig(merged);
    saveMetronomeConfig(merged);
    if (patch.sound !== undefined) {
      playMetronomeClick(merged, 'downbeat');
    }
  }

  function handleToggleCountIn() {
    const next = !countInOn;
    setCountInOn(next);
    if (next) {
      preloadMetronomeAudio();
    } else {
      cancelActiveCountIn();
    }
    if (apiRef.current) {
      apiRef.current.countInVolume = 0;
    }
  }

  function handleTogglePlayPause() {
    const api = apiRef.current;
    if (!api) return;

    if (countingIn) {
      cancelActiveCountIn();
      return;
    }

    if (isPlaying) {
      api.pause();
      return;
    }

    if (youtubeBlockingPlay) {
      setNotice('Initialisation de la vidéo en cours — patientez un instant.');
      return;
    }
    ytInitialSnapDoneRef.current = false;
    ytSmoothedErrRef.current = 0;

    // Wake browser AudioContext before playback so exercises never start silent
    try {
      api.player?.output?.activate?.();
    } catch {
      // Ignore if output activation unsupported
    }
    if (api.masterVolume <= 0.01 && !synthMutedForYoutube) {
      api.masterVolume = lastNonZeroVolumeRef.current || 0.9;
    }

    // When YouTube sync is active and paused (no count-in), start YouTube FIRST synchronously
    // inside the user gesture so browser autoplay policies allow it and bass synth locks at 0.00s drift.
    const shouldStartViaYoutube =
      showYoutube &&
      isOnline &&
      Boolean(selectedYoutubeVideoId) &&
      youtubeReadyStatus.ready &&
      !youtubeReadyStatus.error &&
      !youtubeReadyStatus.playing;
    if (!countInOn && shouldStartViaYoutube) {
      const triggered = ytControllerRef.current?.play() ?? false;
      if (!triggered) {
        setYtPlayCommandSeq((n) => n + 1);
      }
      return;
    }

    if (!countInOn) {
      api.play();
      return;
    }

    cancelActiveCountIn();
    setCountingIn(true);
    const beatsPerBar = Math.max(1, snapshot.beatsPerBar || 4);
    const startBarIndex = snapshot.barIndex;

    countInHandleRef.current = scheduleCountIn(metronomeConfigRef.current, {
      beatsPerBar,
      bpm: targetBpmRef.current,
      onVisualBeat: (beatIdx) => {
        setSnapshot((prev) => ({ ...prev, beatInBar: beatIdx }));
      },
      onComplete: () => {
        countInHandleRef.current = null;
        setCountingIn(false);
        lastMetronomeSlotRef.current = `${startBarIndex}:0:0`;
        if (shouldStartViaYoutube) {
          const triggered = ytControllerRef.current?.play() ?? false;
          if (!triggered) {
            setYtPlayCommandSeq((n) => n + 1);
          }
          return;
        }
        api.play();
      },
    });
  }

  function handleToggleLoop() {
    const next = !isLooping;
    setIsLooping(next);
    if (apiRef.current) {
      apiRef.current.isLooping = next;
    }
  }

  function handleLoopCurrentBar() {
    const api = apiRef.current;
    const score = scoreRef.current;
    if (!api || !score) return;

    const mb = score.masterBars[snapshot.barIndex];
    if (!mb) return;
    const range = new alphaTab.synth.PlaybackRange();
    range.startTick = mb.start;
    range.endTick = mb.start + mb.calculateDuration();
    api.playbackRange = range;
    api.isLooping = true;
    setHasRange(true);
    setIsLooping(true);
  }

  function handleClearLoop() {
    const api = apiRef.current;
    if (!api) return;
    api.playbackRange = null;
    api.isLooping = false;
    setHasRange(false);
    setIsLooping(false);
    prevLoopTickRef.current = null;
    if (speedTrainerRef.current.enabled) {
      const next = { ...speedTrainerRef.current, enabled: false, currentLoopPass: 0 };
      speedTrainerRef.current = next;
      setSpeedTrainer(next);
    }
  }

  function handleToggleTrackVisible(trackIndex: number) {
    const api = apiRef.current;
    const score = scoreRef.current;
    if (!api || !score) return;

    const exists = visibleIndexesRef.current.includes(trackIndex);
    let nextVisible: number[];
    if (exists) {
      if (visibleIndexesRef.current.length === 1) return;
      nextVisible = visibleIndexesRef.current.filter((idx) => idx !== trackIndex);
    } else {
      nextVisible = [...visibleIndexesRef.current, trackIndex].sort((a, b) => a - b);
    }

    visibleIndexesRef.current = nextVisible;
    setVisibleTrackIndexes(nextVisible);
    api.renderScore(score, nextVisible);

    if (!nextVisible.includes(focusTrackIndexRef.current)) {
      const nextFocus = nextVisible[0] ?? 0;
      focusTrackIndexRef.current = nextFocus;
      setFocusTrackIndex(nextFocus);
    }
  }

  function handleChangePracticeMode(nextMode: InstrumentPracticeMode) {
    const api = apiRef.current;
    const score = scoreRef.current;
    if (!api || !score) return;

    const { visible, focus, resolvedMode } = getTracksForPracticeMode(
      score,
      configsRef.current,
      nextMode
    );

    if (resolvedMode === 'guitar') {
      const nextConfigs = { ...configsRef.current };
      let changed = false;
      for (const idx of visible) {
        const cfg = nextConfigs[idx];
        if (cfg && cfg.displayMode !== 'both') {
          nextConfigs[idx] = { ...cfg, displayMode: 'both' };
          changed = true;
        }
      }
      if (changed) {
        configsRef.current = nextConfigs;
        setConfigs(nextConfigs);
      }
      applyAdaptationsToScore(score, configsRef.current, api.settings);
    }

    visibleIndexesRef.current = visible;
    focusTrackIndexRef.current = focus;
    practiceModeRef.current = resolvedMode;
    setVisibleTrackIndexes(visible);
    setFocusTrackIndex(focus);
    setPracticeMode(resolvedMode);

    if (resolvedMode === 'drums') {
      setShowFretboard(true);
    }

    api.renderScore(score, visible);

    const track = score.tracks[focus];
    if (track) {
      const bar = track.staves[0]?.bars[snapshot.barIndex] ?? track.staves[0]?.bars[0];
      const beat = bar?.voices[0]?.beats.find((b) => !b.isRest) ?? bar?.voices[0]?.beats[0] ?? null;
      if (beat) {
        setSnapshot((prev) => ({
          ...prev,
          beat,
          nextBeat: beat.nextBeat,
        }));
      }
    }
  }

  function handleScoreZoomChange(nextZoom: number) {
    setScoreZoom(nextZoom);
    const api = apiRef.current;
    if (!api) return;
    api.settings.display.scale = nextZoom;
    api.updateSettings();
    api.render();
  }

  function applyMeasureSpacingToApi(mode: 'wide' | 'normal' | 'auto') {
    const api = apiRef.current;
    if (!api) return;
    if (mode === 'wide') {
      api.settings.display.barsPerRow = 2;
      api.settings.display.stretchForce = 1.6;
    } else if (mode === 'normal') {
      api.settings.display.barsPerRow = 4;
      api.settings.display.stretchForce = 1.05;
    } else {
      api.settings.display.barsPerRow = -1;
      api.settings.display.stretchForce = 1.0;
    }
    api.updateSettings();
    api.render();
  }

  function handleMeasureSpacingChange(mode: 'wide' | 'normal' | 'auto') {
    setMeasureSpacingMode(mode);
    applyMeasureSpacingToApi(mode);
  }

  function loadGlobalAlphaTexString(alphaTex: string, label: string, bpm: number) {
    const api = apiRef.current;
    if (!api) return;
    cancelActiveCountIn();
    try {
      api.stop();
    } catch {
      // Ignore if idle
    }
    setError('');
    setActiveOpenStringLabel(label);
    setScoreTitle(label);
    setScoreSubtitle(`Mode corde à vide universel · ${bpm} BPM · Mesures élargies`);
    setMeasureSpacingMode('wide');
    api.settings.display.barsPerRow = 2;
    api.settings.display.stretchForce = 1.6;
    api.updateSettings();
    try {
      api.tex(alphaTex);
      setNotice(`Exercice corde à vide prêt : ${label}.`);
      setActiveView('practice');
    } catch (err) {
      setError(`Impossible de charger l’exercice corde à vide : ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  function handleStartGlobalOpenStringDrill(drillId: string, stringNumOverride?: OpenStringNum) {
    const drill = GLOBAL_OPEN_STRING_DRILLS.find((d) => d.id === drillId);
    if (!drill) return;
    const sNum = stringNumOverride ?? globalOpenStringNum;
    const noteFr = OPEN_STRING_OPTIONS.find((o) => o.stringNum === sNum)?.noteFr ?? 'Mi';
    if (activeLibrarySongId && !activeOpenStringLabel) {
      const currentSong = librarySongsRef.current.find((s) => s.id === activeLibrarySongId) ?? null;
      savedSongBeforeOpenRef.current = currentSong;
    }
    const tex = drill.buildAlphaTex(sNum, drill.defaultBpm);
    loadGlobalAlphaTexString(tex, `${drill.shortLabel} (${noteFr})`, drill.defaultBpm);
  }

  function handleToggleLyrics() {
    const next = !showLyricsRef.current;
    showLyricsRef.current = next;
    setShowLyrics(next);
    const api = apiRef.current;
    const score = scoreRef.current;
    if (!api) return;
    api.settings.display.systemPaddingBottom = next && lyricCues.length > 0 ? 34 : 12;
    api.settings.display.lastSystemPaddingBottom = next && lyricCues.length > 0 ? 42 : 16;
    api.updateSettings();
    if (score) {
      api.renderScore(score, visibleIndexesRef.current);
    }
  }

  const activeLyricOffsetTicks = activeLyricSongKey
    ? lyricOffsetsBySong[activeLyricSongKey] ?? 0
    : 0;

  const effectiveLyricCues = useMemo(
    () =>
      activeLyricOffsetTicks !== 0
        ? shiftLyricCuesByTicks(lyricCues, scoreRef.current, activeLyricOffsetTicks)
        : lyricCues,
    [lyricCues, activeLyricOffsetTicks]
  );

  const activeBarDurationTicks = useMemo(() => {
    const mbs = scoreRef.current?.masterBars;
    if (!mbs?.length) return 3840;
    const refMb = mbs[Math.min(1, mbs.length - 1)] ?? mbs[0];
    return Math.max(960, refMb?.calculateDuration?.() ?? 3840);
  }, [lyricCues, scoreTitle]);

  const handleChangeLyricOffsetTicks = useCallback((nextTicks: number) => {
    const songKey = activeLyricSongKeyRef.current;
    if (!songKey) return;
    const clamped = Math.max(-38400, Math.min(38400, Math.round(nextTicks)));
    setLyricOffsetsBySong((prev) => {
      const next = { ...prev };
      if (clamped === 0) {
        delete next[songKey];
      } else {
        next[songKey] = clamped;
      }
      try {
        localStorage.setItem(LYRIC_OFFSET_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
    const loadedScore = scoreRef.current;
    if (loadedScore && lyricCuesRef.current.length > 0) {
      const shifted =
        clamped !== 0
          ? shiftLyricCuesByTicks(lyricCuesRef.current, loadedScore, clamped)
          : lyricCuesRef.current;
      const playbackCues = buildPlaybackLyricCues(
        shifted,
        loadedScore,
        apiRef.current?.tickCache
      );
      setLyricPhrases(buildLyricPhrases(playbackCues, loadedScore));
    }
  }, []);

  const handleExtractCurrentSongBars = useCallback(
    (startBar1Based: number, endBar1Based: number) =>
      extractRhythmBarsFromScore(
        scoreRef.current,
        focusTrackIndexRef.current,
        startBar1Based,
        endBar1Based
      ),
    []
  );

  function handleToggleScoreTheme() {
    const next: ScoreTheme = scoreThemeRef.current === 'dark' ? 'light' : 'dark';
    scoreThemeRef.current = next;
    setScoreTheme(next);
    try {
      localStorage.setItem(SCORE_THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage quota errors
    }
    const api = apiRef.current;
    if (!api) return;
    applyScoreThemeResources(api.settings, next);
    api.updateSettings();
    if (scoreRef.current) {
      api.render();
    }
  }

  function handleToggleScoreStaffMode() {
    const next: ScoreStaffMode = scoreStaffModeRef.current === 'tab' ? 'both' : 'tab';
    scoreStaffModeRef.current = next;
    setScoreStaffMode(next);
    try {
      localStorage.setItem(SCORE_STAFF_MODE_STORAGE_KEY, next);
    } catch {
      // Ignore storage quota errors
    }
    const api = apiRef.current;
    const score = scoreRef.current;
    if (!api) return;
    applyScoreStaffMode(score, api.settings, next, showTabRhythmRef.current);
    api.updateSettings();
    if (score) {
      api.renderScore(score, visibleIndexesRef.current);
    }
  }

  function handleToggleTabRhythm() {
    const next = !showTabRhythmRef.current;
    showTabRhythmRef.current = next;
    setShowTabRhythm(next);
    try {
      localStorage.setItem(SHOW_TAB_RHYTHM_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // Ignore storage quota errors
    }
    const api = apiRef.current;
    const score = scoreRef.current;
    if (!api) return;
    applyScoreStaffMode(score, api.settings, scoreStaffModeRef.current, next);
    api.updateSettings();
    if (score) {
      api.renderScore(score, visibleIndexesRef.current);
    }
  }

  function handleConvertCurrentSongToOpenString(
    stringNumOverride?: OpenStringNum,
    fullSong = false
  ) {
    const score = scoreRef.current;
    if (!score) {
      setError('Chargez d’abord un morceau ou lancez un exercice rythmé.');
      return;
    }
    const sNum = stringNumOverride ?? globalOpenStringNum;
    const noteFr = OPEN_STRING_OPTIONS.find((o) => o.stringNum === sNum)?.noteFr ?? 'Mi';
    const startBar = fullSong ? 0 : Math.max(0, snapshot.barIndex || 0);
    const tex = buildOpenStringAlphaTexFromScore(
      score,
      focusTrackIndexRef.current,
      sNum,
      startBar,
      fullSong ? 'all' : 8
    );
    if (!tex) {
      setError('Impossible d’extraire le rythme de ce morceau.');
      return;
    }
    if (activeLibrarySongId && !activeOpenStringLabel) {
      const currentSong = librarySongsRef.current.find((s) => s.id === activeLibrarySongId) ?? null;
      savedSongBeforeOpenRef.current = currentSong;
    }
    const bpm = Math.max(40, Math.round((score.tempo || 96) * 0.72));
    const scopeText = fullSong ? 'Entier' : '8 m.';
    loadGlobalAlphaTexString(tex, `${scoreTitle} (${scopeText}) — Corde ${noteFr}`, bpm);
  }

  function handleRestoreSongFromOpenString() {
    const prevSong = savedSongBeforeOpenRef.current;
    setActiveOpenStringLabel(null);
    savedSongBeforeOpenRef.current = null;
    if (prevSong) {
      void playLibrarySong(prevSong);
    } else {
      setActiveLibrarySongId(null);
      setScoreTitle('Aucune partition chargée');
      setScoreSubtitle('Cliquez sur Importer ou lancez un exercice');
    }
  }

  async function handleExportPdf() {
    const api = apiRef.current;
    const score = scoreRef.current;
    if (!api || !score || exportingPdf) return;
    setExportingPdf(true);
    setError('');
    try {
      const modeLabel =
        practiceMode === 'guitar'
          ? 'Guitare (Tablature + Partition)'
          : practiceMode === 'drums'
          ? 'Batterie'
          : practiceMode === 'all'
          ? 'Partition complète'
          : 'Basse (Tablature + Partition)';
      await exportScoreToPdf(score, visibleIndexesRef.current, api.settings, {
        baseUrl: import.meta.env.BASE_URL,
        title: scoreTitle,
        artist: score.artist,
        tempoBpm: targetBpm,
        modeLabel,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setExportingPdf(false);
    }
  }

  function handleSelectFocusTrack(trackIndex: number) {
    focusTrackIndexRef.current = trackIndex;
    setFocusTrackIndex(trackIndex);
    const score = scoreRef.current;
    const track = score?.tracks[trackIndex];
    if (track) {
      const bar = track.staves[0]?.bars[snapshot.barIndex] ?? track.staves[0]?.bars[0];
      const beat = bar?.voices[0]?.beats.find((b) => !b.isRest) ?? bar?.voices[0]?.beats[0] ?? null;
      if (beat) {
        setSnapshot((prev) => ({
          ...prev,
          beat,
          nextBeat: beat.nextBeat,
        }));
      }
    }
  }

  function handleUpdateTrackConfig(
    trackIndex: number,
    patch: Partial<TrackAdaptationConfig>,
    reRenderScore: boolean
  ) {
    const api = apiRef.current;
    const score = scoreRef.current;
    if (!api || !score) return;

    const current = configsRef.current[trackIndex];
    if (!current) return;
    const updated: TrackAdaptationConfig = { ...current, ...patch };
    const nextConfigs = { ...configsRef.current, [trackIndex]: updated };
    configsRef.current = nextConfigs;
    setConfigs(nextConfigs);

    const targetTrack = score.tracks[trackIndex];
    if (!targetTrack) return;

    if (patch.volume !== undefined) {
      api.changeTrackVolume([targetTrack], patch.volume);
    }
    if (patch.muted !== undefined) {
      api.changeTrackMute([targetTrack], patch.muted);
    }
    if (patch.solo !== undefined) {
      api.changeTrackSolo([targetTrack], patch.solo);
    }

    if (reRenderScore) {
      const needsMidiReload = patch.program !== undefined;
      if (needsMidiReload && !pendingMidiRestoreRef.current) {
        pendingMidiRestoreRef.current = {
          wasPlaying: api.playerState === alphaTab.synth.PlayerState.Playing,
          savedTick: api.tickPosition,
          savedRange: api.playbackRange,
          savedLooping: api.isLooping,
        };
      }
      applyAdaptationsToScore(score, nextConfigs, api.settings);
      api.renderScore(score, visibleIndexesRef.current);
      if (needsMidiReload) {
        if (midiReloadTimerRef.current !== null) {
          window.clearTimeout(midiReloadTimerRef.current);
        }
        midiReloadTimerRef.current = window.setTimeout(() => {
          midiReloadTimerRef.current = null;
          apiRef.current?.loadMidiForScore();
        }, 80);
      }
    }
  }

  async function batchImportEntries(
    items: Array<{ fileName: string; bytes: Uint8Array; sourceLabel?: string }>,
    source: SongSourceType
  ): Promise<number> {
    const api = apiRef.current;
    if (!api) return 0;

    let importedCount = 0;
    const duplicates: string[] = [];
    const failed: Array<{ fileName: string; reason: string }> = [];
    let firstLoaded: {
      fileName: string;
      bytes: Uint8Array;
      title: string;
      songId: string;
      songsterrSongId?: number;
      fileFormat?: SongContentFormat;
      songsterrJson?: SongsterrExportFile | null;
    } | null = null;

    for (const item of items) {
      const lower = item.fileName.toLowerCase();
      try {
        if (lower.endsWith('.har') || lower.endsWith('.txt')) {
          const text = new TextDecoder().decode(item.bytes);
          const candidates = parseSongsterrHar(text, item.fileName);
          for (const cand of candidates) {
            const dup = findDuplicateSong(librarySongsRef.current, {
              title: cand.title,
              artist: cand.artist,
              songsterrSongId: cand.songId,
              payload: cand.musicXml,
            });
            if (dup) {
              duplicates.push(`${cand.title} — ${cand.artist}`);
              continue;
            }
            const slug = `${cand.title}-${cand.artist}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
            const saved = await handleSaveSongToLibrary({
              title: cand.title,
              artist: cand.artist,
              style: 'Rock Alternatif',
              folderId: '',
              difficulty: 'Intermédiaire',
              mastery: 'nouveau',
              favorite: false,
              tempoBpm: cand.tempoBpm,
              tuningLabel: formatTuningLabel(cand.bassTuning),
              measureCount: cand.measureCount,
              trackCount: cand.trackCount,
              hasBassTrack: cand.hasBassTrack,
              source,
              fileFormat: 'musicxml',
              fileName: `${slug}.musicxml`,
              songsterrSongId: cand.songId,
              hasLyrics: cand.hasLyrics,
              tags: cand.tags,
              youtubeVideos: cand.youtubeVideos,
              selectedYoutubeVideoId:
                cand.youtubeVideos.find((v) => v.feature === 'official')?.videoId ??
                cand.youtubeVideos[0]?.videoId,
              youtubeSyncPoints: cand.videoSyncPoints,
              payload: cand.musicXml,
              songsterrJsonPayload: JSON.stringify(cand.songJson, null, 2),
            });
            if (!firstLoaded) {
              firstLoaded = {
                fileName: saved.fileName,
                bytes: new TextEncoder().encode(cand.musicXml),
                title: saved.title,
                songId: saved.id,
                songsterrSongId: cand.songId,
                fileFormat: 'musicxml',
                songsterrJson: cand.songJson,
              };
            }
            importedCount++;
          }
          continue;
        }

        let parsed: alphaTab.model.Score;
        let fileFormat: SongContentFormat = 'binary-base64';
        let payload = '';
        let songsterrJsonPayload: string | undefined;
        let parsedSongJsonForBatch: SongsterrExportFile | null = null;

        if (lower.endsWith('.json')) {
          const text = new TextDecoder().decode(item.bytes);
          const rawParsed = JSON.parse(text) as SongsterrExportFile;
          const xml = songsterrJsonToMusicXml(rawParsed);
          parsed = alphaTab.importer.ScoreLoader.loadScoreFromBytes(
            new TextEncoder().encode(xml),
            api.settings
          );
          fileFormat = 'musicxml';
          payload = xml;
          songsterrJsonPayload = text;
          parsedSongJsonForBatch = rawParsed;
        } else if (lower.endsWith('.atx')) {
          const tex = new TextDecoder().decode(item.bytes);
          const imp = new alphaTab.importer.AlphaTexImporter();
          imp.initFromString(tex, api.settings);
          parsed = imp.readScore();
          fileFormat = 'alphatex';
          payload = tex;
        } else if (lower.endsWith('.musicxml') || lower.endsWith('.xml')) {
          parsed = alphaTab.importer.ScoreLoader.loadScoreFromBytes(item.bytes, api.settings);
          fileFormat = 'musicxml';
          payload = new TextDecoder().decode(item.bytes);
        } else {
          parsed = alphaTab.importer.ScoreLoader.loadScoreFromBytes(item.bytes, api.settings);
          fileFormat = 'binary-base64';
          payload = uint8ToBase64(item.bytes);
        }

        const initialCfgs = buildInitialAdaptations(parsed);
        const title = parsed.title?.trim() || item.fileName.replace(/\.[^.]+$/, '');
        const artist = parsed.artist?.trim() || 'Artiste inconnu';
        const dup = findDuplicateSong(librarySongsRef.current, { title, artist, payload });
        if (dup) {
          duplicates.push(`${title} — ${artist}`);
          continue;
        }

        const bassTr = parsed.tracks.find((t) => initialCfgs[t.index]?.role === 'bass');
        const saved = await handleSaveSongToLibrary({
          title,
          artist,
          style: 'Rock Alternatif',
          folderId: '',
          difficulty: 'Intermédiaire',
          mastery: 'nouveau',
          favorite: false,
          tempoBpm: Math.round(parsed.tempo || 120),
          tuningLabel: formatTuningLabel(bassTr?.staves[0]?.tuning),
          measureCount: parsed.masterBars.length,
          trackCount: parsed.tracks.length,
          hasBassTrack: Boolean(bassTr),
          source,
          fileFormat,
          fileName: item.fileName,
          payload,
          songsterrJsonPayload,
        });
        if (!firstLoaded) {
          firstLoaded = {
            fileName: item.fileName,
            bytes:
              fileFormat === 'musicxml' && parsedSongJsonForBatch
                ? new TextEncoder().encode(payload)
                : item.bytes,
            title: saved.title,
            songId: saved.id,
            fileFormat,
            songsterrJson: parsedSongJsonForBatch,
          };
        }
        importedCount++;
      } catch (err) {
        failed.push({
          fileName: item.fileName,
          reason: err instanceof Error ? err.message : String(err),
        });
      }
    }

    setBatchReport({
      sourceLabel: source === 'github' ? 'GitHub' : source === 'har' ? 'HAR' : 'Fichiers locaux',
      imported: importedCount,
      duplicates,
      failed,
    });

    if (firstLoaded) {
      await loadScoreFromBytes(firstLoaded.fileName, firstLoaded.bytes, firstLoaded.title, {
        source,
        librarySongId: firstLoaded.songId,
        songsterrSongId: firstLoaded.songsterrSongId,
        fileFormat: firstLoaded.fileFormat,
        songsterrJson: firstLoaded.songsterrJson ?? null,
      });
    }
    return importedCount;
  }

  async function handleLocalFilesChange(fileList: FileList | File[] | null) {
    if (!fileList || fileList.length === 0) return;
    if (fileList.length === 1) {
      const file = fileList[0];
      const bytes = new Uint8Array(await file.arrayBuffer());
      await loadScoreFromBytes(file.name, bytes, file.name, { source: 'local' });
      setActiveView('practice');
      return;
    }

    const items = await Promise.all(
      Array.from(fileList).map(async (file) => ({
        fileName: file.name,
        bytes: new Uint8Array(await file.arrayBuffer()),
      }))
    );
    const count = await batchImportEntries(items, 'local');
    setActiveView('library');
    setNotice(`${count} morceau(x) importé(s) dans votre bibliothèque.`);
  }

  async function handleSaveSongToLibrary(
    songData: Omit<LibrarySong, 'id' | 'createdAt'>,
    newFolderName?: string
  ): Promise<LibrarySong> {
    const duplicate = findDuplicateSong(librarySongsRef.current, {
      title: songData.title,
      artist: songData.artist,
      songsterrSongId: songData.songsterrSongId,
      payload: songData.payload,
    });

    if (duplicate) {
      throw new Error(
        `Impossible d'importer deux fois le même morceau : « ${duplicate.title} — ${duplicate.artist} » existe déjà.`
      );
    }

    let targetFolderId = songData.folderId;
    if (newFolderName) {
      const folder: LibraryFolder = {
        id: `folder-${Date.now()}`,
        name: newFolderName,
        createdAt: Date.now(),
      };
      await saveLibraryFolder(folder);
      setFolders((prev) => [...prev, folder]);
      targetFolderId = folder.id;
    } else if (!targetFolderId && folders[0]) {
      targetFolderId = folders[0].id;
    }

    const saved: LibrarySong = {
      ...songData,
      folderId: targetFolderId,
      id: `song-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
    };
    await saveLibrarySong(saved);
    setLibrarySongs((prev) => {
      const next = [saved, ...prev];
      librarySongsRef.current = next;
      return next;
    });
    return saved;
  }

  async function handleOpenCourseHarSong(rawSongId: number) {
    setOpeningHarSongId(rawSongId);
    setError('');
    try {
      const existing = librarySongsRef.current.find(
        (s) => !s.deletedAt && s.songsterrSongId === rawSongId
      );
      if (existing) {
        await playLibrarySong(existing);
        return;
      }
      const meta = COURSE_HAR_SONGS[rawSongId];
      const label = meta ? `${meta.title} (${meta.artist})` : `morceau Songsterr #${rawSongId}`;
      setNotice(`Importez ${label} via le bouton Importer pour l’ouvrir en multi-pistes.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setOpeningHarSongId(null);
    }
  }

  const focusTrack = tracks[focusTrackIndex] ?? tracks[0] ?? null;
  const activeSongsCount = librarySongs.filter((s) => !s.deletedAt).length;
  const isExerciseMode = activeView === 'parcours' && activeExercise !== null;
  const showScoreSurface = activeView === 'practice' || isExerciseMode;

  // Flush any deferred alphaTab render & reflow whenever the score surface becomes visible or resizes
  useEffect(() => {
    if (!showScoreSurface) return;
    const host = scoreHostRef.current;
    const api = apiRef.current;
    if (!host || !api) return;

    const flushVisibleRender = () => {
      const width = host.clientWidth;
      if (width < 120) return;

      const pending = pendingScoreRenderRef.current;
      if (pending) {
        pendingScoreRenderRef.current = null;
        needsVisibleRerenderRef.current = false;
        api.renderScore(pending.score, pending.visible);
        return;
      }

      if (
        scoreRef.current &&
        (needsVisibleRerenderRef.current ||
          (alphaTabHostRef.current && alphaTabHostRef.current.clientHeight < 40))
      ) {
        needsVisibleRerenderRef.current = false;
        api.render();
      }
    };

    const raf1 = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(flushVisibleRender);
    });

    const observer = new ResizeObserver(() => {
      if (host.clientWidth >= 120 && (pendingScoreRenderRef.current || needsVisibleRerenderRef.current)) {
        flushVisibleRender();
      }
    });
    observer.observe(host);

    return () => {
      window.cancelAnimationFrame(raf1);
      observer.disconnect();
    };
  }, [showScoreSurface, isExerciseMode, activeExercise?.alphaTex]);

  // Elongate measures automatically whenever opening an exercise or theory drill
  useEffect(() => {
    if (isExerciseMode && measureSpacingMode !== 'wide') {
      setMeasureSpacingMode('wide');
      applyMeasureSpacingToApi('wide');
    }
  }, [isExerciseMode, activeExercise?.alphaTex]);

  const homeCompletedObligatory = Object.entries(courseProgress.sessions).filter(
    ([id, entry]) => !id.endsWith('-F') && entry.declared.completed
  ).length;
  const homeMeasuredSeconds =
    Object.values(courseProgress.sessions).reduce(
      (acc, entry) => acc + (entry.measured.practiceSeconds || 0),
      0
    ) + (timerRunning ? elapsedSeconds : 0);

  return (
    <div
      className={`min-h-screen bg-[#0d0b12] text-[#ede9f5] ${
        showScoreSurface ? 'pb-24' : 'pb-12'
      }`}
    >
      {/* Strict 3-zone Top Bar: Gallu Brand — 4 nav links — 1 unified Import menu */}
      <header className="sticky top-0 z-40 border-b border-[#2b253d] bg-[#161320]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-8 px-6 py-3">
          {/* Zone 1: Gallu Logo + Bass Cours (returns to Opening Screen) */}
          <button
            type="button"
            onClick={() => setActiveView('home')}
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap group"
            title="Retour à l'accueil Bass Cours"
          >
            <img
              src={galluMascot}
              alt="Gallu"
              className={`h-9 w-9 rounded-lg border object-cover object-[58%_22%] transition-transform group-hover:scale-105 ${
                isPlaying
                  ? 'gallu-anim-groove border-[#8a4fd1] shadow-[0_0_10px_rgba(138,79,209,0.45)]'
                  : 'border-[#3a3154]'
              }`}
              referrerPolicy="no-referrer"
            />
            <span className="font-['Outfit'] text-lg font-bold tracking-tight text-white">
              Bass Cours
            </span>
          </button>

          {/* Zone 2: 3 clear destinations */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            <button
              type="button"
              onClick={() => setActiveView('parcours')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'parcours'
                  ? 'border-[#8a4fd1] text-white'
                  : 'border-transparent text-[#a39bb8] hover:text-white'
              }`}
            >
              Parcours
            </button>

            <button
              type="button"
              onClick={() => setActiveView('library')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'library'
                  ? 'border-[#8a4fd1] text-white'
                  : 'border-transparent text-[#a39bb8] hover:text-white'
              }`}
            >
              Bibliothèque{' '}
              <span className="ml-0.5 font-['JetBrains_Mono'] text-xs text-[#8f86a8] tabular-nums">
                {activeSongsCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveView('practice')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'practice'
                  ? 'border-[#8a4fd1] text-white'
                  : 'border-transparent text-[#a39bb8] hover:text-white'
              }`}
            >
              Lecteur
            </button>
          </nav>

          {/* Zone 3: Single unified import entry point */}
          <button
            type="button"
            onClick={() => setHarModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#663399] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#7b42b5] whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5" />
            Importer
          </button>
        </div>

        {/* Compact single-row mobile navigation */}
        <div className="flex items-center gap-4 overflow-x-auto border-t border-[#2b253d] px-6 py-2 text-xs font-medium md:hidden">
          <button
            type="button"
            onClick={() => setActiveView('parcours')}
            className={`border-b-2 py-0.5 transition-colors whitespace-nowrap ${
              activeView === 'parcours'
                ? 'border-[#8a4fd1] text-white'
                : 'border-transparent text-[#a39bb8]'
            }`}
          >
            Parcours
          </button>
          <button
            type="button"
            onClick={() => setActiveView('library')}
            className={`border-b-2 py-0.5 transition-colors whitespace-nowrap ${
              activeView === 'library'
                ? 'border-[#8a4fd1] text-white'
                : 'border-transparent text-[#a39bb8]'
            }`}
          >
            Bibliothèque {activeSongsCount}
          </button>
          <button
            type="button"
            onClick={() => setActiveView('practice')}
            className={`border-b-2 py-0.5 transition-colors whitespace-nowrap ${
              activeView === 'practice'
                ? 'border-[#8a4fd1] text-white'
                : 'border-transparent text-[#a39bb8]'
            }`}
          >
            Lecteur
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-6 pt-5">
        {/* Opening Screen — Gallu & Bass Cours */}
        {activeView === 'home' && (
          <HomeView
            completedObligatory={homeCompletedObligatory}
            totalObligatory={104}
            measuredTotalSeconds={homeMeasuredSeconds}
            libraryCount={activeSongsCount}
            hasResumeTarget={homeCompletedObligatory < 104}
            onStartParcours={() => {
              setResumeTriggerNonce((n) => n + 1);
              setActiveView('parcours');
            }}
            onOpenLibrary={() => setActiveView('library')}
            onOpenPlayer={() => setActiveView('practice')}
            onOpenTour={() => setTourOpen(true)}
          />
        )}

        {/* Shared Workspace keeping Parcours & the single alphaTab canvas stably mounted */}
        <div
          className={
            isExerciseMode
              ? 'grid grid-cols-1 gap-5 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start'
              : activeView === 'practice'
              ? 'space-y-4'
              : activeView === 'parcours'
              ? 'block'
              : 'hidden'
          }
        >
          {/* Parcours View / Left Exercise Rail (stays mounted for zero loss of state!) */}
          <div className={activeView === 'parcours' ? 'min-w-0' : 'hidden'}>
            <ParcoursView
              isActive={activeView === 'parcours'}
              progress={courseProgress}
              onProgressChange={handleCourseProgressChange}
              activeExercise={activeExercise}
              activeBpm={targetBpm}
              onChangeBpm={handleTargetBpmChange}
              onSelectExercise={(ctx, _playlist, initialBpm) =>
                void handleOpenCourseExercise(ctx, initialBpm)
              }
              onExitExercise={handleExitCourseExercise}
              onOpenCourseHarSong={(songId) => void handleOpenCourseHarSong(songId)}
              openingHarSongId={openingHarSongId}
              timerRunning={timerRunning}
              elapsedSeconds={elapsedSeconds}
              onToggleTimer={handleToggleTimer}
              onResetTimer={handleResetTimer}
              resumeTriggerNonce={resumeTriggerNonce}
              librarySongs={librarySongs}
              onPlayLibrarySong={(song, range) => void playLibrarySong(song, range)}
              currentSongTitle={scoreRef.current?.title || scoreTitle}
              currentSongTotalBars={scoreRef.current?.masterBars?.length ?? 0}
              onExtractCurrentSongBars={handleExtractCurrentSongBars}
            />
          </div>

          {/* Single Shared Score Surface (full song tools in Lecteur, focused exercise tab in Parcours) */}
          <div className={showScoreSurface ? 'min-w-0 space-y-4' : 'hidden'}>
            {activeView === 'practice' && (
              <>
                <section className="flex flex-wrap items-end justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <h1 className="font-['Outfit'] text-2xl font-bold tracking-tight text-white [text-wrap:balance]">
                        {scoreTitle}
                      </h1>
                      {pendingDraft && (
                        <button
                          type="button"
                          onClick={() => setSaveModalOpen(true)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#663399]/60 bg-[#663399]/20 px-3 py-1 text-xs font-medium text-[#e3d1f7] transition-colors hover:bg-[#663399]/35 whitespace-nowrap"
                        >
                          <FolderPlus className="h-3.5 w-3.5" />
                          Sauvegarder
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#a39bb8]">{scoreSubtitle}</p>
                    {notice && (
                      <p className="mt-2 rounded-lg border border-[#663399]/50 bg-[#663399]/15 px-3 py-1.5 text-xs text-[#e3d1f7]">
                        {notice}
                      </p>
                    )}
                    {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Single source of truth for instrument visibility */}
                    <div
                      className="inline-flex items-center rounded-lg border border-[#2b253d] bg-[#161320] p-1"
                      role="group"
                      aria-label="Mode instrument"
                    >
                      {(
                        [
                          ['bass', 'Basse', tracks.some((t) => configs[t.index]?.role === 'bass')],
                          ['guitar', 'Guitare', tracks.some((t) => configs[t.index]?.role === 'guitar')],
                          ['drums', 'Batterie', tracks.some((t) => configs[t.index]?.role === 'drums')],
                          ['all', 'Complet', tracks.length > 0],
                        ] as const
                      ).map(([modeKey, label, available]) => (
                        <button
                          key={modeKey}
                          type="button"
                          disabled={!available}
                          onClick={() => handleChangePracticeMode(modeKey)}
                          aria-pressed={practiceMode === modeKey}
                          className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            practiceMode === modeKey
                              ? 'bg-[#663399] text-white font-semibold'
                              : available
                              ? 'text-[#b8b0cc] hover:text-white'
                              : 'text-[#5c5375] cursor-not-allowed'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const nextShow = !showYoutube;
                        setShowYoutube(nextShow);
                        setSynthMutedForYoutube(nextShow);
                        if (apiRef.current) {
                          if (nextShow) {
                            apiRef.current.masterVolume = 0;
                          } else {
                            const restore =
                              masterVolumeRef.current > 0.01
                                ? masterVolumeRef.current
                                : lastNonZeroVolumeRef.current || 0.9;
                            apiRef.current.masterVolume = restore;
                            apiRef.current.playbackSpeed = Math.max(
                              0.25,
                              Math.min(2, targetBpmRef.current / Math.max(1, baseTempoBpmRef.current))
                            );
                          }
                        }
                      }}
                      aria-expanded={showYoutube}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        showYoutube
                          ? 'border-red-500/70 bg-red-600/90 text-white'
                          : 'border-[#2b253d] bg-[#161320] text-[#ede9f5] hover:bg-[#1e1a2b]'
                      }`}
                      title="Ouvrir le lecteur vidéo YouTube synchronisé avec la partition"
                    >
                      <Youtube className="h-3.5 w-3.5 text-red-400" />
                      Vidéo{youtubeVideos.length > 0 ? ` (${youtubeVideos.length})` : ''}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowTuner((v) => !v)}
                      aria-expanded={showTuner}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        showTuner
                          ? 'border-[#8a4fd1] bg-[#663399] text-white'
                          : 'border-[#2b253d] bg-[#161320] text-[#ede9f5] hover:bg-[#1e1a2b]'
                      }`}
                    >
                      <Mic className="h-3.5 w-3.5 text-[#c9a7eb]" />
                      Accordeur
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowMixer((v) => !v)}
                      aria-expanded={showMixer}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        showMixer
                          ? 'border-[#8a4fd1] bg-[#663399] text-white'
                          : 'border-[#2b253d] bg-[#161320] text-[#ede9f5] hover:bg-[#1e1a2b]'
                      }`}
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      Mixeur ({tracks.length})
                    </button>

                    <button
                      type="button"
                      disabled={exportingPdf || tracks.length === 0}
                      onClick={() => void handleExportPdf()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#2b253d] bg-[#161320] px-3 py-2 text-xs font-medium text-[#ede9f5] hover:bg-[#1e1a2b] disabled:opacity-40 whitespace-nowrap shrink-0"
                      title="Exporter la partition affichée au format PDF"
                    >
                      {exportingPdf ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#c9a7eb]" />
                      ) : (
                        <FileDown className="h-3.5 w-3.5 text-[#c9a7eb]" />
                      )}
                      {exportingPdf ? 'Export…' : 'PDF'}
                    </button>
                  </div>
                </section>

                {/* Practice HUD (no duplicate BPM strip — single BPM lives in bottom transport) */}
                <PracticeKaraokeHud
                  focusTrack={focusTrack}
                  focusRole={configs[focusTrackIndex]?.role}
                  snapshot={snapshot}
                  baseTempoBpm={baseTempoBpm}
                  targetBpm={targetBpm}
                  onTargetBpmChange={handleTargetBpmChange}
                  metronomeOn={metronomeOn}
                  onToggleMetronome={handleToggleMetronome}
                  metronomeConfig={metronomeConfig}
                  onUpdateMetronomeConfig={handleUpdateMetronomeConfig}
                  onPreviewMetronomeClick={(kind) =>
                    playMetronomeClick(metronomeConfigRef.current, kind ?? 'downbeat')
                  }
                  countInOn={countInOn}
                  onToggleCountIn={handleToggleCountIn}
                  isLooping={isLooping}
                  hasRange={hasRange}
                  onToggleLoop={handleToggleLoop}
                  onLoopCurrentBar={handleLoopCurrentBar}
                  onClearLoop={handleClearLoop}
                  speedTrainer={speedTrainer}
                  onToggleSpeedTrainer={handleToggleSpeedTrainer}
                  onUpdateSpeedTrainer={handleUpdateSpeedTrainer}
                  onResetSpeedTrainer={handleResetSpeedTrainer}
                  showFretboard={showFretboard}
                  onToggleFretboard={() => setShowFretboard((v) => !v)}
                  liveMatchStatus={liveMatchStatus}
                  onPreviewMidi={handlePreviewMidi}
                />

                <BassTunerStrip
                  open={showTuner}
                  expectedNote={
                    snapshot.beat && !snapshot.beat.isRest ? snapshot.beat.notes[0] ?? null : null
                  }
                  isRest={Boolean(snapshot.beat?.isRest)}
                  onClose={() => setShowTuner(false)}
                  onLiveMatchChange={handleLiveMatchChange}
                />

                <YouTubeSyncPanel
                  open={showYoutube}
                  isOnline={isOnline}
                  songTitle={scoreTitle}
                  songArtist={scoreSubtitle.split(' · ')[0] || ''}
                  videos={youtubeVideos}
                  selectedVideoId={selectedYoutubeVideoId}
                  offsetSec={youtubeOffsetSec}
                  syncPoints={
                    selectedYoutubeVideoId ? youtubeSyncPointsMap[selectedYoutubeVideoId] ?? [] : []
                  }
                  currentBarNumber={snapshot.barIndex + 1}
                  totalSongDurationSec={
                    snapshot.endMs > 0
                      ? (snapshot.endMs / 1000) * Math.max(0.1, apiRef.current?.playbackSpeed || 1)
                      : 0
                  }
                  tabCurrentMs={tabSongMs}
                  getLiveTabSec={() => tabSongMsRef.current / 1000}
                  onJumpToSyncPoint={(pt) => {
                    const api = apiRef.current;
                    if (!api) return;
                    ytInitialSnapDoneRef.current = false;
                    ytSmoothedErrRef.current = 0;
                    const speed = Math.max(0.1, api.playbackSpeed || 1);
                    suppressYtSeekUntilRef.current = performance.now() + 450;
                    tabSongMsRef.current = Math.max(0, pt.tabSec) * 1000;
                    setTabSongMs(tabSongMsRef.current);
                    api.timePosition = (Math.max(0, pt.tabSec) * 1000) / speed;
                  }}
                  tabSeekSeq={tabSeekSeq}
                  playCommandSeq={ytPlayCommandSeq}
                  isTabPlaying={isPlaying}
                  playbackSpeed={targetBpm / Math.max(1, baseTempoBpm)}
                  synthMutedForYoutube={synthMutedForYoutube}
                  onSelectVideo={(videoId) => {
                    ytInitialSnapDoneRef.current = false;
                    ytSmoothedErrRef.current = 0;
                    setSelectedYoutubeVideoId(videoId);
                    if (apiRef.current) {
                      apiRef.current.playbackSpeed = Math.max(
                        0.25,
                        Math.min(2, targetBpmRef.current / Math.max(1, baseTempoBpmRef.current))
                      );
                    }
                    if (activeLibrarySongId) {
                      const target = librarySongsRef.current.find((s) => s.id === activeLibrarySongId);
                      if (target) {
                        const savedForVideo = target.youtubeOffsetByVideoId?.[videoId];
                        setYoutubeOffsetSec(typeof savedForVideo === 'number' ? savedForVideo : 0);
                        const updated: LibrarySong = { ...target, selectedYoutubeVideoId: videoId };
                        void saveLibrarySong(updated);
                        setLibrarySongs((prev) =>
                          prev.map((item) => (item.id === target.id ? updated : item))
                        );
                      }
                    } else {
                      setYoutubeOffsetSec(0);
                    }
                  }}
                  onAddCustomVideo={(video) => {
                    setYoutubeVideos((prev) =>
                      prev.some((v) => v.videoId === video.videoId) ? prev : [...prev, video]
                    );
                    setSelectedYoutubeVideoId(video.videoId);
                    if (activeLibrarySongId) {
                      const target = librarySongsRef.current.find((s) => s.id === activeLibrarySongId);
                      if (target) {
                        const currentVids = extractYoutubeVideosFromSong(target);
                        const nextVids = currentVids.some((v) => v.videoId === video.videoId)
                          ? currentVids
                          : [...currentVids, video];
                        const updated: LibrarySong = {
                          ...target,
                          youtubeVideos: nextVids,
                          selectedYoutubeVideoId: video.videoId,
                        };
                        void saveLibrarySong(updated);
                        setLibrarySongs((prev) =>
                          prev.map((item) => (item.id === target.id ? updated : item))
                        );
                      }
                    }
                  }}
                  onOffsetChange={handleYoutubeOffsetChange}
                  onSyncPointsChange={handleYoutubeSyncPointsChange}
                  onYouTubePlayStateChange={handleYouTubePlayStateChange}
                  onYouTubeMasterTick={handleYouTubeMasterTick}
                  onYouTubeReadyChange={setYoutubeReadyStatus}
                  onControllerReady={(ctrl) => {
                    ytControllerRef.current = ctrl;
                  }}
                  onSelectVideoAutoFallback={(videoId, reason) => {
                    ytInitialSnapDoneRef.current = false;
                    ytSmoothedErrRef.current = 0;
                    setSelectedYoutubeVideoId(videoId);
                    setNotice(reason);
                  }}
                  onToggleMuteSynth={() => {
                    const nextMuted = !synthMutedForYoutube;
                    setSynthMutedForYoutube(nextMuted);
                    if (apiRef.current) {
                      if (!nextMuted) {
                        try {
                          apiRef.current.player?.output?.activate?.();
                        } catch {
                          // Ignore if unsupported
                        }
                        const restore =
                          masterVolumeRef.current > 0.01
                            ? masterVolumeRef.current
                            : lastNonZeroVolumeRef.current || 0.9;
                        apiRef.current.masterVolume = restore;
                      } else {
                        apiRef.current.masterVolume = 0;
                      }
                    }
                  }}
                  onClose={() => {
                    setShowYoutube(false);
                    setSynthMutedForYoutube(false);
                    if (apiRef.current) {
                      const restore =
                        masterVolumeRef.current > 0.01
                          ? masterVolumeRef.current
                          : lastNonZeroVolumeRef.current || 0.9;
                      apiRef.current.masterVolume = restore;
                      apiRef.current.playbackSpeed = Math.max(
                        0.25,
                        Math.min(2, targetBpmRef.current / Math.max(1, baseTempoBpmRef.current))
                      );
                    }
                  }}
                />

                <GalluTip
                  compact
                  pose={isPlaying ? 'play' : 'coach'}
                  animation={isPlaying ? 'groove' : 'idle'}
                  title={
                    isPlaying
                      ? `Gallu joue « ${scoreTitle} » avec toi`
                      : 'Gallu · Prêt pour ce morceau ?'
                  }
                  message={
                    youtubeVideos.length > 0 && !showYoutube
                      ? `Ce morceau a ${youtubeVideos.length} vidéo(s) YouTube dispo : clique sur « Vidéo » pour jouer synchronisé avec l’original !`
                      : isPlaying
                      ? 'Garde les épaules relâchées et écoute la grosse caisse : la régularité vaut toujours mieux que la vitesse.'
                      : 'Active le décompte ou ralentis à 75 % sur le passage dur, puis remonte par paliers de 5 BPM.'
                  }
                />
              </>
            )}

            {/* Score canvas container (always in this exact DOM node — zero alphaTab detaches!) */}
            <section
              className={
                showScoreSurface && showMixer
                  ? 'grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start'
                  : 'block'
              }
            >
              <div className="overflow-hidden rounded-xl border border-[#2b253d] bg-[#161320]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2b253d] px-4 py-2.5">
                  <div className="flex items-center gap-2 text-xs text-[#c6bed8]">
                    <Music2 className="h-4 w-4 text-[#c9a7eb]" />
                    <span className="font-semibold text-white">
                      {isExerciseMode
                        ? 'Tablature interactive de l’exercice'
                        : practiceMode === 'guitar'
                        ? 'Tablature & Partition Guitare'
                        : practiceMode === 'drums'
                        ? 'Partition Batterie (5 lignes)'
                        : practiceMode === 'all'
                        ? 'Partition Complète'
                        : 'Tablature & Partition Basse'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!isExerciseMode && activeLibrarySongId && (() => {
                      const activeSong = librarySongs.find((s) => s.id === activeLibrarySongId);
                      if (!activeSong) return null;
                      const profile = buildLearnerPlayabilityProfile(undefined, courseProgress);
                      const play = computeSongPlayability(activeSong, profile);
                      const tone = getPlayabilityTone(play.percentPlayable);
                      return (
                        <button
                          type="button"
                          onClick={() => setShowPlayabilityDetail((v) => !v)}
                          aria-expanded={showPlayabilityDetail}
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums transition-colors hover:brightness-110 ${tone.badgeCls}`}
                          title={play.basisLabel}
                        >
                          <span>{play.percentPlayable}% jouable</span>
                          <span className="h-1.5 w-10 overflow-hidden rounded-full bg-black/40">
                            <span
                              className={`block h-full ${tone.barCls}`}
                              style={{ width: `${play.percentPlayable}%` }}
                            />
                          </span>
                        </button>
                      );
                    })()}
                    {isExerciseMode && (
                      <>
                        <button
                          type="button"
                          onClick={handleToggleMetronome}
                          aria-pressed={metronomeOn}
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                            metronomeOn
                              ? 'border-[#8a4fd1] bg-[#663399]/30 text-[#e3d1f7]'
                              : 'border-[#2b253d] bg-[#0d0b12]/70 text-[#a39bb8] hover:text-white'
                          }`}
                        >
                          <Volume2 className="h-3 w-3" />
                          Clic
                        </button>
                        <button
                          type="button"
                          onClick={handleToggleCountIn}
                          aria-pressed={countInOn}
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                            countInOn
                              ? 'border-[#8a4fd1] bg-[#663399]/30 text-[#e3d1f7]'
                              : 'border-[#2b253d] bg-[#0d0b12]/70 text-[#a39bb8] hover:text-white'
                          }`}
                        >
                          <Timer className="h-3 w-3" />
                          Décompte
                        </button>
                        <button
                          type="button"
                          onClick={handleToggleLoop}
                          aria-pressed={isLooping}
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                            isLooping
                              ? 'border-[#8a4fd1] bg-[#663399]/30 text-[#e3d1f7]'
                              : 'border-[#2b253d] bg-[#0d0b12]/70 text-[#a39bb8] hover:text-white'
                          }`}
                          title="Répéter ces mesures en boucle pour s’entraîner"
                        >
                          <Repeat className="h-3 w-3" />
                          Boucle
                        </button>
                        {tracks.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setShowMixer((v) => !v)}
                            aria-pressed={showMixer}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                              showMixer
                                ? 'border-[#e3c28d]/70 bg-[#e3c28d]/20 text-[#f3dec0]'
                                : 'border-[#2b253d] bg-[#0d0b12]/70 text-[#e3c28d] hover:text-white'
                            }`}
                            title="Activer ou couper les autres instruments (batterie, guitare, claviers, chant)"
                          >
                            <SlidersHorizontal className="h-3 w-3" />
                            Instruments ({tracks.length})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setShowTuner((v) => !v)}
                          aria-pressed={showTuner}
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                            showTuner
                              ? 'border-[#8a4fd1] bg-[#663399]/30 text-[#e3d1f7]'
                              : 'border-[#2b253d] bg-[#0d0b12]/70 text-[#a39bb8] hover:text-white'
                          }`}
                        >
                          <Mic className="h-3 w-3" />
                          Accordeur
                        </button>
                      </>
                    )}

                    {hasLyrics && (
                      <button
                        type="button"
                        onClick={handleToggleLyrics}
                        aria-pressed={showLyrics}
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                          showLyrics
                            ? 'border-sky-500/60 bg-sky-500/20 text-sky-100'
                            : 'border-[#2b253d] bg-[#0d0b12]/70 text-[#a39bb8] hover:text-white'
                        }`}
                        title="Afficher ou masquer les paroles synchronisées"
                      >
                        Paroles
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleToggleScoreTheme}
                      aria-pressed={scoreTheme === 'dark'}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                        scoreTheme === 'dark'
                          ? 'border-[#8a4fd1]/70 bg-[#663399]/30 text-[#ede9f5]'
                          : 'border-[#2b253d] bg-[#0d0b12]/70 text-[#a39bb8] hover:text-white'
                      }`}
                      title="Basculer la partition entre mode clair et mode sombre"
                    >
                      {scoreTheme === 'dark' ? (
                        <Sun className="h-3 w-3 text-amber-300" />
                      ) : (
                        <Moon className="h-3 w-3 text-[#c9a7eb]" />
                      )}
                      {scoreTheme === 'dark' ? 'Clair' : 'Sombre'}
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleScoreStaffMode}
                      aria-pressed={scoreStaffMode === 'tab'}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        scoreStaffMode === 'tab'
                          ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-100'
                          : 'border-[#2b253d] bg-[#0d0b12]/70 text-[#a39bb8] hover:text-white'
                      }`}
                      title="Afficher uniquement la tablature épurée façon Songsterr ou Tablature + Solfège"
                    >
                      {scoreStaffMode === 'tab' ? 'TAB' : 'TAB + Solf.'}
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleTabRhythm}
                      aria-pressed={showTabRhythm}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        showTabRhythm
                          ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-100'
                          : 'border-[#2b253d] bg-[#0d0b12]/70 text-[#a39bb8] hover:text-white'
                      }`}
                      title="Afficher ou masquer le rythme (hampes, croches et ligatures) sur la tablature"
                    >
                      {showTabRhythm ? 'Rythme TAB' : 'Sans rythme'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setOpenStringPanelOpen((v) => !v)}
                      aria-pressed={openStringPanelOpen || Boolean(activeOpenStringLabel)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                        openStringPanelOpen || activeOpenStringLabel
                          ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-100'
                          : 'border-[#2b253d] bg-[#0d0b12]/70 text-emerald-300 hover:border-emerald-500/40 hover:text-white'
                      }`}
                      title="Exercices sur cordes à vide (Mi, La, Ré, Sol) valables pour toute l’application"
                    >
                      Cordes à vide
                    </button>

                    <button
                      type="button"
                      onClick={() => setRhythmComposerOpen((v) => !v)}
                      aria-pressed={rhythmComposerOpen}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        rhythmComposerOpen
                          ? 'border-indigo-400/70 bg-indigo-500/20 text-indigo-100'
                          : 'border-[#2b253d] bg-[#0d0b12]/70 text-indigo-200 hover:border-indigo-400/50 hover:text-white'
                      }`}
                      title="Ouvrir le compositeur de rythme pour écrire ou extraire des mesures du morceau avec métronome"
                    >
                      Écrire rythme
                    </button>

                    <div
                      className="flex items-center gap-0.5 rounded-md border border-[#2b253d] bg-[#0d0b12]/70 p-0.5 text-[10px]"
                      title="Largeur des mesures pour lire facilement les rythmes (ex. 2 doubles-croches + croche)"
                    >
                      {[
                        { id: 'wide' as const, label: '2 m. larges' },
                        { id: 'normal' as const, label: '4 m.' },
                        { id: 'auto' as const, label: 'Auto' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleMeasureSpacingChange(opt.id)}
                          className={`rounded px-1.5 py-0.5 font-medium transition-colors whitespace-nowrap ${
                            measureSpacingMode === opt.id
                              ? 'bg-[#663399] text-white'
                              : 'text-[#8f86a8] hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1 rounded-md border border-[#2b253d] bg-[#0d0b12]/70 p-0.5 font-mono text-[11px]">
                      {[0.85, 1, 1.25].map((z) => (
                        <button
                          key={z}
                          type="button"
                          onClick={() => handleScoreZoomChange(z)}
                          className={`rounded px-2 py-0.5 tabular-nums transition-colors ${
                            scoreZoom === z
                              ? 'bg-[#663399] text-white font-semibold'
                              : 'text-[#8f86a8] hover:text-white'
                          }`}
                          title={`Zoom partition ${Math.round(z * 100)}%`}
                        >
                          {Math.round(z * 100)}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Inline Interactive Rhythm Composer Panel */}
                {rhythmComposerOpen && (
                  <div className="border-b border-indigo-500/30 bg-[#0d0b17] p-3">
                    <RhythmComposerLab
                      defaultOpen
                      currentSongTitle={scoreRef.current?.title || scoreTitle}
                      currentSongTotalBars={scoreRef.current?.masterBars?.length ?? 0}
                      onExtractCurrentSongBars={handleExtractCurrentSongBars}
                      onLaunchExercise={(ctx, initialBpm) => {
                        setRhythmComposerOpen(false);
                        void handleOpenCourseExercise(ctx, initialBpm);
                      }}
                    />
                  </div>
                )}

                {/* Global Open-String Practice Strip (usable on ANY song or exercise) */}
                {(openStringPanelOpen || activeOpenStringLabel) && (
                  <div className="flex flex-col gap-2.5 border-b border-emerald-500/30 bg-[#0d1917] px-4 py-3 text-[11px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-emerald-200">
                          Cordes à vide universelles :
                        </span>
                        <div className="inline-flex rounded-md border border-emerald-500/35 bg-[#0a1211] p-0.5">
                          {OPEN_STRING_OPTIONS.map((opt) => (
                            <button
                              key={opt.stringNum}
                              type="button"
                              onClick={() => setGlobalOpenStringNum(opt.stringNum)}
                              className={`rounded px-2 py-0.5 font-semibold transition-colors ${
                                globalOpenStringNum === opt.stringNum
                                  ? 'bg-emerald-600 text-white'
                                  : 'text-emerald-200/80 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                        {tracks.length > 0 && !activeOpenStringLabel && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleConvertCurrentSongToOpenString(undefined, false)}
                              className="rounded-md border border-sky-500/45 bg-sky-500/15 px-2.5 py-1 font-semibold text-sky-200 hover:bg-sky-500/25"
                              title="Extrait 8 mesures à partir de la mesure courante sur la corde à vide choisie"
                            >
                              8 mesures à vide
                            </button>
                            <button
                              type="button"
                              onClick={() => handleConvertCurrentSongToOpenString(undefined, true)}
                              className="rounded-md border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-100 hover:bg-emerald-500/25"
                              title="Convertit tout le morceau (rythmes, silences, signatures) sur la corde à vide choisie"
                            >
                              Morceau entier à vide
                            </button>
                          </div>
                        )}
                        {activeOpenStringLabel && (
                          <button
                            type="button"
                            onClick={handleRestoreSongFromOpenString}
                            className="rounded-md border border-amber-500/45 bg-amber-500/15 px-2.5 py-1 font-semibold text-amber-200 hover:bg-amber-500/25"
                          >
                            Revenir au morceau
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setOpenStringPanelOpen(false)}
                        className="text-[10px] text-emerald-200/70 hover:text-white"
                      >
                        Masquer
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {GLOBAL_OPEN_STRING_DRILLS.map((drill) => (
                        <button
                          key={drill.id}
                          type="button"
                          onClick={() => handleStartGlobalOpenStringDrill(drill.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-[#10211f] px-2.5 py-1 font-medium text-emerald-100 hover:border-emerald-400 hover:bg-emerald-500/25"
                          title={`${drill.rhythmFormula} — ${drill.counting}`}
                        >
                          <Play className="h-2.5 w-2.5" />
                          {drill.shortLabel}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {!isExerciseMode && showPlayabilityDetail && activeLibrarySongId && (() => {
                  const activeSong = librarySongs.find((s) => s.id === activeLibrarySongId);
                  if (!activeSong) return null;
                  const profile = buildLearnerPlayabilityProfile(undefined, courseProgress);
                  const play = computeSongPlayability(activeSong, profile);
                  const tone = getPlayabilityTone(play.percentPlayable);
                  const bd = play.breakdown;
                  return (
                    <div className="space-y-2 border-b border-[#2b253d] bg-[#12101a] px-4 py-2.5 text-[11px] text-[#c6bed8]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className={`font-semibold tabular-nums ${tone.textCls}`}>
                            {play.percentPlayable}% jouable
                          </span>
                          {play.isExactFromScore && (
                            <span className="font-mono text-[10px] text-[#cfc6e6]">
                              {play.playableBars} jouables · {play.partialBars} partielles · {play.hardBars} difficiles
                            </span>
                          )}
                          {play.blockers.length > 0 && (
                            <span className="text-amber-200/90">
                              Freins : {play.blockers.map((b) => `${b.label}${b.barCount ? ` (${b.barCount} m.)` : ''}`).join(' · ')}
                            </span>
                          )}
                        </div>
                        {play.bestPlayableRange && (
                          <button
                            type="button"
                            onClick={() => {
                              const api = apiRef.current;
                              const score = scoreRef.current;
                              if (!api || !score) return;
                              const idx = Math.max(0, Math.min(score.masterBars.length - 1, play.bestPlayableRange!.startBar - 1));
                              const mb = score.masterBars[idx];
                              if (mb) {
                                api.tickPosition = mb.start;
                              }
                            }}
                            className="rounded border border-[#8a4fd1]/50 bg-[#663399]/25 px-2 py-0.5 text-[10px] font-semibold text-[#e3d1f7] hover:bg-[#663399] hover:text-white"
                          >
                            Aller à la zone facile (m.{play.bestPlayableRange.startBar}–{play.bestPlayableRange.endBar})
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-[10px]">
                        <div className="rounded border border-[#2b253d] bg-[#0d0b12]/80 px-2.5 py-1.5">
                          <div className="flex justify-between font-medium">
                            <span>Difficulté (35%)</span>
                            <span className="font-mono text-white">{bd.difficultyScore}%</span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                            <div className="h-full bg-[#8a4fd1]" style={{ width: `${bd.difficultyScore}%` }} />
                          </div>
                        </div>
                        <div className="rounded border border-[#2b253d] bg-[#0d0b12]/80 px-2.5 py-1.5">
                          <div className="flex justify-between font-medium">
                            <span>Tempo (30%) · {bd.effectiveSongBpm}/{bd.comfortableBpm} BPM</span>
                            <span className="font-mono text-white">{bd.tempoScore}%</span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                            <div className="h-full bg-sky-400" style={{ width: `${bd.tempoScore}%` }} />
                          </div>
                        </div>
                        <div className="rounded border border-[#2b253d] bg-[#0d0b12]/80 px-2.5 py-1.5">
                          <div className="flex justify-between font-medium">
                            <span>Techniques & Gammes (35%) · {bd.scalesMasteredCount} g.</span>
                            <span className="font-mono text-white">{bd.techniquesScore}%</span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                            <div className="h-full bg-emerald-400" style={{ width: `${bd.techniquesScore}%` }} />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {isExerciseMode && tracks.length > 1 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2b253d] bg-[#12101a] px-4 py-2 text-[11px]">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="mr-1 font-medium text-[#a39bb8] whitespace-nowrap">
                        Instruments :
                      </span>
                      {tracks.map((tr) => {
                        const cfg = configs[tr.index];
                        const isMuted = Boolean(cfg?.muted);
                        const roleLabel =
                          cfg?.role === 'bass'
                            ? 'Basse'
                            : cfg?.role === 'drums'
                            ? 'Batterie'
                            : cfg?.role === 'guitar'
                            ? 'Guitare'
                            : tr.name?.trim() || `Piste ${tr.index + 1}`;
                        const shortName =
                          roleLabel.length > 18 ? `${roleLabel.slice(0, 17)}…` : roleLabel;
                        return (
                          <button
                            key={tr.index}
                            type="button"
                            onClick={() =>
                              handleUpdateTrackConfig(tr.index, { muted: !isMuted, solo: false }, false)
                            }
                            aria-pressed={!isMuted}
                            title={
                              isMuted
                                ? `Activer ${tr.name || roleLabel} dans l’audio`
                                : `Couper ${tr.name || roleLabel}`
                            }
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-medium transition-colors whitespace-nowrap ${
                              !isMuted
                                ? cfg?.role === 'bass'
                                  ? 'border-[#8a4fd1] bg-[#663399]/35 text-white'
                                  : 'border-[#3e3459] bg-[#1e1a2b] text-[#e3d1f7]'
                                : 'border-[#252035] bg-transparent text-[#6f6687] line-through hover:text-[#b8b0cc]'
                            }`}
                          >
                            {!isMuted ? (
                              <Volume2 className="h-3 w-3 shrink-0" />
                            ) : (
                              <VolumeX className="h-3 w-3 shrink-0" />
                            )}
                            <span>{shortName}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleApplyBandMixPreset('bass_only')}
                        className="rounded border border-[#2b253d] bg-[#161320] px-2 py-1 text-[10px] font-medium text-[#c6bed8] hover:text-white whitespace-nowrap"
                      >
                        Basse seule
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyBandMixPreset('bass_drums')}
                        className="rounded border border-sky-500/40 bg-sky-500/10 px-2 py-1 text-[10px] font-medium text-sky-200 hover:bg-sky-500/25 hover:text-white whitespace-nowrap"
                      >
                        Basse + Batt.
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyBandMixPreset('full_band')}
                        className="rounded border border-[#8a4fd1]/50 bg-[#663399]/20 px-2 py-1 text-[10px] font-semibold text-[#e3d1f7] hover:bg-[#663399] hover:text-white whitespace-nowrap"
                      >
                        Tout le groupe
                      </button>
                    </div>
                  </div>
                )}

                {isExerciseMode && showTuner && (
                  <div className="border-b border-[#2b253d] bg-[#0d0b12] p-3">
                    <BassTunerStrip
                      open={showTuner}
                      expectedNote={
                        snapshot.beat && !snapshot.beat.isRest ? snapshot.beat.notes[0] ?? null : null
                      }
                      isRest={Boolean(snapshot.beat?.isRest)}
                      onClose={() => setShowTuner(false)}
                      onLiveMatchChange={handleLiveMatchChange}
                    />
                  </div>
                )}

                {showLyrics && hasLyrics && lyricPhrases.length > 0 && (
                  <LiveLyricsBar
                    phrases={lyricPhrases}
                    currentTick={currentTick}
                    darkScore={scoreTheme === 'dark'}
                    offsetTicks={activeLyricOffsetTicks}
                    barDurationTicks={activeBarDurationTicks}
                    onChangeOffsetTicks={handleChangeLyricOffsetTicks}
                    onSeekToTick={(tick) => {
                      const api = apiRef.current;
                      if (!api) return;
                      lastManualSeekAtRef.current = performance.now();
                      prevLoopTickRef.current = null;
                      lastMetronomeSlotRef.current = null;
                      lastLiveTickRef.current = tick;
                      setCurrentTick(tick);
                      api.tickPosition = tick;
                    }}
                  />
                )}

                <div
                  ref={scoreHostRef}
                  className={`relative isolate z-0 overflow-auto p-3 transition-colors ${
                    scoreTheme === 'dark'
                      ? 'bg-[#18181b] text-[#f0f0f4]'
                      : 'bg-[#faf9fc] text-[#14111b]'
                  } ${
                    isExerciseMode
                      ? 'h-[62vh] min-h-[380px] max-h-[720px]'
                      : 'h-[60vh] min-h-[440px] max-h-[820px]'
                  }`}
                >
                  <div className="relative">
                    <div ref={alphaTabHostRef} className="at-wrap" data-score-theme={scoreTheme} />
                    {showLyrics && hasLyrics && effectiveLyricCues.length > 0 && lyricsSystems.length > 0 && (
                      <ScoreLyricsOverlay
                        systems={lyricsSystems}
                        cues={effectiveLyricCues}
                        currentTick={midiTickToScoreTick(apiRef.current?.tickCache, currentTick)}
                        darkScore={scoreTheme === 'dark'}
                        onSeekToTick={(scoreTick) => {
                          const api = apiRef.current;
                          if (!api) return;
                          const midiTick = scoreTickToMidiTick(
                            api.tickCache,
                            scoreRef.current,
                            scoreTick
                          );
                          lastManualSeekAtRef.current = performance.now();
                          prevLoopTickRef.current = null;
                          lastMetronomeSlotRef.current = null;
                          lastLiveTickRef.current = midiTick;
                          setCurrentTick(midiTick);
                          api.tickPosition = midiTick;
                        }}
                      />
                    )}
                  </div>
                  {!activeLibrarySongId && !isExerciseMode && !activeOpenStringLabel && !loadingSongLabel && (
                    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-[#120f1b] px-6 text-center text-[#d6cfe6]">
                      <GalluAvatar size="lg" pose="coach" />
                      <div className="max-w-md space-y-1.5">
                        <h3 className="font-['Outfit'] text-lg font-bold text-white">
                          Bibliothèque vierge prête pour vos nouveaux fichiers
                        </h3>
                        <p className="text-xs leading-relaxed text-[#a39bb8]">
                          Cliquez sur <span className="font-semibold text-white">Importer</span> en haut à droite pour ajouter un morceau Songsterr (.har / .json) ou une partition locale (.gp, .musicxml, .atx), ouvrez le Parcours (théorie &amp; gammes), ou lancez un exercice sur cordes à vide.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveView('parcours')}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#8a4fd1]/50 bg-[#663399]/20 px-3.5 py-2 text-xs font-semibold text-[#e3d1f7] hover:bg-[#663399]/35"
                        >
                          Ouvrir le Parcours &amp; Gammes
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenStringPanelOpen(true);
                            handleStartGlobalOpenStringDrill('open-two-sixteenths-eighth', 4);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Cordes à vide (2 doubles + croche)
                        </button>
                      </div>
                    </div>
                  )}
                  {loadingSongLabel && (
                    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-[#161320]/90 backdrop-blur-[2px]">
                      <GalluAvatar size="lg" pose="play" />
                      <div className="flex items-center gap-2 text-sm font-semibold text-white">
                        <Loader2 className="h-4 w-4 animate-spin text-[#c9a7eb]" />
                        Chargement de {loadingSongLabel}…
                      </div>
                    </div>
                  )}
                  {countingIn && (
                    <div
                      className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center bg-[#120e1c]/70 backdrop-blur-[2px]"
                      role="status"
                      aria-live="polite"
                    >
                      <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#4a3f66] bg-[#161320]/95 px-8 py-6 text-center shadow-2xl">
                        <GalluAvatar size="lg" pose="play" />
                        <div className="text-xs font-medium text-[#c9a7eb]">
                          Décompte · {targetBpm} BPM
                        </div>
                        <div className="font-['Outfit'] text-6xl font-bold leading-none text-white tabular-nums">
                          {Math.max(1, Math.min(snapshot.beatsPerBar || 4, snapshot.beatInBar + 1))}
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          {Array.from({ length: Math.max(1, snapshot.beatsPerBar || 4) }).map(
                            (_, bi) => (
                              <span
                                key={bi}
                                className={`h-2.5 w-8 rounded-full transition-colors ${
                                  bi <= snapshot.beatInBar ? 'bg-[#8a4fd1]' : 'bg-[#2b253d]'
                                }`}
                              />
                            )
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={cancelActiveCountIn}
                          className="mt-1 rounded-lg border border-[#3a3154] px-3 py-1 text-[11px] font-medium text-[#cfc8df] hover:bg-[#1e1a2b] hover:text-white"
                        >
                          Annuler
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {showScoreSurface && showMixer && (
                <TrackMixerPanel
                  tracks={tracks}
                  configs={configs}
                  visibleTrackIndexes={visibleTrackIndexes}
                  focusTrackIndex={focusTrackIndex}
                  masterVolume={masterVolume}
                  masteringPreset={masteringPreset}
                  onMasteringPresetChange={handleMasteringPresetChange}
                  onMasterVolumeChange={handleMasterVolumeChange}
                  onToggleTrackVisible={handleToggleTrackVisible}
                  onSelectFocusTrack={handleSelectFocusTrack}
                  onUpdateTrackConfig={handleUpdateTrackConfig}
                  onClose={() => setShowMixer(false)}
                />
              )}
            </section>
          </div>
        </div>

        {/* View 2: Persistent Folder / Style / Artist Library Browser */}
        {activeView === 'library' && (
          <LibraryBrowserView
            folders={folders}
            songs={librarySongs}
            activeLibrarySongId={activeLibrarySongId}
            onPlaySong={(song) => void playLibrarySong(song)}
            onCreateFolder={async (name) => {
              const folder: LibraryFolder = {
                id: `folder-${Date.now()}`,
                name,
                createdAt: Date.now(),
              };
              await saveLibraryFolder(folder);
              setFolders((prev) => [...prev, folder]);
            }}
            onDeleteFolder={async (folderId) => {
              await deleteLibraryFolder(folderId);
              setFolders((prev) => prev.filter((f) => f.id !== folderId));
            }}
            onToggleFavorite={async (songId) => {
              const target = librarySongs.find((s) => s.id === songId);
              if (!target) return;
              const updated: LibrarySong = { ...target, favorite: !target.favorite };
              await saveLibrarySong(updated);
              setLibrarySongs((prev) => prev.map((s) => (s.id === songId ? updated : s)));
            }}
            onUpdateSongMeta={async (songId, patch) => {
              const target = librarySongs.find((s) => s.id === songId);
              if (!target) return;
              const updated: LibrarySong = { ...target, ...patch };
              await saveLibrarySong(updated);
              setLibrarySongs((prev) => prev.map((s) => (s.id === songId ? updated : s)));
            }}
            onDeleteSong={async (songId) => {
              const target = librarySongsRef.current.find((s) => s.id === songId);
              if (!target) return;
              const trashed: LibrarySong = { ...target, deletedAt: Date.now() };
              await saveLibrarySong(trashed);
              setLibrarySongs((prev) => {
                const next = prev.map((s) => (s.id === songId ? trashed : s));
                librarySongsRef.current = next;
                return next;
              });
              if (activeLibrarySongId === songId) {
                setActiveLibrarySongId(null);
              }
              setNotice(`« ${target.title} » déplacé dans la corbeille.`);
            }}
            onRestoreSong={async (songId) => {
              const target = librarySongsRef.current.find((s) => s.id === songId);
              if (!target) return;
              const restored: LibrarySong = { ...target, deletedAt: undefined };
              await saveLibrarySong(restored);
              setLibrarySongs((prev) => {
                const next = prev.map((s) => (s.id === songId ? restored : s));
                librarySongsRef.current = next;
                return next;
              });
              setNotice(`« ${target.title} » restauré dans la bibliothèque.`);
            }}
            onPermanentDeleteSong={async (songId) => {
              await deleteLibrarySong(songId);
              setLibrarySongs((prev) => {
                const next = prev.filter((s) => s.id !== songId);
                librarySongsRef.current = next;
                return next;
              });
            }}
            onEmptyTrash={async () => {
              const ids = librarySongsRef.current.filter((s) => s.deletedAt).map((s) => s.id);
              await deleteLibrarySongsBatch(ids);
              setLibrarySongs((prev) => {
                const next = prev.filter((s) => !s.deletedAt);
                librarySongsRef.current = next;
                return next;
              });
            }}
            onImportBackupJson={async (rawText) => {
              const backup = parseLibraryBackupJson(rawText);
              const existingFolderIds = new Set(folders.map((f) => f.id));
              const newFolders = backup.folders.filter((f) => !existingFolderIds.has(f.id));

              const currentSongs = [...librarySongsRef.current];
              const newSongs: LibrarySong[] = [];
              for (const s of backup.songs) {
                if (currentSongs.some((ex) => ex.id === s.id)) continue;
                const dup = findDuplicateSong(currentSongs, {
                  title: s.title,
                  artist: s.artist,
                  songsterrSongId: s.songsterrSongId,
                  payload: s.payload,
                });
                if (dup) continue;
                newSongs.push(s);
                currentSongs.push(s);
              }

              await saveLibraryBatch(newFolders, newSongs);
              if (newFolders.length > 0) {
                setFolders((prev) => [...prev, ...newFolders].sort((a, b) => a.createdAt - b.createdAt));
              }
              if (newSongs.length > 0) {
                setLibrarySongs((prev) => {
                  const next = [...newSongs, ...prev].sort((a, b) => b.createdAt - a.createdAt);
                  librarySongsRef.current = next;
                  return next;
                });
              }
              setNotice(
                `Sauvegarde restaurée : ${newFolders.length} nouveau(x) dossier(s), ${newSongs.length} nouveau(x) morceau(x).`
              );
            }}
            batchReport={batchReport}
            onDismissBatchReport={() => setBatchReport(null)}
          />
        )}
      </main>

      {/* Redesigned Studio Bottom Transport Dock */}
      {showScoreSurface && (
        <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-[#2b253d] bg-[#12101a]/95 backdrop-blur-xl shadow-[0_-10px_32px_rgba(0,0,0,0.48)]">
          {/* Interactive top scrub/progress bar */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Position de lecture"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={
              snapshot.endMs > 0
                ? Math.min(100, Math.round((snapshot.currentMs / snapshot.endMs) * 100))
                : snapshot.totalBars > 0
                ? Math.min(100, Math.round((snapshot.barIndex / Math.max(1, snapshot.totalBars)) * 100))
                : 0
            }
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              if (rect.width <= 0) return;
              handleSeekByRatio((e.clientX - rect.left) / rect.width);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                handleSeekByRatio(
                  (snapshot.endMs > 0 ? snapshot.currentMs / snapshot.endMs : snapshot.barIndex / Math.max(1, snapshot.totalBars)) + 0.05
                );
              } else if (e.key === 'ArrowLeft') {
                handleSeekByRatio(
                  (snapshot.endMs > 0 ? snapshot.currentMs / snapshot.endMs : snapshot.barIndex / Math.max(1, snapshot.totalBars)) - 0.05
                );
              }
            }}
            className="group relative h-1.5 w-full cursor-pointer bg-[#201b2f] transition-[height] hover:h-2 focus-visible:outline-none"
            title="Cliquez pour déplacer la lecture dans le morceau"
          >
            <div
              className="h-full bg-gradient-to-r from-[#663399] via-[#8a4fd1] to-[#c9a7eb] transition-[width] duration-150"
              style={{
                width: `${
                  snapshot.endMs > 0
                    ? Math.max(0, Math.min(100, (snapshot.currentMs / snapshot.endMs) * 100))
                    : snapshot.totalBars > 0
                    ? Math.max(0, Math.min(100, (snapshot.barIndex / Math.max(1, snapshot.totalBars)) * 100))
                    : 0
                }%`,
              }}
            />
          </div>

          <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-5 py-2.5">
            {/* Left zone: Transport cluster + crisp tabular readouts */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleJumpToStart}
                  disabled={!playerReady || tracks.length === 0}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#b8b0cc] transition-colors hover:bg-[#1e1a2b] hover:text-white disabled:opacity-35"
                  title={isLooping && hasRange ? 'Revenir au début de la boucle' : 'Revenir au début'}
                  aria-label="Revenir au début"
                >
                  <SkipBack className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    cancelActiveCountIn();
                    lastMetronomeSlotRef.current = null;
                    apiRef.current?.stop();
                    setIsPlaying(false);
                  }}
                  disabled={!playerReady || !soundFontReady || tracks.length === 0}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#2b253d] bg-[#1a1626] text-[#ede9f5] transition-colors hover:bg-[#272138] disabled:opacity-40"
                  title="Arrêter et revenir au début"
                  aria-label="Stop"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={handleTogglePlayPause}
                  disabled={!playerReady || !soundFontReady || youtubeBlockingPlay || tracks.length === 0}
                  className={`flex h-11 w-11 items-center justify-center rounded-full bg-[#663399] text-white transition-all hover:bg-[#7b42b5] disabled:opacity-40 ${
                    isPlaying ? 'ring-2 ring-[#c9a7eb]/45 ring-offset-2 ring-offset-[#12101a]' : ''
                  }`}
                  title={
                    youtubeBlockingPlay
                      ? 'Chargement de la vidéo en cours…'
                      : countingIn
                      ? 'Annuler le décompte'
                      : isPlaying
                      ? 'Pause'
                      : 'Lecture'
                  }
                  aria-label={
                    youtubeBlockingPlay
                      ? 'Chargement de la vidéo en cours'
                      : countingIn
                      ? 'Annuler le décompte'
                      : isPlaying
                      ? 'Pause'
                      : 'Lecture'
                  }
                >
                  {!soundFontReady || !playerReady || youtubeBlockingPlay ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : isPlaying || countingIn ? (
                    <Pause className="h-5 w-5 fill-current" />
                  ) : (
                    <Play className="h-5 w-5 fill-current ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleToggleLoop}
                  aria-pressed={isLooping}
                  disabled={!playerReady || tracks.length === 0}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors disabled:opacity-35 ${
                    isLooping
                      ? 'bg-[#663399]/35 text-[#e3d1f7] hover:bg-[#663399]/50'
                      : 'text-[#8f86a8] hover:bg-[#1e1a2b] hover:text-white'
                  }`}
                  title={isLooping ? 'Désactiver la boucle' : 'Répéter en boucle'}
                  aria-label={isLooping ? 'Désactiver la boucle' : 'Répéter en boucle'}
                >
                  <Repeat className="h-4 w-4" />
                </button>
              </div>

              <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-[#2b253d] text-xs text-[#a39bb8] whitespace-nowrap">
                <span className="font-mono text-white tabular-nums">
                  {formatTransportTime(snapshot.currentMs)}
                  <span className="text-[#6f6687]"> / {formatTransportTime(snapshot.endMs)}</span>
                </span>
                {snapshot.totalBars > 0 && (
                  <>
                    <span aria-hidden="true" className="text-[#4a4161]">
                      ·
                    </span>
                    <span className="font-mono text-[#d6cfe6] tabular-nums">
                      Mes. {snapshot.barIndex + 1}/{snapshot.totalBars}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Center zone: Live beat pulse indicator + clear state label */}
            <div className="hidden lg:flex items-center gap-3 text-xs text-[#b8b0cc] min-w-0">
              <div className="flex items-end gap-1 h-4" aria-hidden="true">
                {Array.from({ length: Math.min(8, Math.max(1, snapshot.beatsPerBar || 4)) }).map(
                  (_, idx) => {
                    const active = (isPlaying || countingIn) && snapshot.beatInBar === idx;
                    const isDownbeat = idx === 0;
                    return (
                      <span
                        key={idx}
                        className={`w-1 rounded-sm transition-transform duration-100 ${
                          active
                            ? isDownbeat
                              ? 'h-4 bg-[#e3c28d]'
                              : 'h-3.5 bg-[#c9a7eb]'
                            : isDownbeat
                            ? 'h-2.5 bg-[#3e3459]'
                            : 'h-1.5 bg-[#2a233d]'
                        }`}
                      />
                    );
                  }
                )}
              </div>
              <span className="truncate whitespace-nowrap">
                {countingIn
                  ? 'Décompte…'
                  : !soundFontReady
                  ? soundFontProgress !== null
                    ? `Chargement audio… ${soundFontProgress}%`
                    : 'Chargement audio…'
                  : !playerReady
                  ? 'Préparation…'
                  : youtubeBlockingPlay
                  ? youtubeReadyStatus.buffering
                    ? 'Chargement vidéo…'
                    : 'Initialisation vidéo…'
                  : isPlaying
                  ? isLooping
                    ? 'En boucle'
                    : 'En lecture'
                  : isLooping
                  ? 'Boucle prête'
                  : 'Prêt'}
              </span>
            </div>

            {/* Right zone: Tempo + Master Volume + Quick Mixer */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="flex items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => handleTargetBpmChange(Math.max(30, targetBpm - 5))}
                  className="rounded-md border border-[#2b253d] bg-[#1a1626] px-2 py-1 font-mono text-[11px] text-[#d6cfe6] hover:bg-[#272138] hover:text-white"
                  aria-label="Réduire de 5 BPM"
                >
                  -5
                </button>
                <input
                  type="range"
                  min={30}
                  max={240}
                  step={1}
                  value={targetBpm}
                  onChange={(e) => handleTargetBpmChange(Number(e.target.value))}
                  className="hidden md:block w-24 cursor-pointer accent-[#663399]"
                  aria-label="Tempo en battements par minute"
                />
                <button
                  type="button"
                  onClick={() => handleTargetBpmChange(Math.min(240, targetBpm + 5))}
                  className="rounded-md border border-[#2b253d] bg-[#1a1626] px-2 py-1 font-mono text-[11px] text-[#d6cfe6] hover:bg-[#272138] hover:text-white"
                  aria-label="Augmenter de 5 BPM"
                >
                  +5
                </button>
                <span className="min-w-[64px] text-right font-mono font-semibold text-white tabular-nums">
                  {targetBpm} BPM
                </span>
                {Math.abs(targetBpm - baseTempoBpm) >= 2 && (
                  <button
                    type="button"
                    onClick={() => handleTargetBpmChange(baseTempoBpm)}
                    className="hidden sm:inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-mono text-[10px] text-[#c9a7eb] hover:bg-[#1e1a2b] hover:text-white tabular-nums"
                    title={`Revenir au tempo d’origine (${baseTempoBpm} BPM)`}
                    aria-label="Réinitialiser le tempo"
                  >
                    <RotateCcw className="h-3 w-3" />
                    {Math.round((targetBpm / Math.max(1, baseTempoBpm)) * 100)}%
                  </button>
                )}
              </div>

              <div className="hidden sm:flex items-center gap-1.5 pl-3 border-l border-[#2b253d]">
                <button
                  type="button"
                  onClick={handleToggleMuteVolume}
                  className="rounded-md p-1.5 text-[#b8b0cc] hover:bg-[#1e1a2b] hover:text-white"
                  title={masterVolume > 0.01 && !synthMutedForYoutube ? 'Couper le son' : 'Rétablir le son'}
                  aria-label={masterVolume > 0.01 && !synthMutedForYoutube ? 'Couper le son' : 'Rétablir le son'}
                >
                  {masterVolume <= 0.01 || synthMutedForYoutube ? (
                    <VolumeX className="h-4 w-4 text-[#8f86a8]" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-[#c9a7eb]" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={synthMutedForYoutube ? 0 : masterVolume}
                  onChange={(e) => {
                    if (synthMutedForYoutube) setSynthMutedForYoutube(false);
                    handleMasterVolumeChange(Number(e.target.value));
                  }}
                  className="w-20 cursor-pointer accent-[#663399]"
                  aria-label="Volume principal"
                />
              </div>

              {tracks.length > 1 && (
                <button
                  type="button"
                  onClick={() => setShowMixer((v) => !v)}
                  aria-pressed={showMixer}
                  className={`hidden md:inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    showMixer
                      ? 'border-[#8a4fd1] bg-[#663399] text-white'
                      : 'border-[#2b253d] bg-[#1a1626] text-[#d6cfe6] hover:bg-[#272138] hover:text-white'
                  }`}
                  title="Ouvrir le mixeur des instruments"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Mixeur
                </button>
              )}
            </div>
          </div>
        </footer>
      )}

      {/* Single unified Import Modal (Songsterr v3.3 HAR/JSON + local GP/MusicXML/AlphaTex) */}
      <SongsterrHarModal
        open={harModalOpen}
        folders={folders}
        existingSongs={librarySongs}
        onClose={() => setHarModalOpen(false)}
        onPlayExistingSong={(song) => void playLibrarySong(song)}
        onImportLocalFiles={(files) => handleLocalFilesChange(files)}
        onSaveToLibrary={async (songData, newFolderName) => {
          const saved = await handleSaveSongToLibrary(songData, newFolderName);
          lastSavedSongIdRef.current = saved.id;
          setActiveLibrarySongId(saved.id);
          setPendingDraft(null);
          return saved;
        }}
        onPlayConverted={async ({
          title,
          musicXml,
          songJsonText,
          fileName,
          librarySongId,
          songsterrSongId,
        }) => {
          let parsedSongJson: SongsterrExportFile | null = null;
          let xmlToLoad = musicXml;
          if (songJsonText) {
            try {
              parsedSongJson = JSON.parse(songJsonText) as SongsterrExportFile;
              xmlToLoad = songsterrJsonToMusicXml(parsedSongJson);
            } catch {
              parsedSongJson = null;
            }
          }
          const savedMatch = librarySongId
            ? librarySongsRef.current.find((s) => s.id === librarySongId)
            : undefined;
          const bytes = new TextEncoder().encode(xmlToLoad);
          await loadScoreFromBytes(fileName, bytes, title, {
            source: 'har',
            librarySongId: librarySongId ?? lastSavedSongIdRef.current,
            songsterrSongId,
            fileFormat: 'musicxml',
            songsterrJson: parsedSongJson,
          });
          if (savedMatch) {
            const vids = extractYoutubeVideosFromSong(savedMatch);
            applyYoutubeContext(vids, {
              selectedVideoId: savedMatch.selectedYoutubeVideoId,
              offsetSec: savedMatch.youtubeOffsetSec,
              offsetByVideoId: savedMatch.youtubeOffsetByVideoId,
              syncPointsMap: savedMatch.youtubeSyncPoints,
            });
          } else if (parsedSongJson?.song?.videos?.length) {
            const jsonVids = parsedSongJson.song.videos.filter(
              (v): v is SongYoutubeVideo => Boolean(v && typeof v.videoId === 'string')
            );
            const jsonSyncMap: Record<string, SongVideoSyncPoint[]> = {
              ...((parsedSongJson.song as { videoSyncPoints?: Record<string, SongVideoSyncPoint[]> }).videoSyncPoints ?? {}),
            };
            applyYoutubeContext(jsonVids, { syncPointsMap: jsonSyncMap });
          } else {
            applyYoutubeContext([]);
          }
          setActiveView('practice');
        }}
      />

      {/* Save Currently Loaded Score into Folder Modal */}
      {pendingDraft && (
        <SaveToLibraryModal
          open={saveModalOpen}
          folders={folders}
          defaultTitle={pendingDraft.title}
          defaultArtist={pendingDraft.artist}
          defaultTempoBpm={pendingDraft.tempoBpm}
          onClose={() => setSaveModalOpen(false)}
          onConfirm={async ({ title, artist, style, difficulty, folderId, newFolderName }) => {
            const saved = await handleSaveSongToLibrary(
              {
                title,
                artist,
                style,
                folderId,
                difficulty,
                mastery: 'nouveau',
                favorite: false,
                tempoBpm: pendingDraft.tempoBpm,
                tuningLabel: pendingDraft.tuningLabel,
                measureCount: pendingDraft.measureCount,
                trackCount: pendingDraft.trackCount,
                hasBassTrack: pendingDraft.hasBassTrack,
                source: pendingDraft.source,
                fileFormat: pendingDraft.fileFormat,
                fileName: pendingDraft.fileName,
                songsterrSongId: pendingDraft.songsterrSongId,
                payload: pendingDraft.payload,
                songsterrJsonPayload: pendingDraft.songsterrJsonPayload,
              },
              newFolderName
            );
            setActiveLibrarySongId(saved.id);
            setPendingDraft(null);
            setScoreTitle(title);
          }}
        />
      )}
      {/* Gallu Tool Presentation Modal */}
      <GalluTourModal
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        onNavigate={(view) => {
          setActiveView(view);
        }}
      />
    </div>
  );
}
