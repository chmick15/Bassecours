import {
  CheckCircle2,
  ExternalLink,
  Link2,
  Loader2,
  LocateFixed,
  Maximize2,
  Minimize2,
  Pin,
  Sliders,
  Trash2,
  Volume2,
  VolumeX,
  WifiOff,
  X,
  Youtube,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { parseYoutubeVideoId } from '../lib/songsterrHarParser';
import {
  auditVideoSyncPoints,
  getLocalTabToYtTempoRatio,
  resolveTabTimeFromYoutubeSec,
  resolveYoutubeTimeFromSyncPoints,
  SongVideoSyncPoint,
  SongYoutubeVideo,
} from '../lib/songsterrJson';

export interface YouTubeMasterTickPayload {
  ytSec: number;
  tabSec: number;
  localRate: number;
  ytRate: number;
  forceSnap?: boolean;
}

export interface YouTubeReadinessStatus {
  ready: boolean;
  buffering: boolean;
  playing: boolean;
  hasVideo: boolean;
  error: string;
}

export interface YouTubeSyncController {
  play: () => boolean;
  pause: () => void;
}

interface YouTubePlayerInstance {
  destroy(): void;
  loadVideoById(videoId: string, startSeconds?: number): void;
  cueVideoById(videoId: string, startSeconds?: number): void;
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getPlayerState(): number;
  setPlaybackRate(rate: number): void;
  getAvailablePlaybackRates?(): number[];
}

interface YouTubeGlobal {
  Player: new (
    el: HTMLElement | string,
    opts: {
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (e: { data: number }) => void;
        onError?: (e: { data?: number }) => void;
      };
    }
  ) => YouTubePlayerInstance;
}

declare global {
  interface Window {
    YT?: YouTubeGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<void> | null = null;

function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve, reject) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      resolve();
    };
    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        reject(new Error("Impossible de charger l'API YouTube."));
      };
      document.head.appendChild(script);
    }
  });
  return ytApiPromise;
}

interface YouTubeSyncPanelProps {
  open: boolean;
  isOnline: boolean;
  songTitle: string;
  songArtist: string;
  videos: SongYoutubeVideo[];
  selectedVideoId: string;
  offsetSec: number;
  syncPoints?: SongVideoSyncPoint[];
  currentBarNumber?: number;
  totalSongDurationSec?: number;
  tabCurrentMs: number;
  getLiveTabSec?: () => number;
  tabSeekSeq?: number;
  playCommandSeq?: number;
  isTabPlaying: boolean;
  playbackSpeed: number;
  synthMutedForYoutube: boolean;
  onSelectVideo: (videoId: string) => void;
  onAddCustomVideo: (video: SongYoutubeVideo) => void;
  onOffsetChange: (nextOffsetSec: number) => void;
  onSyncPointsChange?: (nextPoints: SongVideoSyncPoint[]) => void;
  onJumpToSyncPoint?: (pt: SongVideoSyncPoint) => void;
  onToggleMuteSynth: () => void;
  onYouTubePlayStateChange?: (playing: boolean) => void;
  onYouTubeMasterTick?: (payload: YouTubeMasterTickPayload) => void;
  onYouTubeReadyChange?: (status: YouTubeReadinessStatus) => void;
  onControllerReady?: (controller: YouTubeSyncController | null) => void;
  onSelectVideoAutoFallback?: (videoId: string, reason: string) => void;
  onClose: () => void;
}

