import * as alphaTab from '@coderline/alphatab';
import {
  ArrowLeft,
  CalendarDays,
  House,
  Loader2,
  Music2,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SlidersHorizontal,
  Dumbbell,
  Youtube,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BassTunerStrip, LiveNoteMatchStatus } from './components/BassTunerStrip';
import { galluMascot } from './components/GalluGuide';
import { ImportDialog, type ImportReport } from './components/ImportDialog';
import { MetronomeSettings, PlayerSettings, SettingsRange, SettingsSection, SettingsSelect, SettingsSwitch, SpeedTrainerSettings } from './components/PlayerSettings';
import { ProgrammeScreen } from './screens/ProgrammeScreen';
import { FreePlayer } from './components/FreePlayer';
import { usePracticeClock } from './features/pedagogy/usePracticeClock';
import { RatingBar } from './components/RatingBar';
import { FREE_SESSION, loadLastSteps, pathStatus, practicePaths, stepsOf } from './features/pedagogy/practicePaths';
import { wholeRhythmTex } from './lib/songCoach';
import { PathScreen } from './screens/PathScreen';
import { SessionScreen } from './screens/SessionScreen';
import { SongsScreen } from './screens/SongsScreen';
import { TodayScreen } from './screens/TodayScreen';
import { ToolsScreen, type ToolId } from './screens/ToolsScreen';
import { buildExerciseContext, findSession, slowerBpm, startingBpm } from './features/pedagogy/sessionSteps';
import { useCourse } from './features/pedagogy/useCourse';
import { LibraryBrowserView } from './components/LibraryBrowserView';
import {
  ActiveBeatSnapshot,
  Fretboard,
  SpeedTrainerConfig,
} from './components/Fretboard';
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
  type PathStep,
  type PracticePath,
} from './features/pedagogy/courseModel';
import {
  CourseProgressState,
  loadCourseProgress,
  saveCourseProgress,
  setExerciseOutcome,
  type DueReviewItem,
  type ExerciseOutcome,
} from './features/pedagogy/courseProgressStore';
import {
  buildOpenStringAlphaTexFromScore,
} from './features/pedagogy/alphaTexPedagogy';
import {
  extractRhythmBarsFromScore,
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
  buildDrumPreviewMidiFile,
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
import { playBassReferenceMidi } from './lib/bassTonePlayer';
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
import { loadSyllableDictionary } from './lib/syllableJoiner';
import {
  SongsterrExportFile,
  songsterrJsonToMusicXml,
  SongVideoSyncPoint,
  SongYoutubeVideo,
} from './lib/songsterrJson';

/** Songsterr captures: HAR, unified export or raw track JSON (all handled by parseSongsterrHar) */
const SONGSTERR_FILE_RE = /\.(har|txt|json)$/i;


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

  const pendingScoreRenderRef = useRef<{
    score: alphaTab.model.Score;
    visible: number[];
  } | null>(null);
  const needsVisibleRerenderRef = useRef<boolean>(false);

  const [activeView, setActiveView] = useState<
    'home' | 'parcours' | 'programme' | 'library' | 'tools' | 'practice'
  >('home');
  const [sessionId, setSessionId] = useState('');
  const [tool, setTool] = useState<ToolId | null>(null);
  const [review, setReview] = useState<DueReviewItem | null>(null);
  /** Parcours libre ouvert, et exercice en cours dans ce parcours. */
  const [path, setPath] = useState<{ id: PracticePath['id']; stepId?: string; from?: { id: PracticePath['id']; stepId: string } } | null>(null);
  const [free, setFree] = useState<{ step: PathStep; index: number; slowed: boolean } | null>(null);
  const [songBack, setSongBack] = useState<'parcours' | 'library' | 'tools'>('library');
  const [importOpen, setImportOpen] = useState(false);
  /** Chaque ouverture prend un numéro : un chargement plus ancien qui se termine tard ne remplace plus l'écran en cours. */
  const loadTokenRef = useRef(0);
  const [toolsOpen, setToolsOpen] = useState(false);
  /** Écran d'où la séance a été ouverte : « Quitter » y ramène. */
  const [sessionFrom, setSessionFrom] = useState<'home' | 'programme'>('home');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [advancedLibrary, setAdvancedLibrary] = useState(false);
  const course = useCourse();
  const [folders, setFolders] = useState<LibraryFolder[]>([]);
  const [librarySongs, setLibrarySongs] = useState<LibrarySong[]>([]);
  const [activeLibrarySongId, setActiveLibrarySongId] = useState<string | null>(null);

  const [scoreTitle, setScoreTitle] = useState<string>('Aucune partition chargée');
  const [scoreSubtitle, setScoreSubtitle] = useState<string>(
    'Aucune chanson ouverte'
  );
  const [tracks, setTracks] = useState<alphaTab.model.Track[]>([]);
  const [configs, setConfigs] = useState<Record<number, TrackAdaptationConfig>>({});
  const [visibleTrackIndexes, setVisibleTrackIndexes] = useState<number[]>([]);
  const [focusTrackIndex, setFocusTrackIndex] = useState<number>(0);

  const [showFretboard, setShowFretboard] = useState(true);
  const [showMixer, setShowMixer] = useState(false);
  const [showTuner, setShowTuner] = useState(false);
  const [showYoutube, setShowYoutube] = useState(false);
  const [measureSpacingMode, setMeasureSpacingMode] = useState<'wide' | 'normal' | 'auto'>('normal');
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
  const loopSeekAtRef = useRef<number>(0);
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


  const [courseProgress, setCourseProgress] = useState<CourseProgressState>(() =>
    loadCourseProgress()
  );
  const [activeExercise, setActiveExercise] = useState<ActiveCourseExerciseContext | null>(
    null
  );

  useEffect(() => {
    saveCourseProgress(courseProgress);
  }, [courseProgress]);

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
    (rawScore: alphaTab.model.Score, sourceHint?: string, staffMode: ScoreStaffMode = scoreStaffModeRef.current): alphaTab.model.Score | null => {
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
      applyScoreStaffMode(rawScore, api.settings, staffMode, showTabRhythmRef.current);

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
      loadTokenRef.current++;
      pendingPassageRef.current = null;
      // Sinon les paroles du dernier morceau ouvert s'affichent sous l'exercice.
      activeSongJsonRef.current = null;
      try {
        const importer = new alphaTab.importer.AlphaTexImporter();
        // Le tempo écrit ne suivrait pas la vitesse choisie : on le masque
        api.settings.notation.elements.set(alphaTab.NotationElement.EffectTempo, false);
        importer.initFromString(ctx.alphaTex, api.settings);
        const parsedScore = importer.readScore();

        practiceModeRef.current = 'bass';
        // Sans batterie, c'est le métronome qui donne les temps : plusieurs consignes demandent de « suivre le clic ».
        const hasDrums = parsedScore.tracks.some((t) => t.staves.some((x) => x.isPercussion));
        setMetronomeOn(!hasDrums);
        metronomeOnRef.current = !hasDrums;
        // Lire la portée commence en semaine 3 : elle s'affiche alors sans réglage à faire.
        const readsStaff = ctx.weekNum >= 3 && ctx.exerciseKey?.endsWith('-lecture');
        const adapted = loadAdaptedScore(parsedScore, `${ctx.sessionId} — ${ctx.exerciseName}`, readsStaff ? 'both' : undefined);
        if (!adapted) return;

        // La vidéo d'une chanson ne doit pas continuer sous un exercice.
        setShowYoutube(false);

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

        // Toutes les pistes d'un exercice s'entendent : basse, et parfois accords et batterie.
        const nextConfigs: Record<number, TrackAdaptationConfig> = { ...configsRef.current };
        for (const tr of adapted.tracks) {
          const c = nextConfigs[tr.index];
          if (c) nextConfigs[tr.index] = { ...c, muted: false, solo: false, volume: 1 };
        }
        configsRef.current = nextConfigs;
        setConfigs(nextConfigs);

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
        setActiveExercise(ctx);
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
        /** Faux si l'utilisateur a ouvert autre chose pendant le chargement. */
        stillWanted?: () => boolean;
      }
    ) => {
      const api = apiRef.current;
      if (!api) return;
      setError('');
      setNotice('');

      try {
        api.settings.notation.elements.set(alphaTab.NotationElement.EffectTempo, true);
        const parsedSongJson: SongsterrExportFile | null = options?.songsterrJson ?? null;
        let parsedScore: alphaTab.model.Score;
        if (options?.fileFormat === 'alphatex') {
          const importer = new alphaTab.importer.AlphaTexImporter();
          importer.initFromString(new TextDecoder().decode(bytes), api.settings);
          parsedScore = importer.readScore();
        } else {
          parsedScore = alphaTab.importer.ScoreLoader.loadScoreFromBytes(bytes, api.settings);
        }

        if (parsedScore.tracks.length === 0 || parsedScore.masterBars.length === 0) {
          throw new Error(`« ${fileName} » ne contient aucune piste ou mesure lisible.`);
        }

        if (parsedSongJson && hasAvailableLyrics(null, parsedSongJson)) {
          await loadSyllableDictionary();
        }

        if (options?.stillWanted && !options.stillWanted()) return;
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

        setActiveLibrarySongId(options?.librarySongId ?? null);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : String(cause));
      }
    },
    [applyYoutubeContext, loadAdaptedScore]
  );

  /** Passage à boucler. Appliqué tout de suite, puis de nouveau quand le son est prêt (il remet tout à zéro). */
  const pendingPassageRef = useRef<{ startBar: number; endBar: number } | null>(null);
  const applyPassage = useCallback(() => {
    const api = apiRef.current;
    const score = scoreRef.current;
    const passage = pendingPassageRef.current;
    if (!api || !score || !passage || score.masterBars.length === 0) return;
    const last = score.masterBars.length - 1;
    const first = score.masterBars[Math.max(0, Math.min(last, passage.startBar - 1))];
    const end = score.masterBars[Math.max(0, Math.min(last, passage.endBar - 1))];
    const range = new alphaTab.synth.PlaybackRange();
    range.startTick = scoreTickToMidiTick(api.tickCache, score, first.start);
    range.endTick = Math.max(range.startTick + 240, scoreTickToMidiTick(api.tickCache, score, end.start) + end.calculateDuration());
    api.playbackRange = range;
    api.isLooping = true;
    api.tickPosition = range.startTick;
    lastLiveTickRef.current = range.startTick;
    setCurrentTick(range.startTick);
    setHasRange(true);
    setIsLooping(true);
    // La vidéo suit la partition : on lui redonne la position une fois celle-ci mise à jour
    window.setTimeout(() => setTabSeekSeq((n) => n + 1), 250);
  }, []);

  const playLibrarySong = useCallback(
    async (
      song: LibrarySong,
      targetRange?: { startBar: number; endBar: number; label?: string }
    ) => {
      const api = apiRef.current;
      if (!api) return;
      const token = ++loadTokenRef.current;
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
      // Rien ne doit rester de l'exercice ou de la boucle précédente
      pendingMidiRestoreRef.current = null;
      pendingPassageRef.current = null;
      api.playbackRange = null;
      api.isLooping = false;
      setHasRange(false);
      setIsLooping(false);
      // Immediately reflect selected song & switch view so the previous song never flashes!
      setActiveLibrarySongId(song.id);
      setScoreTitle(song.title);
      setScoreSubtitle(`${song.artist} · Chargement de la partition…`);
      setLoadingSongLabel(`${song.title} — ${song.artist}`);
      setActiveExercise(null);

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
          stillWanted: () => loadTokenRef.current === token,
        });
        if (loadTokenRef.current !== token) return;

        const loadedScore = scoreRef.current;
        if (loadedScore) {
          if (targetRange && targetRange.startBar >= 1 && loadedScore.masterBars.length > 0) {
            pendingPassageRef.current = targetRange;
            applyPassage();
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
    [applyPassage, applyYoutubeContext, cancelActiveCountIn, extractYoutubeVideosFromSong, loadScoreFromBytes]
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
    // Le titre est déjà affiché au-dessus de la partition
    settings.notation.elements.set(alphaTab.NotationElement.ScoreTitle, false);
    settings.notation.elements.set(alphaTab.NotationElement.ScoreArtist, false);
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
    settings.player.positionUpdateIntervalInMilliseconds = 20;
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
      }
    });

    api.soundFontLoaded.on(() => {
      if (cancelled) return;
      setSoundFontReady(true);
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
      if (!restore) {
        applyPassage();
        return;
      }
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
      // Boucle avec vidéo : on ramène partition et vidéo ensemble, juste avant la fin du passage
      const loopRange = api.isLooping && ytControllerRef.current ? api.playbackRange : null;
      if (
        loopRange &&
        !isSeekEvent &&
        api.playerState === alphaTab.synth.PlayerState.Playing &&
        args.currentTick >= loopRange.endTick - 200 &&
        performance.now() - loopSeekAtRef.current > 1000
      ) {
        loopSeekAtRef.current = performance.now();
        suppressYtSeekUntilRef.current = 0;
        ytSmoothedErrRef.current = 0;
        const target = loopRange.startTick;
        // Hors de l'événement en cours, sinon alphaTab ignore la nouvelle position
        window.setTimeout(() => {
          api.tickPosition = target;
        }, 0);
        return;
      }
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

    const bootToken = loadTokenRef.current;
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
        if (initialSong && loadTokenRef.current === bootToken) {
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
            stillWanted: () => loadTokenRef.current === bootToken,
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
    const focusTrack = scoreRef.current?.tracks[focusTrackIndexRef.current];
    const focusCfg = configsRef.current[focusTrackIndexRef.current];
    if (!focusTrack?.staves[0]?.isPercussion && focusCfg?.role !== 'drums') {
      // Own audio output: works without a score, during playback, and while a video mutes the synth
      playBassReferenceMidi(midi, 1.4, 0.4);
      return;
    }
    const api = apiRef.current;
    if (!api?.player || !soundFontReady) return;
    api.player.playOneTimeMidiFile(buildDrumPreviewMidiFile(midi));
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

  function handleMasterVolumeChange(nextVolume: number) {
    if (nextVolume > 0.01) {
      lastNonZeroVolumeRef.current = nextVolume;
    }
    setMasterVolume(nextVolume);
    if (apiRef.current && !synthMutedForYoutube) {
      apiRef.current.masterVolume = nextVolume;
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

    // Laisse à la vidéo le temps de rejoindre le début de la boucle
    const sinceLoop = now - loopSeekAtRef.current;
    if (sinceLoop < 500 || (sinceLoop < 4000 && absErr > 1.15)) return;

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
    // Au retour de boucle, la vidéo charge un instant : ce n'est pas une vraie pause
    if (!ytPlaying && performance.now() - loopSeekAtRef.current < 2500) return;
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
    // Un vrai clic passe toujours, même juste après un retour de boucle
    loopSeekAtRef.current = 0;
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
      setNotice('La vidéo se prépare. Attends un instant.');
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
      // En 6/8, un temps compté vaut une croche : deux fois plus rapide que la noire.
      bpm: (targetBpmRef.current * (scoreRef.current?.masterBars[startBarIndex]?.timeSignatureDenominator ?? 4)) / 4,
      onVisualBeat: (beatIdx) => {
        setSnapshot((prev) => ({ ...prev, beatInBar: beatIdx }));
      },
      onComplete: () => {
        countInHandleRef.current = null;
        setCountingIn(false);
        lastMetronomeSlotRef.current = null;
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

  function handleLoopCurrentBar() {
    const api = apiRef.current;
    const score = scoreRef.current;
    if (!api || !score) return;

    const mb = score.masterBars[snapshot.barIndex];
    if (!mb) return;
    const range = new alphaTab.synth.PlaybackRange();
    range.startTick = scoreTickToMidiTick(api.tickCache, score, mb.start);
    range.endTick = range.startTick + mb.calculateDuration();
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
      const importer = new alphaTab.importer.AlphaTexImporter();
      importer.initFromString(alphaTex, api.settings);
      // Not a library song: drop its lyrics and video so they cannot play over the exercise
      activeSongJsonRef.current = null;
      applyYoutubeContext([]);
      practiceModeRef.current = 'bass';
      if (!loadAdaptedScore(importer.readScore(), label)) return;
      setActiveLibrarySongId(null);
      setScoreTitle(label);
      setScoreSubtitle(`Mode corde à vide universel · ${bpm} BPM · Mesures élargies`);
      setActiveView('practice');
    } catch (err) {
      setError(`Impossible de charger l’exercice corde à vide : ${err instanceof Error ? err.message : String(err)}`);
    }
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

  /** Garde le rythme du morceau, mais tout sur la corde de Mi à vide. */
  function handleConvertCurrentSongToOpenString() {
    const score = scoreRef.current;
    if (!score) return;
    // Pour une chanson importée, l'analyseur garde liaisons, doubles points et notes étouffées ; sinon, on lit la partition affichée.
    const imported = librarySongsRef.current.find((s) => s.id === activeLibrarySongId);
    const tex = (imported && wholeRhythmTex(imported)) || buildOpenStringAlphaTexFromScore(score, focusTrackIndexRef.current, 4, 0, 'all');
    if (!tex) {
      setError('Impossible d’extraire le rythme de ce morceau.');
      return;
    }
    if (activeLibrarySongId && !activeOpenStringLabel) {
      const currentSong = librarySongsRef.current.find((s) => s.id === activeLibrarySongId) ?? null;
      savedSongBeforeOpenRef.current = currentSong;
    }
    const bpm = Math.max(40, Math.round((score.tempo || 96) * 0.72));
    loadGlobalAlphaTexString(tex, `${scoreTitle} (corde à vide)`, bpm);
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
      setScoreSubtitle('Aucune chanson ouverte');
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
  ): Promise<ImportReport> {
    const added: LibrarySong[] = [];
    const existing: LibrarySong[] = [];
    const failed: ImportReport['failed'] = [];
    const warnings: string[] = [];
    const api = apiRef.current;
    if (!api) return { added, existing, warnings, failed: [{ fileName: 'Import', reason: 'le lecteur n’est pas encore prêt, réessaie' }] };
    for (const item of items) {
      const lower = item.fileName.toLowerCase();
      try {
        if (SONGSTERR_FILE_RE.test(lower)) {
          const text = new TextDecoder().decode(item.bytes);
          const candidates = parseSongsterrHar(text, item.fileName);
          for (const cand of candidates) {
            warnings.push(...(cand.warnings ?? []));
            const dup = findDuplicateSong(librarySongsRef.current, {
              title: cand.title,
              artist: cand.artist,
              songsterrSongId: cand.songId,
              payload: cand.musicXml,
            });
            if (dup) {
              existing.push(dup);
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
            added.push(saved);
          }
          continue;
        }

        let parsed: alphaTab.model.Score;
        let fileFormat: SongContentFormat = 'binary-base64';
        let payload = '';

        if (lower.endsWith('.atx')) {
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
          existing.push(dup);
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
        });
        added.push(saved);
      } catch (err) {
        failed.push({
          fileName: item.fileName,
          reason: err instanceof Error ? err.message : String(err),
        });
      }
    }

    return { added, existing, warnings, failed };
  }

  async function handleImportFiles(files: File[]): Promise<ImportReport> {
    const items = await Promise.all(
      files.map(async (file) => ({ fileName: file.name, bytes: new Uint8Array(await file.arrayBuffer()) }))
    );
    return batchImportEntries(items, files.some((f) => SONGSTERR_FILE_RE.test(f.name)) ? 'har' : 'local');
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

  const focusTrack = tracks[focusTrackIndex] ?? tracks[0] ?? null;
  const isExerciseMode = (activeView === 'parcours' || activeView === 'tools' || activeView === 'library') && activeExercise !== null;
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

  // Mesures larges pendant un exercice, disposition normale pour une chanson
  useEffect(() => {
    const mode = isExerciseMode || window.innerWidth < 640 ? 'wide' : 'normal';
    setMeasureSpacingMode(mode);
    applyMeasureSpacingToApi(mode);
  }, [isExerciseMode]);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(''), 6000);
    return () => window.clearTimeout(id);
  }, [notice]);

  // Espace = lecture / pause, sauf quand on écrit ou qu'un bouton a le focus
  const togglePlayRef = useRef(handleTogglePlayPause);
  togglePlayRef.current = handleTogglePlayPause;
  useEffect(() => {
    if (!showScoreSurface) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || (e.target as HTMLElement).closest('input,textarea,select,button,a,summary,[role="dialog"]')) return;
      e.preventDefault();
      togglePlayRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showScoreSurface]);

  /** Change d'écran en coupant toujours le son : plus de musique sans bouton pour l'arrêter. */
  const goTo = (view: typeof activeView) => {
    loadTokenRef.current++;
    cancelActiveCountIn();
    apiRef.current?.stop();
    setIsPlaying(false);
    if (showYoutube) setVideoOpen(false);
    setSettingsOpen(false);
    setShowTuner(false);
    setShowMixer(false);
    if (activeExercise) setActiveExercise(null);
    setReview(null);
    setPath(null);
    setFree(null);
    if (view === 'tools') setTool(null);
    if (view === 'library') setAdvancedLibrary(false);
    setActiveView(view);
    window.scrollTo({ top: 0 });
  };

  function setVideoOpen(open: boolean) {
    setShowYoutube(open);
    setSynthMutedForYoutube(open);
    const api = apiRef.current;
    if (!api) return;
    api.masterVolume = open ? 0 : masterVolumeRef.current > 0.01 ? masterVolumeRef.current : lastNonZeroVolumeRef.current || 0.9;
    if (!open) api.playbackSpeed = Math.max(0.25, Math.min(2, targetBpmRef.current / Math.max(1, baseTempoBpmRef.current)));
  }

  const openSession = (id: string, from: 'home' | 'programme' = 'home') => {
    setSessionFrom(from);
    goTo('parcours');
    setSessionId(id);
  };

  const openSong = (song: LibrarySong, range?: { startBar: number; endBar: number; label?: string }) => {
    setSongBack(activeView === 'parcours' ? 'parcours' : activeView === 'tools' ? 'tools' : 'library');
    setImportOpen(false);
    window.scrollTo({ top: 0 });
    void playLibrarySong(song, range);
  };

  const openReview = (item: DueReviewItem) => {
    const found = course.dataset && findSession(course.dataset, item.sessionId);
    const index = found ? found.session.exercices.findIndex((e) => e.id === item.exerciseKey) : -1;
    if (!found || index < 0 || !course.dataset) return;
    const ex = found.session.exercices[index];
    const bpm = startingBpm(courseProgress, item.sessionId, ex);
    goTo('tools');
    setReview(item);
    void handleOpenCourseExercise(buildExerciseContext(found.week, found.session, ex, bpm), bpm);
  };

  const rateReview = (outcome: ExerciseOutcome) => {
    if (review) handleCourseProgressChange((prev) => setExerciseOutcome(prev, review.sessionId, review.exerciseKey, outcome, review.exerciseName, targetBpm));
    goTo('home');
  };

  const paths = useMemo(() => (course.dataset ? practicePaths(course.dataset) : []), [course.dataset]);
  const activePath = paths.find((p) => p.id === path?.id);
  const songsPath = paths.find((p) => p.id === 'morceaux');
  /** Ouvre un parcours ; `stepId` absent : la prochaine étape ; null : la liste. */
  const openPath = (id: PracticePath['id'], stepId?: string | null, from?: { id: PracticePath['id']; stepId: string }) => {
    const target = paths.find((p) => p.id === id);
    // Tous les morceaux, fournis ou importés, vivent dans l'onglet Morceaux.
    goTo(id === 'morceaux' ? 'library' : 'tools');
    if (target) setPath({ id, stepId: stepId === null ? undefined : stepId ?? pathStatus(target, courseProgress, loadLastSteps()[id]).next.id, from });
  };
  const playFree = (step: PathStep, index: number, slowerThan?: number) => {
    const ex = step.exercices[index];
    const bpm = slowerThan ? slowerBpm(ex, slowerThan) : startingBpm(courseProgress, FREE_SESSION, ex);
    setFree({ step, index, slowed: Boolean(slowerThan) });
    window.scrollTo({ top: 0 });
    void handleOpenCourseExercise({
      weekNum: 0, sessionId: FREE_SESSION, exerciseKey: ex.id, exerciseName: `${step.nom} : ${ex.nom.charAt(0).toLowerCase()}${ex.nom.slice(1)}`,
      description: ex.description,
      paliers: ex.paliers.includes(bpm) ? ex.paliers : [...ex.paliers, bpm].sort((a, b) => a - b), activeBpm: bpm, alphaTex: ex.alphaTex,
    }, bpm);
  };
  const leaveFree = () => {
    handleExitCourseExercise();
    setFree(null);
    window.scrollTo({ top: 0 });
  };
  const rateFree = (outcome: ExerciseOutcome) => {
    if (!free) return;
    const ex = free.step.exercices[free.index];
    const bpm = targetBpm;
    handleCourseProgressChange((prev) => setExerciseOutcome(prev, FREE_SESSION, ex.id, outcome, ex.nom, bpm));
    if (outcome === 'difficile' && !free.slowed && slowerBpm(ex, bpm) < bpm) playFree(free.step, free.index, bpm);
    else leaveFree();
  };

  /** Retour d'un niveau dans un parcours : étape → liste (ou étape d'origine) → onglet. */
  const backFromPath = () => {
    if (path?.from) openPath(path.from.id, path.from.stepId);
    else if (path?.stepId) setPath({ id: path.id });
    else setPath(null);
    window.scrollTo({ top: 0 });
  };
  const leaveSong = () => (songBack === 'parcours' ? openSession(sessionId, sessionFrom) : goTo(songBack));

  /** Un seul retour pour le bouton du navigateur et le geste du téléphone. */
  const goBack = () => {
    if (settingsOpen) return setSettingsOpen(false);
    if (importOpen) return setImportOpen(false);
    if (free) return leaveFree();
    if (review) return goTo('home');
    if (activeView === 'practice') return leaveSong();
    if (activeView === 'parcours') return goTo(sessionFrom);
    if (isExerciseMode) return handleExitCourseExercise();
    if (path) return backFromPath();
    if (activeView === 'tools' && tool) return setTool(null);
    if (activeView === 'library' && advancedLibrary) return setAdvancedLibrary(false);
    goTo('home');
  };
  const goBackRef = useRef(goBack);
  goBackRef.current = goBack;
  const atHome = activeView === 'home' && !settingsOpen && !importOpen;
  const [backCount, setBackCount] = useState(0);
  useEffect(() => {
    // Hors de l'accueil, une entrée d'historique attend le prochain « retour » : il change d'écran au lieu de quitter l'application.
    if (!atHome && !(window.history.state as { bassCours?: boolean } | null)?.bassCours) window.history.pushState({ bassCours: true }, '');
  }, [atHome, backCount]);
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      if ((e.state as { bassCours?: boolean } | null)?.bassCours) return;
      goBackRef.current();
      setBackCount((n) => n + 1);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // À chaque changement d'écran, le lecteur d'écran et le clavier repartent du titre.
  useEffect(() => {
    const h1 = document.querySelector<HTMLElement>('main h1');
    if (!h1) return;
    h1.tabIndex = -1;
    h1.focus({ preventScroll: true });
  }, [activeView, path?.id, path?.stepId, tool, free, review]);

  // Tout ce qui se joue compte dans les jours joués : séance, parcours libre, révision ou chanson importée.
  usePracticeClock(
    activeView === 'parcours' || (activeView === 'practice' && songBack === 'parcours') ? sessionId : showScoreSurface ? FREE_SESSION : null,
    handleCourseProgressChange, isPlaying
  );

  const playLabel = countingIn ? 'Annuler le décompte' : isPlaying ? 'Pause' : 'Jouer';
  const playIcon = !soundFontReady || !playerReady || youtubeBlockingPlay
    ? <Loader2 className="h-5 w-5 animate-spin" />
    : isPlaying || countingIn ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />;
  const playDisabled = !playerReady || !soundFontReady || youtubeBlockingPlay || tracks.length === 0;
  const inSession = activeView === 'parcours';
  const showNav = !inSession && activeView !== 'practice' && !isExerciseMode;
  const fretboard = (
    <Fretboard focusTrack={activeView === 'practice' ? focusTrack : null} focusRole={configs[focusTrackIndex]?.role} snapshot={snapshot} liveMatchStatus={liveMatchStatus} onPreviewMidi={handlePreviewMidi} />
  );
  const NAV = [
    { view: 'home' as const, label: 'Aujourd’hui', icon: House },
    { view: 'tools' as const, label: 'S’entraîner', icon: Dumbbell },
    { view: 'library' as const, label: 'Morceaux', icon: Music2 },
    { view: 'programme' as const, label: 'Programme', icon: CalendarDays },
  ];

  const handleTrashSong = async (songId: string) => {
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
            };
  const handleRestoreSong = async (songId: string) => {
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
            };
  const handleEmptyTrash = async () => {
              const ids = librarySongsRef.current.filter((s) => s.deletedAt).map((s) => s.id);
              await deleteLibrarySongsBatch(ids);
              setLibrarySongs((prev) => {
                const next = prev.filter((s) => !s.deletedAt);
                librarySongsRef.current = next;
                return next;
              });
            };

  return (
    <div className={`min-h-screen bg-bg text-ink ${activeView === 'practice' ? 'pb-28' : inSession || free || review ? 'pb-24' : 'pb-24 md:pb-8'}`}>
      {showNav && (
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex min-h-16 max-w-[1120px] items-center justify-between gap-6 px-4 sm:px-6">
            <button type="button" onClick={() => goTo('home')} className="flex min-h-11 items-center gap-2.5">
              <img src={galluMascot} alt="" className="h-9 w-9 rounded-lg object-cover object-[58%_22%]" />
              <span className="font-['Outfit'] text-[18px] font-bold text-white">Bass Cours</span>
            </button>
            <nav aria-label="Navigation principale" className="hidden gap-1 md:flex">
              {NAV.map((n) => (
                <button key={n.view} type="button" onClick={() => goTo(n.view)} aria-current={activeView === n.view ? 'page' : undefined} className={`min-h-11 rounded-lg px-4 text-base font-medium ${activeView === n.view ? 'bg-raised text-white' : 'text-muted hover:text-white'}`}>
                  {n.label}
                </button>
              ))}
            </nav>
          </div>
        </header>
      )}
      {showNav && (
        <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-surface md:hidden">
          {NAV.map((n) => (
            <button key={n.view} type="button" onClick={() => goTo(n.view)} aria-current={activeView === n.view ? 'page' : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[13px] ${activeView === n.view ? 'text-white' : 'text-muted'}`}>
              <n.icon className="h-5 w-5" />
              {n.label}
            </button>
          ))}
        </nav>
      )}

      {(error || notice) && (
        <p role={error ? 'alert' : 'status'} className={`fixed inset-x-4 top-20 z-50 mx-auto flex max-w-[640px] items-center gap-3 rounded-xl bg-raised px-4 py-3 text-base shadow-lg ${error ? 'text-danger' : 'text-ink'}`}>
          <span className="flex-1">{error || notice}</span>
          <button type="button" className="min-h-9 font-semibold text-accent-ink" onClick={() => { setError(''); setNotice(''); }}>Fermer</button>
        </p>
      )}

      <main className="mx-auto max-w-[1168px] px-4 sm:px-6">
        {!course.dataset && (activeView === 'home' || activeView === 'programme' || inSession) && (
          <div className="pt-16 text-center text-base text-muted">
            {course.error || 'Chargement du programme…'}
            {course.error && <button type="button" className="btn btn-primary mx-auto mt-4" onClick={course.retry}>Réessayer</button>}
          </div>
        )}
        {activeView === 'home' && course.dataset && (
          <TodayScreen dataset={course.dataset} progress={courseProgress} onStart={(id) => openSession(id)} onReview={openReview} onStarter={() => { goTo('tools'); setTool('depart'); }} onPractice={(id) => openPath(id)} />
        )}
        {activeView === 'programme' && course.dataset && (
          <ProgrammeScreen dataset={course.dataset} progress={courseProgress} lastSessionId={sessionFrom === 'programme' ? sessionId : ''} onOpenSession={(id) => openSession(id, 'programme')} />
        )}
        {inSession && course.dataset && (
          <SessionScreen
            key={sessionId}
            dataset={course.dataset}
            sessionId={sessionId}
            progress={courseProgress}
            onProgressChange={handleCourseProgressChange}
            songs={librarySongs}
            activeBpm={targetBpm}
            onOpenExercise={(ctx, bpm) => void handleOpenCourseExercise(ctx, bpm)}
            onCloseExercise={handleExitCourseExercise}
            onPlaySong={openSong}
            onImport={() => setImportOpen(true)}
            onQuit={() => goTo(sessionFrom)}
            onOpenSession={(id) => openSession(id, sessionFrom)}
          />
        )}
        {(activeView === 'tools' || activeView === 'library') && !isExerciseMode && !review && activePath && (
          <PathScreen
            key={activePath.id}
            path={activePath} stepId={path?.stepId} progress={courseProgress}
            backLabel={path?.from ? paths.flatMap(stepsOf).find((x) => x.id === path.from!.stepId)?.nom ?? 'Retour' : path?.stepId ? activePath.id === 'morceaux' ? 'Les 26 morceaux' : activePath.nom : activePath.id === 'morceaux' ? 'Morceaux' : 'S’entraîner'}
            onOpenStep={(stepId) => { setPath({ id: activePath.id, stepId }); window.scrollTo({ top: 0 }); }}
            onOpenSong={(week) => openPath('morceaux', `m${String(week).padStart(2, '0')}`, path?.stepId ? { id: activePath.id, stepId: path.stepId } : undefined)}
            onPlay={(step, index) => playFree(step, index)}
            onBack={backFromPath}
          />
        )}
        {activeView === 'tools' && !isExerciseMode && !review && !activePath && (
          <ToolsScreen
            tool={tool}
            onChangeTool={(next) => { setTool(next); window.scrollTo({ top: 0 }); }}
            onLaunch={(ctx, bpm) => void handleOpenCourseExercise(ctx, bpm)}
            paths={paths.filter((p) => p.id !== 'morceaux')}
            toolsOpen={toolsOpen}
            onToolsOpen={setToolsOpen}
            progress={courseProgress}
            onOpenPath={(id) => openPath(id, null)}
            neck={fretboard}
            onStarterDone={() => goTo('home')}
            bonus={course.dataset?.bonus}
            composer={{
              currentSongTitle: scoreRef.current?.title || scoreTitle,
              currentSongTotalBars: scoreRef.current?.masterBars?.length ?? 0,
              onExtractCurrentSongBars: handleExtractCurrentSongBars,
            }}
          />
        )}
        {(activeView === 'tools' || activeView === 'library') && isExerciseMode && activeExercise && free && (
          <FreePlayer title={activeExercise.exerciseName} text={activeExercise.description} criterion={free.step.critere} slowedTo={free.slowed ? activeExercise.activeBpm : null} onRate={rateFree} onBack={leaveFree} />
        )}
        {activeView === 'tools' && isExerciseMode && activeExercise && !free && (
          <div className="mx-auto max-w-[1120px] pb-4 pt-3">
            <button type="button" className="btn btn-quiet -ml-2" onClick={() => (review ? goTo('home') : handleExitCourseExercise())}>
              <ArrowLeft className="h-5 w-5" /> {review ? 'Aujourd’hui' : 'Retour'}
            </button>
            <h1 className="text-[24px] font-bold text-white">{activeExercise.exerciseName}</h1>
            <p className="mt-1 max-w-[760px] text-base leading-relaxed text-ink">{activeExercise.description}</p>
            {review && (
              <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface">
                <div className="mx-auto flex min-h-[72px] max-w-[1120px] items-center justify-end px-4 sm:px-6"><RatingBar onRate={rateReview} /></div>
              </footer>
            )}
          </div>
        )}
        {activeView === 'library' && !advancedLibrary && !activePath && !isExerciseMode && (
          <SongsScreen
            builtIn={songsPath && { title: pathStatus(songsPath, courseProgress, loadLastSteps().morceaux).next.nom, total: 26 }}
            onOpenBuiltIn={(list) => openPath('morceaux', list ? null : undefined)}
            songs={librarySongs}
            onPlay={(song) => openSong(song)}
            onImport={() => setImportOpen(true)}
            onTrash={(id) => void handleTrashSong(id)}
            onRestore={(id) => void handleRestoreSong(id)}
            onEmptyTrash={() => void handleEmptyTrash()}
            onAdvanced={() => setAdvancedLibrary(true)}
          />
        )}
        {activeView === 'library' && advancedLibrary && (
          <div className="readable pt-3">
            <button type="button" className="btn btn-quiet -ml-2 mb-2" onClick={() => setAdvancedLibrary(false)}><ArrowLeft className="h-5 w-5" /> Morceaux</button>
          <LibraryBrowserView
            folders={folders}
            songs={librarySongs}
            activeLibrarySongId={activeLibrarySongId}
            onPlaySong={(song) => openSong(song)}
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
            onDeleteSong={handleTrashSong}
            onRestoreSong={handleRestoreSong}
            onPermanentDeleteSong={async (songId) => {
              await deleteLibrarySong(songId);
              setLibrarySongs((prev) => {
                const next = prev.filter((s) => s.id !== songId);
                librarySongsRef.current = next;
                return next;
              });
            }}
            onDeleteAllSongs={async () => {
              apiRef.current?.stop();
              await deleteLibrarySongsBatch(librarySongsRef.current.map((s) => s.id));
              // Restart clean: player, video and lyrics may still hold a deleted song
              window.location.reload();
            }}
            onEmptyTrash={handleEmptyTrash}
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
            batchReport={null}
            onDismissBatchReport={() => undefined}
          />
          </div>
        )}

        {/* Surface de partition unique : toujours montée, seulement cachée (alphaTab n'est créé qu'une fois). */}
        <div className={showScoreSurface ? 'mx-auto max-w-[1120px] space-y-4' : 'hidden'}>
          {activeView === 'practice' && (
            <>
              <div className="pt-3">
                <button type="button" className="btn btn-quiet -ml-2" onClick={leaveSong}>
                  <ArrowLeft className="h-5 w-5" /> {songBack === 'parcours' ? 'Revenir à ma séance' : songBack === 'tools' ? 'S’entraîner' : 'Morceaux'}
                </button>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h1 className="min-w-0 text-[24px] font-bold text-white">{scoreTitle}</h1>
                  <div className="flex gap-2">
                    {youtubeVideos.length > 0 && (
                      <button type="button" className="btn btn-secondary" aria-pressed={showYoutube} onClick={() => setVideoOpen(!showYoutube)}><Youtube className="h-5 w-5" /> Vidéo</button>
                    )}
                    <button type="button" className="btn btn-secondary" aria-pressed={showFretboard} onClick={() => setShowFretboard((v) => !v)}>Manche</button>
                  </div>
                </div>
              </div>
                <div className="readable">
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
                  onYouTubeReadyChange={(status) => {
                    setYoutubeReadyStatus(status);
                    // No playable video: give the tab its own sound back instead of playing silently
                    if (status.error && synthMutedForYoutubeRef.current) {
                      setSynthMutedForYoutube(false);
                      if (apiRef.current) {
                        apiRef.current.masterVolume =
                          masterVolumeRef.current > 0.01
                            ? masterVolumeRef.current
                            : lastNonZeroVolumeRef.current || 0.9;
                      }
                    }
                  }}
                  onControllerReady={(ctrl) => {
                    ytControllerRef.current = ctrl;
                  }}
                  onSelectVideoAutoFallback={(videoId, reason) => {
                    ytInitialSnapDoneRef.current = false;
                    ytSmoothedErrRef.current = 0;
                    setSelectedYoutubeVideoId(videoId);
                    const savedOffset = librarySongsRef.current.find((s) => s.id === activeLibrarySongId)
                      ?.youtubeOffsetByVideoId?.[videoId];
                    setYoutubeOffsetSec(typeof savedOffset === 'number' ? savedOffset : 0);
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
                  onClose={() => setVideoOpen(false)}
                />
                </div>
            </>
          )}
          {showTuner && (
            <BassTunerStrip open={showTuner} expectedNote={snapshot.beat && !snapshot.beat.isRest ? snapshot.beat.notes[0] ?? null : null} isRest={Boolean(snapshot.beat?.isRest)} onClose={() => setShowTuner(false)} onLiveMatchChange={handleLiveMatchChange} />
          )}

          <section aria-label="Partition" className="overflow-hidden rounded-[14px] bg-surface">
            {isExerciseMode && activeExercise && (
              <div className="flex flex-wrap items-center gap-2 px-4 py-3">
                <button type="button" className="btn btn-primary min-w-32" onClick={handleTogglePlayPause} disabled={playDisabled}>{playIcon} {playLabel}</button>
                <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Vitesse en battements par minute">
                  <span className="mx-1 text-base text-muted">Vitesse</span>
                  {activeExercise.paliers.map((bpm) => (
                    <button key={bpm} type="button" aria-pressed={targetBpm === bpm} onClick={() => handleTargetBpmChange(bpm)} className={`min-h-11 min-w-12 rounded-lg px-2 text-base tabular-nums ${targetBpm === bpm ? 'bg-raised font-semibold text-white ring-1 ring-accent-ink' : 'text-muted hover:text-white'}`}>{bpm}</button>
                  ))}
                </div>
                <button type="button" className="btn btn-secondary" aria-pressed={metronomeOn} onClick={handleToggleMetronome}>Métronome</button>
                <button type="button" className="btn btn-quiet ml-auto" onClick={() => setSettingsOpen(true)} aria-label="Réglages"><SlidersHorizontal className="h-5 w-5" /></button>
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

            <div className="relative">
              <div
                ref={scoreHostRef}
                className={`relative isolate z-0 overflow-auto p-3 ${scoreTheme === 'dark' ? 'bg-[#18181b] text-[#f0f0f4]' : 'bg-[#faf9fc] text-[#14111b]'} ${isExerciseMode ? 'h-[calc(100dvh-24rem)] min-h-[300px]' : showFretboard ? 'h-[calc(100dvh-46rem)] min-h-[250px]' : 'h-[calc(100dvh-24rem)] min-h-[300px]'}`}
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
              </div>
              {loadingSongLabel && (
                <p role="status" className="absolute inset-0 z-30 flex items-center justify-center gap-2 bg-surface text-base text-white">
                  <Loader2 className="h-5 w-5 animate-spin" /> Ouverture de {loadingSongLabel}…
                </p>
              )}
              {countingIn && (
                <button type="button" onClick={cancelActiveCountIn} className="absolute inset-0 z-20 flex h-full w-full flex-col items-center justify-center bg-black/60 text-white">
                  <span role="status" className="font-['Outfit'] text-[72px] font-bold leading-none tabular-nums">{Math.max(1, Math.min(snapshot.beatsPerBar || 4, snapshot.beatInBar + 1))}</span>
                  <span className="mt-3 text-base">Prépare-toi. Clique pour annuler.</span>
                </button>
              )}
            </div>
          </section>
          {activeView === 'practice' && showFretboard && fretboard}
          {showMixer && (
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
        </div>
      </main>

      {activeView === 'practice' && (
        <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface">
          <input
            type="range" min={0} max={1000} aria-label="Position dans le morceau"
            value={snapshot.endMs > 0 ? Math.round((snapshot.currentMs / snapshot.endMs) * 1000) : 0}
            onChange={(e) => handleSeekByRatio(Number(e.target.value) / 1000)}
            className="block h-3 w-full cursor-pointer accent-accent-ink"
          />
          <div className="mx-auto flex min-h-[72px] max-w-[1120px] items-center gap-1 px-3 sm:gap-2 sm:px-6">
            <button type="button" className="btn btn-quiet px-2" onClick={handleJumpToStart} disabled={!playerReady || tracks.length === 0} aria-label="Revenir au début"><SkipBack className="h-5 w-5" /></button>
            <button type="button" className="btn btn-primary min-w-14 px-4 sm:min-w-32" onClick={handleTogglePlayPause} disabled={playDisabled} aria-label={playLabel}>{playIcon}<span className="hidden sm:inline">{playLabel}</span></button>
            <span className="hidden text-sm tabular-nums text-muted lg:inline">Mesure {snapshot.barIndex + 1} sur {snapshot.totalBars}</span>
            <div className="ml-auto flex items-center" role="group" aria-label="Vitesse">
              <button type="button" className="btn btn-quiet px-3" onClick={() => handleTargetBpmChange(Math.max(30, targetBpm - 5))} aria-label="Ralentir de 5">−</button>
              <button type="button" className="min-h-11 min-w-20 text-base font-semibold tabular-nums text-white" onClick={() => handleTargetBpmChange(baseTempoBpm)} title="Revenir au tempo du morceau">{targetBpm} BPM</button>
              <button type="button" className="btn btn-quiet px-3" onClick={() => handleTargetBpmChange(Math.min(240, targetBpm + 5))} aria-label="Accélérer de 5">+</button>
            </div>
            <button type="button" className="btn btn-secondary px-3" aria-pressed={isLooping} onClick={() => (isLooping ? handleClearLoop() : handleLoopCurrentBar())} title={isLooping ? 'Arrêter la boucle' : 'Répéter cette mesure. Pour plusieurs mesures, glisse sur la partition.'}>
              <Repeat className="h-5 w-5" /><span className="hidden md:inline">Boucle</span>
            </button>
            <button type="button" className="btn btn-secondary hidden md:inline-flex" aria-pressed={metronomeOn} onClick={handleToggleMetronome}>Métronome</button>
            <button type="button" className="btn btn-quiet px-2" onClick={() => setSettingsOpen(true)} aria-label="Réglages"><SlidersHorizontal className="h-5 w-5" /></button>
          </div>
        </footer>
      )}

      {settingsOpen && (
        <PlayerSettings onClose={() => setSettingsOpen(false)}>
          <SettingsSection title="Son">
            <SettingsRange label="Volume" value={synthMutedForYoutube ? 0 : masterVolume} max={1} onChange={(v) => { if (synthMutedForYoutube) setSynthMutedForYoutube(false); handleMasterVolumeChange(v); }} />
            {tracks.length > 1 && (
              <>
                <div className="flex flex-wrap gap-2 py-1">
                  <button type="button" className="btn btn-secondary" onClick={() => handleApplyBandMixPreset('bass_only')}>Basse seule</button>
                  <button type="button" className="btn btn-secondary" onClick={() => handleApplyBandMixPreset('bass_drums')}>Basse et batterie</button>
                  <button type="button" className="btn btn-secondary" onClick={() => handleApplyBandMixPreset('full_band')}>Tout le groupe</button>
                </div>
                {tracks.map((t) => (
                  <SettingsSwitch key={t.index} label={t.name?.trim() || `Piste ${t.index + 1}`} checked={!configs[t.index]?.muted} onChange={() => handleUpdateTrackConfig(t.index, { muted: !configs[t.index]?.muted, solo: false }, false)} />
                ))}
                <button type="button" className="btn btn-quiet -ml-2" onClick={() => { setShowMixer(true); setSettingsOpen(false); }}>Volume de chaque instrument</button>
              </>
            )}
          </SettingsSection>
          <SettingsSection title="Partition">
            <SettingsSwitch label="Afficher la portée (clé de fa)" checked={scoreStaffMode !== 'tab'} onChange={handleToggleScoreStaffMode} />
            <SettingsSwitch label="Afficher le rythme sous la tablature" checked={showTabRhythm} onChange={handleToggleTabRhythm} />
            {hasLyrics && <SettingsSwitch label="Paroles" checked={showLyrics} onChange={handleToggleLyrics} />}
            <SettingsSwitch label="Fond clair" checked={scoreTheme !== 'dark'} onChange={handleToggleScoreTheme} />
            <SettingsSelect label="Taille" value={scoreZoom} options={[{ value: 0.85, label: 'Petite' }, { value: 1, label: 'Normale' }, { value: 1.25, label: 'Grande' }]} onChange={handleScoreZoomChange} />
            <SettingsSelect label="Mesures par ligne" value={measureSpacingMode} options={[{ value: 'wide', label: '2' }, { value: 'normal', label: '4' }, { value: 'auto', label: 'Automatique' }]} onChange={handleMeasureSpacingChange} />
          </SettingsSection>
          <SettingsSection title="Entraînement">
            <SettingsSwitch label="4 temps avant de partir" checked={countInOn} onChange={handleToggleCountIn} />
            <SettingsSwitch label="Métronome" checked={metronomeOn} onChange={handleToggleMetronome} />
            <MetronomeSettings config={metronomeConfig} onChange={handleUpdateMetronomeConfig} onTest={() => playMetronomeClick(metronomeConfigRef.current, 'downbeat')} />
            <SpeedTrainerSettings config={speedTrainer} onToggle={handleToggleSpeedTrainer} onChange={handleUpdateSpeedTrainer} />
            {activeView === 'practice' && (
              <SettingsSwitch label="Rythme du morceau sur une corde à vide" checked={Boolean(activeOpenStringLabel)} onChange={() => (activeOpenStringLabel ? handleRestoreSongFromOpenString() : handleConvertCurrentSongToOpenString())} />
            )}
          </SettingsSection>
          <SettingsSection title="Autres">
            <button type="button" className="btn btn-quiet -ml-2" onClick={() => { setShowTuner(true); setSettingsOpen(false); }}>Accordeur</button>
            {activeView === 'practice' && (
              <>
                <SettingsSelect
                  label="Instrument affiché" value={practiceMode} onChange={handleChangePracticeMode}
                  options={[
                    { value: 'bass' as const, label: 'Basse' },
                    ...(tracks.some((t) => configs[t.index]?.role === 'guitar') ? [{ value: 'guitar' as const, label: 'Guitare' }] : []),
                    ...(tracks.some((t) => configs[t.index]?.role === 'drums') ? [{ value: 'drums' as const, label: 'Batterie' }] : []),
                    { value: 'all' as const, label: 'Tous' },
                  ]}
                />
                <button type="button" className="btn btn-quiet -ml-2" disabled={exportingPdf} onClick={() => void handleExportPdf()}>{exportingPdf ? 'Création du PDF…' : 'Télécharger en PDF'}</button>
              </>
            )}
          </SettingsSection>
        </PlayerSettings>
      )}

      {importOpen && (
        <ImportDialog fromSession={inSession} onImport={handleImportFiles} onPlay={(song) => openSong(song)} onClose={() => setImportOpen(false)} />
      )}
    </div>
  );
}
