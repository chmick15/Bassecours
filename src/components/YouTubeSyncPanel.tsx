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
  /** Vitesse moyenne de la tablature pendant les 6 prochaines secondes de vidéo. */
  aheadRate: number;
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
        script.remove();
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
  onSelectVideo: (videoId: string) => void;
  onAddCustomVideo: (video: SongYoutubeVideo) => void;
  onOffsetChange: (nextOffsetSec: number) => void;
  onSyncPointsChange?: (nextPoints: SongVideoSyncPoint[]) => void;
  onJumpToSyncPoint?: (pt: SongVideoSyncPoint) => void;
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
  onSelectVideo,
  onAddCustomVideo,
  onOffsetChange,
  onSyncPointsChange,
  onJumpToSyncPoint,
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
  /** Une vidéo qui vient d'être ouverte rejoint la partition ; ensuite, c'est la partition qui la suit. */
  const joinTabRef = useRef(false);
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

  // Connecté au wifi mais sans internet, YouTube ne répond jamais : on n'attend pas plus de 6 secondes.
  useEffect(() => {
    if (!open || !isOnline || !selectedVideoId || ytReady || ytError) return;
    const t = window.setTimeout(() => {
      failedVideoIdsRef.current.add(selectedVideoId);
      wantsPlayRef.current = false;
      setYtError('La vidéo ne répond pas : tu joues avec les instruments.');
    }, 6000);
    return () => window.clearTimeout(t);
  }, [open, isOnline, selectedVideoId, ytReady, ytError]);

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
              // Arrivée trop tard : on joue déjà avec les instruments.
              if (failedVideoIdsRef.current.has(videoId)) return;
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
                setYtError(`Lecture intégrée bloquée par YouTube (code ${code}) — essaie une autre version ou un lien perso.`);
              } else if (code === 100) {
                setYtError('Vidéo introuvable ou privée (code 100) — essaie une autre version.');
              } else if (code === 2) {
                setYtError('Identifiant YouTube invalide (code 2).');
              } else {
                setYtError(
                  code
                    ? `Flux YouTube bloqué (code ${code}) — essaie une autre version.`
                    : 'Flux bloqué — essaie une autre version.'
                );
              }
            },
          },
        });
        playerRef.current = createdPlayer;
        joinTabRef.current = true;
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
        if (joinTabRef.current) {
          // Elle charge encore sa position : sa première heure est fausse, la partition ne doit pas y sauter.
          if (Math.abs(drift) > 1.15) {
            if (now - lastAutoSeekAtRef.current > 1500) {
              lastAutoSeekAtRef.current = now;
              player.seekTo(resolveYoutubeTimeFromSyncPoints(actualTabSec, offsetSecRef.current, pts), true);
            }
            return;
          }
          joinTabRef.current = false;
        }

        onYtMasterTickRef.current?.({
          ytSec: smoothYtSec,
          tabSec: targetTabSec,
          localRate,
          aheadRate: Math.max(0.65, Math.min(1.5, (resolveTabTimeFromYoutubeSec(smoothYtSec + 6, offsetSecRef.current, pts) - targetTabSec) / 6)),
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
  // Sans repère, l'écart mesuré ne prouve rien : la vidéo et la tablature partent ensemble, puis s'éloignent.
  const unsynced = syncPoints.length === 0;
  const syncGood = !unsynced && (liveDriftSec === null || Math.abs(liveDriftSec) <= 0.35);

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
      className="rounded-card bg-surface p-3"
      aria-label="Synchronisation vidéo YouTube"
    >
      {!isOnline ? (
        <div className="flex items-center justify-between gap-2 text-sm text-warning">
          <div className="flex items-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>Hors ligne : la lecture YouTube reprendra au retour du réseau.</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-quiet min-w-11 px-0"
            aria-label="Fermer le panneau YouTube"
          >
            <X className="h-5 w-5.5" />
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div
            className={`grid gap-3 items-center ${
              expandedSize
                ? 'grid-cols-1 sm:grid-cols-[280px_1fr]'
                : 'grid-cols-[112px_1fr] sm:grid-cols-[160px_1fr]'
            }`}
          >
            {/* Compact Video embed */}
            <div className="relative">
              {selectedVideoId ? (
                <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-line bg-black">
                  <div
                    ref={playerContainerRef}
                    className="h-full w-full [&>iframe]:h-full [&>iframe]:w-full"
                  />
                  {(!ytReady || ytBuffering) && !ytError && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/65 text-sm text-ink">
                      <Loader2 className="mr-1 h-5 w-5 animate-spin text-accent-ink" />
                      {ytBuffering ? 'Tampon…' : 'Vidéo…'}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex aspect-video w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-line bg-bg/70 px-2 text-center text-sm text-muted">
                  <Youtube className="h-5 w-5.5 text-muted" />
                  <span>Aucune vidéo</span>
                </div>
              )}
            </div>

            {/* Sleek single-zone controls */}
            <div className="flex min-w-0 flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <Youtube className="h-5 w-5 shrink-0 text-muted" />
                  <span className="text-base font-semibold text-white whitespace-nowrap">
                    Vidéo
                  </span>
                  {selectedVideoId && (
                    <span className="inline-flex items-center gap-1 text-sm text-muted whitespace-nowrap">
                      {ytError ? (
                        <span className="text-warning">{ytError}</span>
                      ) : ytReady ? (
                        <>
                          {!unsynced && <CheckCircle2 className={`h-5 w-5 ${syncGood ? 'text-success' : 'text-warning'}`} />}
                          <span className={syncGood ? 'text-success' : 'text-warning'}>
                            {unsynced ? (Math.abs(offsetSec) < 0.01 ? 'Non calée' : 'Calée à la main') : !ytPlaying ? 'Prête' : syncGood ? 'Synchronisée' : 'Synchronisation…'}
                          </span>
                        </>
                      ) : (
                        <span>Connexion…</span>
                      )}
                    </span>
                  )}
                  {showSettings && rateMismatch && ytReady && (
                    <span
                      className="text-sm text-warning whitespace-nowrap tabular-nums"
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
                      className="btn btn-quiet min-w-11 px-0"
                      title={expandedSize ? 'Réduire la vidéo' : 'Agrandir la vidéo'}
                      aria-label={expandedSize ? 'Réduire la vidéo' : 'Agrandir la vidéo'}
                    >
                      {expandedSize ? (
                        <Minimize2 className="h-5 w-5.5" />
                      ) : (
                        <Maximize2 className="h-5 w-5.5" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowSettings((v) => !v)}
                    aria-pressed={showSettings}
                    aria-label="Décalage"
                    className="btn btn-quiet min-w-11 px-2"
                    title="Réglage fin du décalage et lien YouTube personnalisé"
                  >
                    <Sliders className="h-5 w-5" />
                    <span className="hidden sm:inline">Décalage</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn btn-quiet min-w-11 px-0"
                    aria-label="Fermer le panneau YouTube"
                  >
                    <X className="h-5 w-5.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {videos.length > 0 && (
                  <select
                    value={selectedVideoId}
                    onChange={(e) => onSelectVideo(e.target.value)}
                    className="field w-full max-w-[260px]"
                    aria-label="Choisir la version vidéo"
                  >
                    {videos.map((v) => (
                      <option key={v.videoId} value={v.videoId}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                )}

                {showSettings && (<>
                <div className="flex items-center gap-2 text-base tabular-nums">
                  <button
                    type="button"
                    onClick={() =>
                      onOffsetChange(Math.max(-30, Math.min(30, Math.round((offsetSec - 0.2) * 10) / 10)))
                    }
                    className="btn btn-secondary px-3"
                    title="Reculer la vidéo de 0,2 s"
                  >
                    -0.2
                  </button>
                  <span className="min-w-14 text-center text-white">
                    {offsetSec >= 0 ? `+${offsetSec.toFixed(1)}s` : `${offsetSec.toFixed(1)}s`}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onOffsetChange(Math.max(-30, Math.min(30, Math.round((offsetSec + 0.2) * 10) / 10)))
                    }
                    className="btn btn-secondary px-3"
                    title="Avancer la vidéo de 0,2 s"
                  >
                    +0.2
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!ytReady}
                  onClick={handleCalibrateHere}
                  className="btn btn-secondary"
                  title="Calcule le décalage global à partir de la position actuelle"
                >
                  <LocateFixed className="h-5 w-5" />
                  Caler ici
                </button>

                {onSyncPointsChange && (
                  <button
                    type="button"
                    disabled={!ytReady}
                    onClick={handleAddSyncPointHere}
                    className="btn btn-secondary"
                    title="Ajoute un repère multi-points (intro, refrain, pont) pour compenser toute dérive de tempo"
                  >
                    <Pin className="h-5 w-5" />
                    + Repère{syncPoints.length > 0 ? ` (${syncPoints.length})` : ''}
                  </button>
                )}

                <a
                  href={youtubeSearchUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-quiet"
                  title="Chercher une autre version sur YouTube"
                >
                  <ExternalLink className="h-5 w-5" />
                  Chercher
                </a>
                </>)}
              </div>

              {autoplayBlockedHint && selectedVideoId && !ytError && !ytPlaying && (
                <p className="text-sm leading-relaxed text-warning">
                  La vidéo n’a pas démarré automatiquement : clique une fois sur le lecteur YouTube (en haut à gauche) pour autoriser la lecture synchronisée.
                </p>
              )}

              {/* Many rights holders refuse embedding on a bare IP address but accept localhost */}
              {(fallbackNotice || ytError) && window.location.hostname === '127.0.0.1' && (
                <p className="text-sm leading-relaxed text-warning">
                  Astuce : YouTube refuse davantage de vidéos sur 127.0.0.1. Ouvre plutôt{' '}
                  <a
                    href={`http://localhost:${window.location.port}/`}
                    className="font-semibold underline hover:text-white"
                  >
                    localhost:{window.location.port}
                  </a>{' '}
                  (bibliothèque séparée : dans Programme, « Enregistrer une copie » ici, puis « Reprendre une copie » là-bas).
                </p>
              )}

              {fallbackNotice && !ytError && (
                <p className="text-sm leading-relaxed text-accent-ink">
                  {fallbackNotice}
                </p>
              )}

              {selectedVideoId && syncPoints.length === 0 && Math.abs(offsetSec) < 0.01 && (
                <p className="text-sm leading-relaxed text-warning">
                  Ce fichier n’a pas de repères. Réimporte la chanson avec le script de capture actuel, ou ouvre « Décalage », mets en pause sur la 1ʳᵉ note, puis clique « Caler ici ».
                </p>
              )}
            </div>
          </div>

          {showSettings && (
            <div className="space-y-3 border-t border-line pt-2.5">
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
                    ? 'border-success/35 bg-success/10 text-success'
                    : audit.confidence === 'medium'
                    ? 'border-accent-ink/35 bg-accent-ink/10 text-accent-ink'
                    : 'border-warning/35 bg-warning/10 text-warning';
                return (
                  <div className={`rounded-md border px-2.5 py-1.5 text-sm ${toneCls}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <strong>Qualité synchro :</strong> {audit.label} ({audit.anchorCount} repère(s))
                        {audit.anchorCount > 1 && (
                          <> · dérive début→fin : {audit.driftSec >= 0 ? '+' : ''}{audit.driftSec.toFixed(2)} s</>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className={audit.coveredZones.start ? 'font-semibold' : 'opacity-60'}>Déb</span>
                        <span className={audit.coveredZones.earlyMotif ? 'font-semibold' : 'opacity-60'}>Motif</span>
                        <span className={audit.coveredZones.middle ? 'font-semibold' : 'opacity-60'}>Mil</span>
                        <span className={audit.coveredZones.end ? 'font-semibold' : 'opacity-60'}>Fin</span>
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
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
                    <label htmlFor="yt-offset-range">Décalage fin vidéo / partition</label>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onOffsetChange(Math.max(-30, Math.min(30, Math.round((offsetSec - 0.05) * 20) / 20)))
                        }
                        className="btn btn-secondary px-3"
                      >
                        -0.05
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onOffsetChange(Math.max(-30, Math.min(30, Math.round((offsetSec + 0.05) * 20) / 20)))
                        }
                        className="btn btn-secondary px-3"
                      >
                        +0.05
                      </button>
                      <button
                        type="button"
                        onClick={() => onOffsetChange(0)}
                        className="btn btn-quiet"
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
                    className="h-8 w-full cursor-pointer accent-accent-ink"
                  />
                </div>

                <form onSubmit={handleAddCustomSubmit} className="space-y-1">
                  <label className="block text-sm text-muted">
                    Associer un autre lien YouTube
                  </label>
                  <div className="flex items-center gap-1.5">
                    <div className="relative flex-1">
                      <Link2 className="pointer-events-none absolute left-3 top-3 h-5 w-5 text-muted" />
                      <input
                        type="text"
                        value={customUrl}
                        onChange={(e) => setCustomUrl(e.target.value)}
                        placeholder="https://youtu.be/... ou ID 11 car."
                        className="field w-full pl-10"
                      />
                    </div>
                    <button
                      type="submit"
                      className="btn btn-secondary shrink-0"
                    >
                      Lier
                    </button>
                  </div>
                  {urlError && <p className="text-sm text-danger">{urlError}</p>}
                </form>
              </div>

              {onSyncPointsChange && (
                <div className="rounded-lg bg-bg p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-medium text-ink">
                      Repères multi-points ({syncPoints.length})
                      {syncPoints.length >= 2 && (
                        <span className="ml-2 font-normal text-success">
                          · Interpolation active (compense la dérive de tempo)
                        </span>
                      )}
                    </div>
                    {syncPoints.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onSyncPointsChange([])}
                        className="btn btn-quiet"
                      >
                        Tout effacer
                      </button>
                    )}
                  </div>
                  {syncPoints.length === 0 ? (
                    <p className="mt-1 text-muted">
                      Si la vidéo dérive sur un morceau live ou ancien, mets pause sur un repère clair (intro, refrain, pont) et clique sur « + Repère ».
                    </p>
                  ) : (
                    <div className="mt-2 flex max-h-32 flex-wrap gap-2 overflow-y-auto pr-1">
                      {syncPoints.map((pt, idx) => (
                        <span
                          key={`${pt.tabSec}-${idx}`}
                          className="inline-flex items-center rounded-lg bg-raised text-ink tabular-nums"
                        >
                          <button
                            type="button"
                            onClick={() => handleJumpAnchor(pt)}
                            className="inline-flex min-h-11 items-center gap-2 px-3 hover:text-white"
                            title="Aller à ce repère (partition + vidéo + toutes pistes)"
                          >
                            <span className="text-accent-ink">{pt.label ?? `#${idx + 1}`}</span>
                            <span>
                              {formatSec(pt.tabSec)} → {formatSec(pt.ytSec)}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleNudgeSyncPoint(idx, -0.05)}
                            className="btn btn-quiet min-w-11 px-0"
                            title="Reculer la vidéo de 0,05 s sur ce repère"
                            aria-label="Reculer ce repère"
                          >
                            −
                          </button>
                          <button
                            type="button"
                            onClick={() => handleNudgeSyncPoint(idx, 0.05)}
                            className="btn btn-quiet min-w-11 px-0"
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
                            className="btn btn-quiet min-w-11 px-0"
                            aria-label="Supprimer ce repère"
                          >
                            <Trash2 className="h-5 w-5" />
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