export function YouTubeSyncPanel({
  open,
  isOnline,
  songTitle,
  songArtist,
  videos,
  selectedVideoId,
  offsetSec,
  syncPoints = [],
  currentBarNumber,
  totalSongDurationSec = 0,
  tabCurrentMs,
  getLiveTabSec,
  tabSeekSeq = 0,
  playCommandSeq = 0,
  isTabPlaying,
  playbackSpeed,
  synthMutedForYoutube,
  onSelectVideo,
  onAddCustomVideo,
  onOffsetChange,
  onSyncPointsChange,
  onJumpToSyncPoint,
  onToggleMuteSynth,
  onYouTubePlayStateChange,
  onYouTubeMasterTick,
  onYouTubeReadyChange,
  onControllerReady,
  onSelectVideoAutoFallback,
  onClose,
}: YouTubeSyncPanelProps) {
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YouTubePlayerInstance | null>(null);
  const readyRef = useRef(false);
  const lastLoadedVideoRef = useRef<string>('');
  const lastAutoSeekAtRef = useRef<number>(0);
  const lastCommandRef = useRef<{ target: boolean; at: number } | null>(null);
  const lastHandledSeekSeqRef = useRef<number>(tabSeekSeq);
  const lastHandledPlayCmdSeqRef = useRef<number>(playCommandSeq);
  const appliedYtRateRef = useRef<number>(1);
  const lastOffsetRef = useRef<number>(offsetSec);
  const lastYtSampleRef = useRef<{ raw: number; perf: number }>({ raw: -1, perf: 0 });
  const wasPlayingBeforeBufferRef = useRef<boolean>(false);
  const failedVideoIdsRef = useRef<Set<string>>(new Set());
  const startWatchdogRef = useRef<number | null>(null);
  // Play was requested and no video has started yet: a replacement video must start by itself
  const wantsPlayRef = useRef(false);
  const videosRef = useRef(videos);
  const selectedVideoIdRef = useRef(selectedVideoId);

  const tabCurrentMsRef = useRef(tabCurrentMs);
  const getLiveTabSecRef = useRef(getLiveTabSec);
  const offsetSecRef = useRef(offsetSec);
  const syncPointsRef = useRef(syncPoints);
  const isTabPlayingRef = useRef(isTabPlaying);
  const playbackSpeedRef = useRef(playbackSpeed);
  const onYtStateChangeRef = useRef(onYouTubePlayStateChange);
  const onYtMasterTickRef = useRef(onYouTubeMasterTick);
  const onYtReadyChangeRef = useRef(onYouTubeReadyChange);
  const onSelectVideoRef = useRef(onSelectVideo);
  const onAutoFallbackRef = useRef(onSelectVideoAutoFallback);
  const onControllerReadyRef = useRef(onControllerReady);

  tabCurrentMsRef.current = tabCurrentMs;
  getLiveTabSecRef.current = getLiveTabSec;
  offsetSecRef.current = offsetSec;
  syncPointsRef.current = syncPoints;
  isTabPlayingRef.current = isTabPlaying;
  playbackSpeedRef.current = playbackSpeed;
  onYtStateChangeRef.current = onYouTubePlayStateChange;
  onYtMasterTickRef.current = onYouTubeMasterTick;
  onYtReadyChangeRef.current = onYouTubeReadyChange;
  videosRef.current = videos;
  selectedVideoIdRef.current = selectedVideoId;
  onSelectVideoRef.current = onSelectVideo;
  onAutoFallbackRef.current = onSelectVideoAutoFallback;
  onControllerReadyRef.current = onControllerReady;

  const readAccurateTabSec = () => {
    const live = getLiveTabSecRef.current?.();
    return typeof live === 'number' && Number.isFinite(live) ? Math.max(0, live) : tabCurrentMsRef.current / 1000;
  };

  const [ytReady, setYtReady] = useState(false);
  const [ytBuffering, setYtBuffering] = useState(false);
  const [ytPlaying, setYtPlaying] = useState(false);
  const [ytError, setYtError] = useState('');
  const [fallbackNotice, setFallbackNotice] = useState('');
  const [autoplayBlockedHint, setAutoplayBlockedHint] = useState(false);
  const [customUrl, setCustomUrl] = useState('');
  const [urlError, setUrlError] = useState('');
  const [expandedSize, setExpandedSize] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [liveDriftSec, setLiveDriftSec] = useState<number | null>(null);
  const [appliedYtRate, setAppliedYtRate] = useState<number>(1);

  const clearStartWatchdog = () => {
    if (startWatchdogRef.current !== null) {
      window.clearTimeout(startWatchdogRef.current);
      startWatchdogRef.current = null;
    }
  };

  const startPlayerAtCurrentTab = (allowWatchdog = true): boolean => {
    const player = playerRef.current;
    const vid = selectedVideoIdRef.current;
    if (!player || !readyRef.current || !vid || failedVideoIdsRef.current.has(vid)) return false;
    wantsPlayRef.current = true;
    try {
      const targetSec = resolveYoutubeTimeFromSyncPoints(
        tabCurrentMsRef.current / 1000,
        offsetSecRef.current,
        syncPointsRef.current
      );
      const ytState = player.getPlayerState?.();
      const ytSec = player.getCurrentTime?.() ?? 0;
      setAutoplayBlockedHint(false);
      lastCommandRef.current = { target: true, at: performance.now() };
      // CRITICAL: On an unstarted (-1) or cued (5) iframe, NEVER call seekTo() right before playVideo()
      // — YouTube often hangs in BUFFERING/UNSTARTED. Use loadVideoById(vid, targetSec) instead!
      if ((ytState === -1 || ytState === 5) && targetSec > 0.25) {
        lastAutoSeekAtRef.current = performance.now();
        player.loadVideoById(vid, targetSec);
      } else {
        if (ytState !== 1 && Math.abs(ytSec - targetSec) > 0.25) {
          lastAutoSeekAtRef.current = performance.now();
          player.seekTo(targetSec, true);
        }
        player.playVideo();
      }
      if (allowWatchdog) {
        clearStartWatchdog();
        startWatchdogRef.current = window.setTimeout(() => {
          startWatchdogRef.current = null;
          const p = playerRef.current;
          if (!p) return;
          try {
            const st = p.getPlayerState?.();
            if (st !== 1 && st !== 3) {
              setAutoplayBlockedHint(true);
            }
          } catch {
            // Ignore transient YT API error
          }
        }, 2400);
      }
      return true;
    } catch {
      return false;
    }
  };

  // Expose synchronous imperative controller so BassCours Play clicks keep browser user-gesture!
  useEffect(() => {
    if (!open || !isOnline || !selectedVideoId) {
      onControllerReadyRef.current?.(null);
      return;
    }
    const ctrl: YouTubeSyncController = {
      play: () => startPlayerAtCurrentTab(true),
      pause: () => {
        wantsPlayRef.current = false;
        clearStartWatchdog();
        setAutoplayBlockedHint(false);
        const player = playerRef.current;
        if (!player || !readyRef.current) return;
        try {
          const st = player.getPlayerState?.();
          if (st === 1 || st === 3) {
            lastCommandRef.current = { target: false, at: performance.now() };
            player.pauseVideo();
          }
        } catch {
          // Ignore
        }
      },
    };
    onControllerReadyRef.current?.(ctrl);
    return () => {
      onControllerReadyRef.current?.(null);
    };
  }, [open, isOnline, selectedVideoId]);

  // Reset failed-video memory whenever the song's video list changes
  const videoListSignature = videos.map((v) => v.videoId).join(',');
  useEffect(() => {
    failedVideoIdsRef.current.clear();
    wantsPlayRef.current = false;
    setFallbackNotice('');
    setAutoplayBlockedHint(false);
  }, [videoListSignature]);

  // Publish readiness state upward so Play waits until the iframe player itself is ready
  useEffect(() => {
    const hasVideo = open && isOnline && Boolean(selectedVideoId);
    onYtReadyChangeRef.current?.({
      ready: hasVideo ? ytReady : true,
      buffering: hasVideo ? ytBuffering : false,
      playing: hasVideo ? ytPlaying : false,
      hasVideo,
      error: hasVideo ? ytError : '',
    });
  }, [open, isOnline, selectedVideoId, ytReady, ytBuffering, ytPlaying, ytError]);

  useEffect(() => {
    return () => {
      onYtReadyChangeRef.current?.({
        ready: true,
        buffering: false,
        playing: false,
        hasVideo: false,
        error: '',
      });
    };
  }, []);

  // Watchdog: never leave the overlay trapped in "Tampon…" while paused
  useEffect(() => {
    if (!ytBuffering || ytPlaying) return;
    const t = window.setTimeout(() => {
      setYtBuffering(false);
    }, 3500);
    return () => window.clearTimeout(t);
  }, [ytBuffering, ytPlaying]);

  // Mount & manage YouTube IFrame player only when open + online + video selected
  useEffect(() => {
    if (!open || !isOnline || !selectedVideoId) {
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore cleanup errors
        }
        playerRef.current = null;
        readyRef.current = false;
        lastLoadedVideoRef.current = '';
        setYtReady(false);
        setYtPlaying(false);
        setYtBuffering(false);
        setLiveDriftSec(null);
      }
      return;
    }

    let cancelled = false;
    // Choosing a video (again) always gives it a fresh try
    failedVideoIdsRef.current.delete(selectedVideoId);
    setYtError('');
    setYtPlaying(false);
    wasPlayingBeforeBufferRef.current = false;
    lastYtSampleRef.current = { raw: -1, perf: 0 };
    if (lastLoadedVideoRef.current !== selectedVideoId) {
      setYtBuffering(false);
      // Keep ytReady true when reusing an existing YT.Player so cueVideoById is instant
      if (!playerRef.current || !readyRef.current) {
        setYtReady(false);
      }
    }

    void loadYouTubeIframeApi()
      .then(() => {
        if (cancelled || !playerContainerRef.current || !window.YT?.Player) return;

        // Player still starting: onReady will load whatever video is selected by then
        if (playerRef.current && !readyRef.current) return;

        if (playerRef.current) {
          if (lastLoadedVideoRef.current !== selectedVideoId) {
            lastLoadedVideoRef.current = selectedVideoId;
            const targetSec = resolveYoutubeTimeFromSyncPoints(
              tabCurrentMsRef.current / 1000,
              offsetSecRef.current,
              syncPointsRef.current
            );
            lastAutoSeekAtRef.current = performance.now();
            setYtReady(true);
            setYtBuffering(false);
            setLiveDriftSec(null);
            if (isTabPlayingRef.current || wantsPlayRef.current) {
              lastCommandRef.current = { target: true, at: performance.now() };
              playerRef.current.loadVideoById(selectedVideoId, targetSec);
            } else {
              lastCommandRef.current = { target: false, at: performance.now() };
              playerRef.current.cueVideoById(selectedVideoId, targetSec);
            }
          } else {
            setYtBuffering(false);
          }
          return;
        }

        const mountEl = document.createElement('div');
        playerContainerRef.current.innerHTML = '';
        playerContainerRef.current.appendChild(mountEl);
        lastLoadedVideoRef.current = selectedVideoId;

        // One player serves every video, so its events must outlive this effect run: only a
        // destroyed or replaced player is ignored (never the effect's own `cancelled` flag).
        const isStale = () => playerRef.current !== createdPlayer;
        const createdPlayer: YouTubePlayerInstance = new window.YT.Player(mountEl, {
          videoId: selectedVideoId,
          playerVars: {
            enablejsapi: 1,
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              if (isStale()) return;
              readyRef.current = true;
              setYtReady(true);
              setYtBuffering(false);
              const player = createdPlayer;
              const videoId = selectedVideoIdRef.current;
              const videoChanged = videoId !== lastLoadedVideoRef.current;
              lastLoadedVideoRef.current = videoId;
              const startSec = resolveYoutubeTimeFromSyncPoints(
                tabCurrentMsRef.current / 1000,
                offsetSecRef.current,
                syncPointsRef.current
              );
              try {
                const clamped = Math.max(0.25, Math.min(2, playbackSpeedRef.current));
                const rates = player.getAvailablePlaybackRates?.() ?? [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];
                const nearest = rates.reduce((prev, curr) =>
                  Math.abs(curr - clamped) < Math.abs(prev - clamped) ? curr : prev
                );
                player.setPlaybackRate(nearest);
                appliedYtRateRef.current = nearest;
                setAppliedYtRate(nearest);

                // CRITICAL: NEVER call seekTo() + pauseVideo() on an unstarted YT iframe!
                // Doing so kicks YouTube into BUFFERING (3) permanently until another video is loaded.
                if (isTabPlayingRef.current || wantsPlayRef.current) {
                  lastAutoSeekAtRef.current = performance.now();
                  lastCommandRef.current = { target: true, at: performance.now() };
                  if (videoChanged || startSec > 0.25) {
                    player.loadVideoById(videoId, startSec);
                  } else {
                    player.playVideo();
                  }
                } else if (videoChanged || startSec > 0.25) {
                  lastAutoSeekAtRef.current = performance.now();
                  lastCommandRef.current = { target: false, at: performance.now() };
                  player.cueVideoById(videoId, startSec);
                }
              } catch {
                // Ignore transient YT API error
              }
            },
            onStateChange: (ev) => {
              if (isStale()) return;
              // -1 UNSTARTED, 0 ENDED, 1 PLAYING, 2 PAUSED, 3 BUFFERING, 5 CUED
              if (ev.data === -1 || ev.data === 5) {
                setYtBuffering(false);
                if (ev.data === 5) {
                  setYtPlaying(false);
                }
                return;
              }
              if (ev.data === 3) {
                clearStartWatchdog();
                setAutoplayBlockedHint(false);
                setYtBuffering(true);
                // If YouTube buffers mid-song, pause the tab immediately so audio never runs ahead!
                if (isTabPlayingRef.current) {
                  wasPlayingBeforeBufferRef.current = true;
                  onYtStateChangeRef.current?.(false);
                }
                return;
              }
              if (ev.data !== 0 && ev.data !== 1 && ev.data !== 2) return;

              const nowPlaying = ev.data === 1;
              setYtBuffering(false);
              setYtPlaying(nowPlaying);

              if (nowPlaying) {
                wantsPlayRef.current = false;
                clearStartWatchdog();
                setAutoplayBlockedHint(false);
                wasPlayingBeforeBufferRef.current = false;
                lastYtSampleRef.current = { raw: -1, perf: 0 };
              }

              // Suppress opposite-state echo right after an imperative command from BassCours
              const cmd = lastCommandRef.current;
              if (cmd && performance.now() - cmd.at < 500 && cmd.target !== nowPlaying) {
                return;
              }
              lastCommandRef.current = null;

              onYtStateChangeRef.current?.(nowPlaying);
            },
            onError: (ev) => {
              if (isStale()) return;
              clearStartWatchdog();
              setAutoplayBlockedHint(false);
              setYtBuffering(false);
              setYtPlaying(false);
              const code = ev?.data;
              const failedId = lastLoadedVideoRef.current;
              if (failedId) {
                failedVideoIdsRef.current.add(failedId);
              }
              const alt = videosRef.current.find(
                (v) => v.videoId && !failedVideoIdsRef.current.has(v.videoId)
              );
              if (alt && (code === 5 || code === 100 || code === 101 || code === 150 || code === 153)) {
                const reason = `Version précédente indisponible sur YouTube (code ${code}) — bascule automatique vers « ${alt.label} ».`;
                setFallbackNotice(reason);
                if (onAutoFallbackRef.current) {
                  onAutoFallbackRef.current(alt.videoId, reason);
                } else {
                  onSelectVideoRef.current(alt.videoId);
                }
                return;
              }
              wantsPlayRef.current = false;
              if (failedVideoIdsRef.current.size > 1) {
                setYtError(
                  `Aucune des ${failedVideoIdsRef.current.size} vidéos n’est lisible ici (code ${code ?? '?'}) — joue avec le son de la tablature ou colle un autre lien.`
                );
              } else if (code === 101 || code === 150) {
                setYtError(`Lecture intégrée bloquée par YouTube (code ${code}) — essayez une autre version ou un lien perso.`);
              } else if (code === 100) {
                setYtError('Vidéo introuvable ou privée (code 100) — essayez une autre version.');
              } else if (code === 2) {
                setYtError('Identifiant YouTube invalide (code 2).');
              } else {
                setYtError(
                  code
                    ? `Flux YouTube bloqué (code ${code}) — essayez une autre version.`
                    : 'Flux bloqué — essayez une autre version.'
                );
              }
            },
          },
        });
        playerRef.current = createdPlayer;
      })
      .catch((err) => {
        if (!cancelled) {
          setYtBuffering(false);
          setYtError(err instanceof Error ? err.message : "Erreur d'initialisation YouTube.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, isOnline, selectedVideoId]);

  // Cleanup player on unmount
  useEffect(() => {
    return () => {
      clearStartWatchdog();
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore
        }
        playerRef.current = null;
      }
    };
  }, []);

  // Explicit YouTube-first play trigger fallback (seq-based)
  useEffect(() => {
    if (playCommandSeq === lastHandledPlayCmdSeqRef.current) return;
    lastHandledPlayCmdSeqRef.current = playCommandSeq;
    if (!open || !isOnline || !selectedVideoId) return;
    startPlayerAtCurrentTab(true);
  }, [open, isOnline, selectedVideoId, playCommandSeq]);

  // Bidirectional play/pause sync from alphaTab transport dock -> YouTube
  useEffect(() => {
    const player = playerRef.current;
    if (!open || !isOnline || !player || !readyRef.current) return;
    // Don't force-pause YouTube right after we paused alphaTab solely because YouTube was buffering!
    if (!isTabPlaying && wasPlayingBeforeBufferRef.current) return;
    try {
      if (isTabPlaying) {
        const ytState = player.getPlayerState?.();
        // If YouTube is already actively playing, let it continue smoothly as MASTER (zero seek!).
        if (ytState !== 1) {
          startPlayerAtCurrentTab(true);
        }
      } else {
        clearStartWatchdog();
        const ytState = player.getPlayerState?.();
        if (ytState === 1 || ytState === 3) {
          lastCommandRef.current = { target: false, at: performance.now() };
          player.pauseVideo();
        }
      }
    } catch {
      // Ignore transient YT API errors
    }
  }, [open, isOnline, isTabPlaying, ytReady]);

  // Sync playback speed to nearest rate supported by YouTube
  useEffect(() => {
    const player = playerRef.current;
    if (!open || !isOnline || !player || !readyRef.current) return;
    try {
      const clamped = Math.max(0.25, Math.min(2, playbackSpeed));
      const rates = player.getAvailablePlaybackRates?.() ?? [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];
      const nearest = rates.reduce((prev, curr) =>
        Math.abs(curr - clamped) < Math.abs(prev - clamped) ? curr : prev
      );
      player.setPlaybackRate(nearest);
      appliedYtRateRef.current = nearest;
      setAppliedYtRate(nearest);
    } catch {
      // Ignore
    }
  }, [open, isOnline, playbackSpeed, ytReady]);

  // ONE-SHOT seek to YouTube when user explicitly clicks a bar, scrubs timeline, or restarts in BassCours
  useEffect(() => {
    if (tabSeekSeq === lastHandledSeekSeqRef.current) return;
    lastHandledSeekSeqRef.current = tabSeekSeq;
    const player = playerRef.current;
    if (!open || !isOnline || !player || !readyRef.current || !selectedVideoId) return;
    try {
      // Une vidéo jamais lancée démarrerait toute seule : elle prendra la bonne position à la lecture
      const state = player.getPlayerState?.();
      if (state === -1 || state === 5) return;
      const targetSec = resolveYoutubeTimeFromSyncPoints(
        tabCurrentMsRef.current / 1000,
        offsetSecRef.current,
        syncPointsRef.current
      );
      const ytSec = player.getCurrentTime?.() ?? 0;
      if (Math.abs(ytSec - targetSec) > 0.12) {
        player.seekTo(targetSec, true);
        lastAutoSeekAtRef.current = performance.now();
        setLiveDriftSec(0);
      }
    } catch {
      // Ignore transient YT API errors
    }
  }, [open, isOnline, selectedVideoId, tabSeekSeq]);

  // Manual offset drag while paused repositions YouTube cleanly once
  useEffect(() => {
    if (lastOffsetRef.current === offsetSec) return;
    lastOffsetRef.current = offsetSec;
    const player = playerRef.current;
    if (!open || !isOnline || !player || !readyRef.current || !selectedVideoId) return;
    if (ytPlaying) {
      // While playing, master-clock loop immediately reflects the new offset into alphaTab without seeking YouTube!
      return;
    }
    try {
      const targetSec = resolveYoutubeTimeFromSyncPoints(
        tabCurrentMsRef.current / 1000,
        offsetSec,
        syncPointsRef.current
      );
      player.seekTo(targetSec, true);
      lastAutoSeekAtRef.current = performance.now();
      setLiveDriftSec(0);
    } catch {
      // Ignore
    }
  }, [open, isOnline, selectedVideoId, offsetSec, ytPlaying]);

  // SONGSTERR-STYLE MASTER CLOCK: when YouTube is actively playing, NEVER call player.seekTo()!
  // Smooth quantized getCurrentTime() steps (~250ms in IFrame API) before driving alphaTab's PLL.
  useEffect(() => {
    if (!open || !isOnline || !ytReady || !selectedVideoId || !ytPlaying) return;
    const tick = () => {
      const player = playerRef.current;
      if (!player || !readyRef.current) return;
      try {
        const rawYtSec = player.getCurrentTime?.();
        if (typeof rawYtSec !== 'number' || !Number.isFinite(rawYtSec)) return;

        const now = performance.now();
        const ytRate = appliedYtRateRef.current || 1;
        let smoothYtSec = rawYtSec;
        if (Math.abs(rawYtSec - lastYtSampleRef.current.raw) > 0.005) {
          lastYtSampleRef.current = { raw: rawYtSec, perf: now };
        } else if (lastYtSampleRef.current.perf > 0) {
          const dt = Math.min(0.32, (now - lastYtSampleRef.current.perf) / 1000);
          smoothYtSec = rawYtSec + dt * ytRate;
        }

        const pts = syncPointsRef.current;
        const targetTabSec = resolveTabTimeFromYoutubeSec(smoothYtSec, offsetSecRef.current, pts);
        const localRate = getLocalTabToYtTempoRatio(smoothYtSec, pts, 4);
        const actualTabSec = readAccurateTabSec();
        const drift = actualTabSec - targetTabSec;
        setLiveDriftSec(Math.round(drift * 100) / 100);

        onYtMasterTickRef.current?.({
          ytSec: smoothYtSec,
          tabSec: targetTabSec,
          localRate,
          ytRate,
        });
      } catch {
        // Ignore transient YT API read errors
      }
    };

    tick();
    const id = window.setInterval(tick, 60);
    return () => window.clearInterval(id);
  }, [open, isOnline, ytReady, selectedVideoId, ytPlaying]);

  if (!open) return null;

  const searchQuery = encodeURIComponent(`${songArtist} ${songTitle} bass backing track`);
  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${searchQuery}`;
  const rateMismatch = Math.abs(appliedYtRate - playbackSpeed) > 0.04;
  const syncGood = liveDriftSec === null || Math.abs(liveDriftSec) <= 0.35;

  function handleAddCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    setUrlError('');
    const parsedId = parseYoutubeVideoId(customUrl);
    if (!parsedId) {
      setUrlError('Lien YouTube invalide (URL youtube.com, youtu.be ou ID 11 car.).');
      return;
    }
    onAddCustomVideo({
      videoId: parsedId,
      feature: 'alternative',
      label: `Perso (${parsedId.slice(0, 5)}…)`,
    });
    setCustomUrl('');
    setShowSettings(false);
  }

  function handleCalibrateHere() {
    const player = playerRef.current;
    if (!player || !readyRef.current) return;
    try {
      const ytSec = player.getCurrentTime();
      const tabSec = readAccurateTabSec();
      const pts = syncPointsRef.current;
      if (pts.length > 0 && onSyncPointsChange) {
        const expected = resolveYoutubeTimeFromSyncPoints(tabSec, offsetSecRef.current, pts);
        const delta = ytSec - expected;
        const shifted = pts.map((p) => ({
          ...p,
          ytSec: Math.max(0, Math.round((p.ytSec + delta) * 100) / 100),
        }));
        onSyncPointsChange(shifted);
      } else {
        const next = Math.round((ytSec - tabSec) * 20) / 20;
        onOffsetChange(Math.max(-30, Math.min(30, next)));
      }
      setLiveDriftSec(0);
    } catch {
      // Ignore
    }
  }

  function handleAddSyncPointHere() {
    const player = playerRef.current;
    if (!player || !readyRef.current || !onSyncPointsChange) return;
    try {
      const ytSec = Math.round(player.getCurrentTime() * 100) / 100;
      const tabSec = Math.round(readAccurateTabSec() * 100) / 100;
      const label = currentBarNumber && currentBarNumber > 0 ? `m.${currentBarNumber}` : `${tabSec.toFixed(1)}s`;
      const filtered = syncPoints.filter((p) => Math.abs(p.tabSec - tabSec) > 0.75);
      const next = [...filtered, { tabSec, ytSec, label }].sort((a, b) => a.tabSec - b.tabSec);
      onSyncPointsChange(next);
      setLiveDriftSec(0);
      setShowSettings(true);
    } catch {
      // Ignore
    }
  }

  function handleNudgeSyncPoint(idx: number, deltaSec: number) {
    if (!onSyncPointsChange) return;
    const next = syncPoints.map((p, i) =>
      i === idx
        ? { ...p, ytSec: Math.max(0, Math.round((p.ytSec + deltaSec) * 100) / 100) }
        : p
    );
    onSyncPointsChange(next);
    setLiveDriftSec(0);
  }

  function handleJumpAnchor(pt: SongVideoSyncPoint) {
    onJumpToSyncPoint?.(pt);
    const player = playerRef.current;
    if (player && readyRef.current) {
      try {
        player.seekTo(Math.max(0, pt.ytSec), true);
        lastAutoSeekAtRef.current = performance.now();
        setLiveDriftSec(0);
      } catch {
        // Ignore transient YT API errors
      }
    }
  }

  function formatSec(sec: number): string {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const rem = (s - m * 60).toFixed(1).padStart(4, '0');
    return `${m}:${rem}`;
  }

  return (
    <section
      className="rounded-xl border border-[#2b253d] bg-[#161320] px-3 py-2.5"
      aria-label="Synchronisation vidéo YouTube"
    >
      {!isOnline ? (
        <div className="flex items-center justify-between gap-2 text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>Hors ligne : la lecture YouTube reprendra au retour du réseau.</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#2b253d] p-1 text-[#8f86a8] hover:text-white"
            aria-label="Fermer le panneau YouTube"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div
            className={`grid grid-cols-1 gap-3 items-center ${
              expandedSize
                ? 'sm:grid-cols-[280px_1fr]'
                : 'sm:grid-cols-[160px_1fr]'
            }`}
          >
            {/* Compact Video embed */}
            <div className="relative">
              {selectedVideoId ? (
                <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-[#2b253d] bg-black">
                  <div
                    ref={playerContainerRef}
                    className="h-full w-full [&>iframe]:h-full [&>iframe]:w-full"
                  />
                  {(!ytReady || ytBuffering) && !ytError && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/65 text-[10px] text-[#ede9f5]">
                      <Loader2 className="mr-1 h-3 w-3 animate-spin text-[#c9a7eb]" />
                      {ytBuffering ? 'Tampon…' : 'Vidéo…'}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex aspect-video w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#2b253d] bg-[#0d0b12]/70 px-2 text-center text-[10px] text-[#8f86a8]">
                  <Youtube className="h-3.5 w-3.5 text-[#5c5375]" />
                  <span>Aucune vidéo</span>
                </div>
              )}
            </div>

            {/* Sleek single-zone controls */}
            <div className="flex min-w-0 flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <Youtube className="h-4 w-4 shrink-0 text-red-400" />
                  <span className="font-['Outfit'] text-xs font-semibold text-white whitespace-nowrap">
                    Vidéo
                  </span>
                  {selectedVideoId && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#a39bb8] whitespace-nowrap">
                      {ytError ? (
                        <span className="text-amber-300">{ytError}</span>
                      ) : ytReady ? (
                        <>
                          <CheckCircle2
                            className={`h-3 w-3 ${syncGood ? 'text-emerald-400' : 'text-amber-400'}`}
                          />
                          <span className={syncGood ? 'text-emerald-300' : 'text-amber-300'}>
                            {!ytPlaying ? 'Prête' : liveDriftSec === null || syncGood ? 'Synchronisée' : 'Synchronisation…'}
                          </span>
                        </>
                      ) : (
                        <span>Connexion…</span>
                      )}
                    </span>
                  )}
                  {showSettings && rateMismatch && ytReady && (
                    <span
                      className="text-[11px] font-mono text-amber-300 whitespace-nowrap tabular-nums"
                      title="YouTube arrondit la vitesse aux paliers standard (50%, 75%, 100%, 125%…)"
                    >
                      · YT {appliedYtRate}×
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {selectedVideoId && (
                    <button
                      type="button"
                      onClick={() => setExpandedSize((v) => !v)}
                      className="rounded-md border border-[#2b253d] bg-[#1e1a2b] p-1.5 text-[#a39bb8] hover:text-white"
                      title={expandedSize ? 'Réduire la vidéo' : 'Agrandir la vidéo'}
                      aria-label={expandedSize ? 'Réduire la vidéo' : 'Agrandir la vidéo'}
                    >
                      {expandedSize ? (
                        <Minimize2 className="h-3.5 w-3.5" />
                      ) : (
                        <Maximize2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowSettings((v) => !v)}
                    aria-expanded={showSettings}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      showSettings
                        ? 'border-[#8a4fd1] bg-[#663399]/30 text-[#e3d1f7]'
                        : 'border-[#2b253d] bg-[#1e1a2b] text-[#c6bed8] hover:text-white'
                    }`}
                    title="Réglage fin du décalage et lien YouTube personnalisé"
                  >
                    <Sliders className="h-3 w-3" />
                    Décalage
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-md border border-[#2b253d] p-1.5 text-[#8f86a8] hover:bg-[#1e1a2b] hover:text-white"
                    aria-label="Fermer le panneau YouTube"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {videos.length > 0 && (
                  <select
                    value={selectedVideoId}
                    onChange={(e) => onSelectVideo(e.target.value)}
                    className="max-w-[200px] rounded-md border border-[#2b253d] bg-[#0d0b12] px-2 py-1 text-[11px] text-white focus:border-[#8a4fd1] focus:outline-none"
                    aria-label="Choisir la version vidéo"
                  >
                    {videos.map((v) => (
                      <option key={v.videoId} value={v.videoId}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={onToggleMuteSynth}
                  aria-pressed={!synthMutedForYoutube}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    synthMutedForYoutube
                      ? 'border-[#2b253d] bg-[#1e1a2b] text-[#c6bed8] hover:border-[#8a4fd1]/60 hover:text-white'
                      : 'border-emerald-500/60 bg-emerald-600/25 text-emerald-100 hover:bg-emerald-600/35'
                  }`}
                  title={
                    synthMutedForYoutube
                      ? 'Tu entends seulement la vidéo'
                      : 'Tu entends la vidéo et la tablature'
                  }
                >
                  {synthMutedForYoutube ? (
                    <VolumeX className="h-3 w-3 text-[#8f86a8]" />
                  ) : (
                    <Volume2 className="h-3 w-3 text-emerald-400" />
                  )}
                  {synthMutedForYoutube ? 'Ajouter le son de la tablature' : 'Couper le son de la tablature'}
                </button>

                {showSettings && (<>
                <div className="flex items-center gap-1 text-[11px] font-mono text-[#a39bb8] tabular-nums">
                  <button
                    type="button"
                    onClick={() =>
                      onOffsetChange(Math.max(-30, Math.min(30, Math.round((offsetSec - 0.2) * 10) / 10)))
                    }
                    className="rounded border border-[#2b253d] bg-[#0d0b12] px-1.5 py-0.5 hover:text-white"
                    title="Reculer la vidéo de 0,2 s"
                  >
                    -0.2
                  </button>
                  <span className="min-w-[44px] text-center text-white">
                    {offsetSec >= 0 ? `+${offsetSec.toFixed(1)}s` : `${offsetSec.toFixed(1)}s`}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onOffsetChange(Math.max(-30, Math.min(30, Math.round((offsetSec + 0.2) * 10) / 10)))
                    }
                    className="rounded border border-[#2b253d] bg-[#0d0b12] px-1.5 py-0.5 hover:text-white"
                    title="Avancer la vidéo de 0,2 s"
                  >
                    +0.2
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!ytReady}
                  onClick={handleCalibrateHere}
                  className="inline-flex items-center gap-1 rounded-md border border-[#8a4fd1]/50 bg-[#663399]/20 px-2 py-1 text-[11px] font-medium text-[#e3d1f7] hover:bg-[#663399] hover:text-white disabled:opacity-40 whitespace-nowrap"
                  title="Calcule le décalage global à partir de la position actuelle"
                >
                  <LocateFixed className="h-3 w-3" />
                  Caler ici
                </button>

                {onSyncPointsChange && (
                  <button
                    type="button"
                    disabled={!ytReady}
                    onClick={handleAddSyncPointHere}
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/25 hover:text-white disabled:opacity-40 whitespace-nowrap"
                    title="Ajoute un repère multi-points (intro, refrain, pont) pour compenser toute dérive de tempo"
                  >
                    <Pin className="h-3 w-3" />
                    + Repère{syncPoints.length > 0 ? ` (${syncPoints.length})` : ''}
                  </button>
                )}

                <a
                  href={youtubeSearchUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-1.5 py-1 text-[11px] text-[#8f86a8] hover:text-[#e3d1f7] whitespace-nowrap"
                  title="Chercher une autre version sur YouTube"
                >
                  <ExternalLink className="h-3 w-3" />
                  Chercher
                </a>
                </>)}
              </div>

              {autoplayBlockedHint && selectedVideoId && !ytError && !ytPlaying && (
                <p className="text-[11px] leading-snug text-amber-300">
                  La vidéo n’a pas démarré automatiquement : clique une fois sur le lecteur YouTube (en haut à gauche) pour autoriser la lecture synchronisée.
                </p>
              )}

              {/* Many rights holders refuse embedding on a bare IP address but accept localhost */}
              {(fallbackNotice || ytError) && window.location.hostname === '127.0.0.1' && (
                <p className="text-[11px] leading-snug text-amber-200">
                  Astuce : YouTube refuse davantage de vidéos sur 127.0.0.1. Ouvre plutôt{' '}
                  <a
                    href={`http://localhost:${window.location.port}/`}
                    className="font-semibold underline hover:text-white"
                  >
                    localhost:{window.location.port}
                  </a>{' '}
                  (bibliothèque séparée : utilise « Sauvegarde globale » puis « Restaurer tout » pour la transférer).
                </p>
              )}

              {fallbackNotice && !ytError && (
                <p className="text-[11px] leading-snug text-sky-300">
                  {fallbackNotice}
                </p>
              )}

              {selectedVideoId && syncPoints.length === 0 && Math.abs(offsetSec) < 0.01 && (
                <p className="text-[11px] leading-snug text-amber-200/85">
                  Aucun repère Songsterr dans ce fichier : mets en pause sur la 1ʳᵉ note puis clique « Caler ici » ou « + Repère ».
                </p>
              )}
            </div>
          </div>

          {showSettings && (
            <div className="space-y-3 border-t border-[#2b253d] pt-2.5">
              {(() => {
                const activeVid = videos.find((v) => v.videoId === selectedVideoId);
                const maxTabSec = syncPoints.reduce((m, p) => Math.max(m, p.tabSec), 0);
                const audit = auditVideoSyncPoints(
                  syncPoints,
                  Math.max(totalSongDurationSec, maxTabSec, readAccurateTabSec(), 60),
                  activeVid?.feature
                );
                const toneCls =
                  audit.confidence === 'high'
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                    : audit.confidence === 'medium'
                    ? 'border-sky-500/35 bg-sky-500/10 text-sky-200'
                    : 'border-amber-500/35 bg-amber-500/10 text-amber-200';
                return (
                  <div className={`rounded-md border px-2.5 py-1.5 text-[10px] ${toneCls}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <strong>Qualité synchro :</strong> {audit.label} ({audit.anchorCount} repère(s))
                        {audit.anchorCount > 1 && (
                          <> · dérive début→fin : {audit.driftSec >= 0 ? '+' : ''}{audit.driftSec.toFixed(2)} s</>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className={audit.coveredZones.start ? 'font-semibold' : 'opacity-45'}>Déb</span>
                        <span className={audit.coveredZones.earlyMotif ? 'font-semibold' : 'opacity-45'}>Motif</span>
                        <span className={audit.coveredZones.middle ? 'font-semibold' : 'opacity-45'}>Mil</span>
                        <span className={audit.coveredZones.end ? 'font-semibold' : 'opacity-45'}>Fin</span>
                      </span>
                    </div>
                    {audit.warnings.length > 0 && (
                      <div className="mt-1 opacity-90">{audit.warnings.join(' ')}</div>
                    )}
                  </div>
                );
              })()}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[#b8b0cc]">
                    <label htmlFor="yt-offset-range">Décalage fin vidéo / partition</label>
                    <div className="flex items-center gap-1.5 font-mono text-[10px]">
                      <button
                        type="button"
                        onClick={() =>
                          onOffsetChange(Math.max(-30, Math.min(30, Math.round((offsetSec - 0.05) * 20) / 20)))
                        }
                        className="rounded border border-[#2b253d] bg-[#0d0b12] px-1.5 py-0.5 text-[#c6bed8] hover:text-white"
                      >
                        -0.05
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onOffsetChange(Math.max(-30, Math.min(30, Math.round((offsetSec + 0.05) * 20) / 20)))
                        }
                        className="rounded border border-[#2b253d] bg-[#0d0b12] px-1.5 py-0.5 text-[#c6bed8] hover:text-white"
                      >
                        +0.05
                      </button>
                      <button
                        type="button"
                        onClick={() => onOffsetChange(0)}
                        className="text-[#c9a7eb] hover:underline"
                      >
                        Réinit. ({offsetSec.toFixed(2)}s)
                      </button>
                    </div>
                  </div>
                  <input
                    id="yt-offset-range"
                    type="range"
                    min={-15}
                    max={15}
                    step={0.05}
                    value={Math.max(-15, Math.min(15, offsetSec))}
                    onChange={(e) => onOffsetChange(Math.round(Number(e.target.value) * 20) / 20)}
                    className="w-full cursor-pointer accent-[#663399]"
                  />
                </div>

                <form onSubmit={handleAddCustomSubmit} className="space-y-1">
                  <label className="block text-[11px] text-[#b8b0cc]">
                    Associer un autre lien YouTube
                  </label>
                  <div className="flex items-center gap-1.5">
                    <div className="relative flex-1">
                      <Link2 className="pointer-events-none absolute left-2.5 top-1.5 h-3.5 w-3.5 text-[#7c7396]" />
                      <input
                        type="text"
                        value={customUrl}
                        onChange={(e) => setCustomUrl(e.target.value)}
                        placeholder="https://youtu.be/... ou ID 11 car."
                        className="w-full rounded-md border border-[#2b253d] bg-[#0d0b12] py-1 pl-8 pr-2 text-xs text-white placeholder-[#6d6487] focus:border-[#8a4fd1] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="rounded-md bg-[#663399] px-3 py-1 text-xs font-semibold text-white hover:bg-[#7b42b5] whitespace-nowrap shrink-0"
                    >
                      Lier
                    </button>
                  </div>
                  {urlError && <p className="text-[11px] text-red-400">{urlError}</p>}
                </form>
              </div>

              {onSyncPointsChange && (
                <div className="rounded-lg border border-[#2b253d] bg-[#0d0b12]/70 p-2.5 text-[11px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-medium text-[#ede9f5]">
                      Repères multi-points ({syncPoints.length})
                      {syncPoints.length >= 2 && (
                        <span className="ml-2 font-normal text-emerald-300">
                          · Interpolation active (compense la dérive de tempo)
                        </span>
                      )}
                    </div>
                    {syncPoints.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onSyncPointsChange([])}
                        className="text-[10px] text-[#a39bb8] hover:text-rose-300"
                      >
                        Tout effacer
                      </button>
                    )}
                  </div>
                  {syncPoints.length === 0 ? (
                    <p className="mt-1 text-[#8f86a8]">
                      Si la vidéo dérive sur un morceau live ou ancien, mets pause sur un repère clair (intro, refrain, pont) et clique sur « + Repère ».
                    </p>
                  ) : (
                    <div className="mt-2 max-h-40 overflow-y-auto pr-1 flex flex-wrap gap-1.5">
                      {syncPoints.map((pt, idx) => (
                        <span
                          key={`${pt.tabSec}-${idx}`}
                          className="inline-flex items-center gap-1 rounded border border-[#2b253d] bg-[#161320] px-1.5 py-0.5 font-mono text-[10px] text-[#d6cfe6] tabular-nums"
                        >
                          <button
                            type="button"
                            onClick={() => handleJumpAnchor(pt)}
                            className="inline-flex items-center gap-1 hover:text-white"
                            title="Aller à ce repère (partition + vidéo + toutes pistes)"
                          >
                            <span className="text-[#c9a7eb]">{pt.label ?? `#${idx + 1}`}</span>
                            <span>
                              {formatSec(pt.tabSec)} → {formatSec(pt.ytSec)}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleNudgeSyncPoint(idx, -0.05)}
                            className="rounded px-0.5 text-[#8f86a8] hover:bg-[#2b253d] hover:text-white"
                            title="Reculer la vidéo de 0,05 s sur ce repère"
                            aria-label="Reculer ce repère"
                          >
                            −
                          </button>
                          <button
                            type="button"
                            onClick={() => handleNudgeSyncPoint(idx, 0.05)}
                            className="rounded px-0.5 text-[#8f86a8] hover:bg-[#2b253d] hover:text-white"
                            title="Avancer la vidéo de 0,05 s sur ce repère"
                            aria-label="Avancer ce repère"
                          >
                            +
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onSyncPointsChange(syncPoints.filter((_, i) => i !== idx))
                            }
                            className="ml-0.5 text-[#8f86a8] hover:text-rose-300"
                            aria-label="Supprimer ce repère"
                          >
                            <Trash2 className="h-2.5 w-2.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
