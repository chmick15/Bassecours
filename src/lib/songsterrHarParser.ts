import type { LibrarySong } from './libraryStore';
import {
  computePlayedBarStartSeconds,
  isRealBassTuning,
  pickBassTrack,
  readTempos,
  SongsterrExportFile,
  SongsterrTrack,
  songsterrJsonToMusicXml,
  SongVideoSyncPoint,
  SongYoutubeVideo,
  SongYoutubeVideoFeature,
} from './songsterrJson';

interface HarContent {
  text?: string;
  encoding?: string;
  mimeType?: string;
}

interface HarEntry {
  request?: {
    method?: string;
    url?: string;
  };
  response?: {
    status?: number;
    content?: HarContent;
  };
}

interface HarLog {
  log?: {
    pages?: Array<{ title?: string }>;
    entries?: HarEntry[];
  };
}

interface SongsterrMetaVideo {
  id?: number;
  status?: string;
  feature?: string | null;
  videoId?: string;
}

interface SongsterrMetaResponse {
  songId?: number;
  revisionId?: number;
  title?: string;
  artist?: string;
  tags?: string[];
  videos?: SongsterrMetaVideo[];
  audioV4?: string;
  tracks?: Array<{
    name?: string;
    instrument?: string;
    instrumentId?: number;
    tuning?: number[];
    capo?: number;
    twelveStringSound?: boolean;
    isVocalTrack?: boolean;
    volume?: number;
    balance?: number;
  }>;
}

interface HarChords { segments?: Array<{ chord?: string; start_tick?: number; end_tick?: number; confidence?: number }> }

interface ParsedHarSongCandidate {
  id: string;
  songId?: number;
  revisionId?: number;
  title: string;
  artist: string;
  tempoBpm: number;
  trackCount: number;
  measureCount: number;
  hasBassTrack: boolean;
  hasLyrics: boolean;
  tags: string[];
  youtubeVideos: SongYoutubeVideo[];
  videoSyncPoints?: Record<string, SongVideoSyncPoint[]>;
  suggestedStyle: string;
  bassTrackName?: string;
  bassTuning?: number[];
  sourceUrl?: string;
  songJson: SongsterrExportFile;
  musicXml: string;
  /** Human-readable limits of this capture (missing tracks, lyrics, video sync...) */
  warnings?: string[];
}

function decodeHarText(content?: HarContent): string | null {
  if (!content?.text) return null;
  if (content.encoding === 'base64') {
    try {
      const bin = atob(content.text);
      const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
      return new TextDecoder('utf-8').decode(bytes);
    } catch {
      return null;
    }
  }
  return content.text;
}

function tryParseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function extractSongsterrStateMetaFromHtml(html: string | null): SongsterrMetaResponse | null {
  if (!html || !html.includes('id="state"')) return null;
  const match = html.match(/<script[^>]*id="state"[^>]*>([\s\S]*?)<\/script>/i);
  if (!match?.[1]) return null;
  const state = tryParseJson<{ meta?: { current?: SongsterrMetaResponse } }>(match[1]);
  const current = state?.meta?.current;
  if (current && (current.title || current.tracks || current.videos)) {
    return current;
  }
  return null;
}

function titleFromSongsterrUrl(url?: string): { artist?: string; title?: string } {
  if (!url) return {};
  const match = url.match(/songsterr\.com\/a\/wsa\/([a-z0-9-]+?)(?:-tab|-bass-tab|-drum-tab)?-s\d+/i);
  if (!match) return {};
  const words = match[1].split('-').filter(Boolean);
  if (words.length < 2) return { title: words.join(' ') };
  const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
  return {
    title: words.map(cap).join(' '),
  };
}

function detectBassInfoFromTracks(tracks: SongsterrTrack[]): {
  hasBassTrack: boolean;
  bassTrackName?: string;
  bassTuning?: number[];
} {
  const bassTrack = pickBassTrack(tracks);
  if (!bassTrack) return { hasBassTrack: false };
  return {
    hasBassTrack: true,
    bassTrackName: bassTrack.name || bassTrack.instrument,
    // A guitar imitating a bass is re-fingered on a standard 4-string bass by the player
    bassTuning: isRealBassTuning(bassTrack.tuning) ? bassTrack.tuning : undefined,
  };
}

export function formatTuningLabel(tuning?: number[]): string {
  if (!tuning || tuning.length === 0) return 'Standard 4 cordes (E A D G)';
  const names = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const notes = [...tuning].reverse().map((m) => names[((m % 12) + 12) % 12]);
  return `${tuning.length} cordes (${notes.join(' ')})`;
}

function extractYoutubeVideosFromMeta(videos?: SongsterrMetaVideo[]): SongYoutubeVideo[] {
  if (!Array.isArray(videos) || videos.length === 0) return [];

  const featureOrder: Record<SongYoutubeVideoFeature, number> = {
    official: 0,
    backing: 1,
    solo: 2,
    alternative: 3,
  };

  const labelByFeature: Record<SongYoutubeVideoFeature, string> = {
    official: 'Version originale',
    backing: 'Backing / Play-along',
    solo: 'Solo / Isolé',
    alternative: 'Alternative / Live',
  };

  const seen = new Map<string, SongYoutubeVideo>();
  for (const v of videos) {
    if (!v || typeof v.videoId !== 'string') continue;
    const vid = v.videoId.trim();
    if (!/^[a-zA-Z0-9_-]{11}$/.test(vid)) continue;
    if (v.status && v.status !== 'done') continue;

    let feature: SongYoutubeVideoFeature = 'alternative';
    let label = labelByFeature.alternative;
    if (v.feature === null || v.feature === undefined || v.feature === '') {
      feature = 'official';
      label = labelByFeature.official;
    } else if (v.feature === 'backing') {
      feature = 'backing';
      label = labelByFeature.backing;
    } else if (v.feature === 'playthrough') {
      feature = 'backing';
      label = 'Playthrough';
    } else if (v.feature === 'solo') {
      feature = 'solo';
      label = labelByFeature.solo;
    }

    const existing = seen.get(vid);
    if (!existing || featureOrder[feature] < featureOrder[existing.feature]) {
      seen.set(vid, {
        videoId: vid,
        feature,
        label,
      });
    }
  }

  const ordered = [...seen.values()].sort((a, b) => featureOrder[a.feature] - featureOrder[b.feature]);
  const counts: Record<SongYoutubeVideoFeature, number> = {
    official: 0,
    backing: 0,
    solo: 0,
    alternative: 0,
  };

  return ordered.slice(0, 16).map((item) => {
    counts[item.feature]++;
    const n = counts[item.feature];
    return {
      ...item,
      label: n > 1 ? `${item.label} #${n}` : item.label,
    };
  });
}

function normalizeSongsterrTags(tags?: string[]): string[] {
  if (!Array.isArray(tags)) return [];
  const cleaned = new Set<string>();
  for (const t of tags) {
    if (typeof t !== 'string') continue;
    const trimmed = t.trim().toLowerCase();
    if (!trimmed || trimmed.startsWith('remark/') || trimmed === 'hot' || trimmed.length > 28) continue;
    cleaned.add(trimmed);
    if (cleaned.size >= 10) break;
  }
  return [...cleaned];
}

function inferStyleFromTags(tags?: string[]): string {
  if (!tags || tags.length === 0) return 'Rock Alternatif';
  const primary = tags.slice(0, 4).join(' ').toLowerCase();
  const all = tags.join(' ').toLowerCase();

  for (const text of [primary, all]) {
    if (/metal|hard\s*rock|thrash|grunge|heavy/.test(text)) return 'Metal / Hard Rock';
    if (/funk|soul|disco|r&b|motown/.test(text)) return 'Funk / Soul';
    if (/reggae|ska|dub/.test(text)) return 'Reggae / Ska';
    if (/classic\s*rock|70s|60s|oldies|soft\s*rock/.test(text)) return 'Classic Rock';
    if (/electronic|hip-hop|hip\s*hop/.test(text)) return 'Pop / Indie';
    if (/alternative\s*rock|alt\s*rock|garage\s*rock|punk/.test(text)) return 'Rock Alternatif';
    if (/jazz|blues/.test(text)) return 'Jazz / Blues';
    if (/pop|indie/.test(text)) return 'Pop / Indie';
  }
  return 'Rock Alternatif';
}

function detectLyricsInTracks(tracks: SongsterrTrack[]): boolean {
  return tracks.some((t) => {
    if (typeof t.newLyrics === 'string') {
      return t.newLyrics.trim().replace(/\u00a0/g, '').length > 0;
    }
    return (
      Array.isArray(t.newLyrics) &&
      t.newLyrics.some(
        (l) => typeof l?.text === 'string' && l.text.trim().replace(/\u00a0/g, '').length > 0
      )
    );
  });
}

export function parseYoutubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = url.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const embedMatch = url.pathname.match(/\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
      if (embedMatch) return embedMatch[1];
    }
  } catch {
    return null;
  }
  return null;
}

type VideoPoints = { videoId?: string; points?: number[] | null; status?: string; feature?: string | null; id?: number; tracks?: number[] | null };

/**
 * Relie les repères vidéo de Songsterr à l'horloge de la tablature.
 *
 * Le repère n° i donne la seconde de la vidéo où commence la i-ième mesure JOUÉE, reprises comprises (« Crush » :
 * 47 mesures écrites, 97 jouées, 97 repères). Une tablature peut être plus longue que l'enregistrement
 * (« Men in Black » : 209 mesures, 96 repères) : les repères valent alors pour le début, à condition que les mesures
 * de la vidéo avancent régulièrement par rapport à celles de la tablature.
 */
export function alignVideoPoints(
  list: VideoPoints[],
  played: { unrolledBarStartSec: number[]; endSec: number }
): { syncPoints: Record<string, SongVideoSyncPoint[]>; coveredBars: Record<string, number> } {
  const starts = [...played.unrolledBarStartSec, played.endSec];
  const bars = starts.length - 1;
  const tolerance = Math.max(12, Math.round(bars * 0.25));
  const syncPoints: Record<string, SongVideoSyncPoint[]> = {};
  const coveredBars: Record<string, number> = {};

  for (const item of list) {
    const vid = item?.videoId?.trim();
    const points = item?.points;
    if (!vid || !Array.isArray(points) || points.length === 0) continue;
    // Beaucoup plus de repères que de mesures : ils décrivent un autre arrangement.
    if (points.length - bars > tolerance) continue;
    if (bars - points.length > tolerance && !isSteady(points, starts)) continue;
    // Une même vidéo peut revenir plusieurs fois : on garde la liste la plus proche du nombre de mesures.
    if (coveredBars[vid] !== undefined && Math.abs(points.length - bars) >= Math.abs(coveredBars[vid] - bars)) continue;

    const anchors: SongVideoSyncPoint[] = [];
    let last = -Infinity;
    const count = Math.min(points.length, bars);
    const add = (bar: number, sec: number, label: string) => {
      anchors.push({ tabSec: Math.round(starts[bar] * 1000) / 1000, ytSec: Math.round(sec * 1000) / 1000, label });
    };
    for (let i = 0; i < count; i++) {
      const sec = Number(points[i]);
      // Une seconde négative est normale : la vidéo commence après la première mesure. Un zéro ou un retour en arrière ne l'est pas.
      if (!Number.isFinite(sec) || (i > 0 && sec === 0) || sec < last - 0.05) continue;
      last = Math.max(last, sec);
      add(i, sec, `m.${i + 1}`);
    }
    // La dernière mesure n'a pas de fin écrite : Songsterr lui donne la durée de la précédente, nous aussi.
    const [before, end] = [points[count - 2], points[count - 1]];
    if (count >= 2 && anchors[anchors.length - 1]?.label === `m.${count}` && end > before) add(count, end + (end - before), 'fin');
    if (anchors.length > 0) {
      syncPoints[vid] = anchors;
      coveredBars[vid] = points.length;
    }
  }
  return { syncPoints, coveredBars };
}

/** Vrai si presque toutes les mesures de la vidéo durent la même fraction de celles de la tablature. */
function isSteady(points: number[], starts: number[]): boolean {
  if (points.length < 8) return false;
  const ratios: number[] = [];
  for (let i = 1; i < points.length; i++) ratios.push((points[i] - points[i - 1]) / Math.max(0.01, starts[i] - starts[i - 1]));
  const middle = [...ratios].sort((a, b) => a - b)[ratios.length >> 1];
  // En dehors de ces bornes, un repère ne vaut pas une mesure (il en vaudrait deux, ou une demie).
  if (!(middle > 0.7 && middle < 1.4)) return false;
  return ratios.filter((r) => Math.abs(r / middle - 1) < 0.12).length >= ratios.length * 0.85;
}

export function parseSongsterrHar(rawInput: string, fallbackFileName = 'capture.har'): ParsedHarSongCandidate[] {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Le fichier importé est vide.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error('Impossible de lire le fichier : JSON/HAR invalide.');
  }

  // Case A: Already a Bass_Cours / local-music-player Songsterr export JSON
  const direct = parsed as Partial<SongsterrExportFile>;
  if (direct?.format === 'local-music-player.songsterr-import' && Array.isArray(direct.tracks) && direct.tracks.length > 0) {
    const songJson = direct as SongsterrExportFile;
    const musicXml = songsterrJsonToMusicXml(songJson);
    const bassInfo = detectBassInfoFromTracks(songJson.tracks);
    const measureCount = Math.max(...songJson.tracks.map((t) => t.measures?.length ?? 0));
    const tags = normalizeSongsterrTags(songJson.song?.tags);
    const youtubeVideos = Array.isArray(songJson.song?.videos) ? songJson.song.videos : [];
    const hasLyrics = detectLyricsInTracks(songJson.tracks);
    return [
      {
        id: `direct-${Date.now()}`,
        songId: songJson.song?.songId,
        revisionId: songJson.song?.revisionId,
        title: songJson.song?.title || fallbackFileName.replace(/\.(json|har|txt)$/i, ''),
        artist: songJson.song?.artist || 'Artiste inconnu',
        tempoBpm: songJson.song?.tempoBpm || 120,
        trackCount: songJson.tracks.length,
        measureCount,
        hasBassTrack: bassInfo.hasBassTrack,
        hasLyrics,
        tags,
        youtubeVideos,
        videoSyncPoints: songJson.song?.videoSyncPoints,
        suggestedStyle: inferStyleFromTags(tags),
        bassTrackName: bassInfo.bassTrackName,
        bassTuning: bassInfo.bassTuning,
        sourceUrl: songJson.sourceUrl,
        songJson,
        musicXml,
      },
    ];
  }

  // Case B: Raw Songsterr score JSON ({ tracks: [...] }) or single track JSON ({ measures: [...] })
  // from legacy capture scripts (e.g. songsterr-tab.json)
  const rawObj = parsed as {
    tracks?: SongsterrTrack[];
    measures?: SongsterrTrack['measures'];
    songId?: number;
    revisionId?: number;
    title?: string;
    artist?: string;
    name?: string;
    instrument?: string;
    instrumentId?: number;
    tuning?: number[];
    capo?: number;
    volume?: number;
    balance?: number;
    isVocalTrack?: boolean;
    newLyrics?: SongsterrTrack['newLyrics'];
    automations?: SongsterrTrack['automations'];
  };
  if (
    !Array.isArray((parsed as HarLog)?.log?.entries) &&
    ((Array.isArray(rawObj?.tracks) && rawObj.tracks.some((t) => Array.isArray(t?.measures))) ||
      Array.isArray(rawObj?.measures))
  ) {
    const tracks: SongsterrTrack[] = Array.isArray(rawObj.tracks)
      ? rawObj.tracks.filter((t) => Array.isArray(t?.measures))
      : [rawObj as SongsterrTrack];
    if (tracks.length === 0) {
      throw new Error('Aucune piste exploitable trouvée dans ce fichier JSON.');
    }
    const tempoFromAuto = tracks
      .flatMap((t) => t.automations?.tempo ?? [])
      .find((item) => typeof item.bpm === 'number' && item.bpm > 10)?.bpm;
    const tempoBpm = Math.round(tempoFromAuto || 120);
    const firstSig =
      tracks.flatMap((t) => t.measures ?? []).find((m) => Array.isArray(m.signature))?.signature ?? [4, 4];
    const songJson: SongsterrExportFile = {
      format: 'local-music-player.songsterr-import',
      version: 1,
      capturedAt: new Date().toISOString(),
      song: {
        songId: typeof rawObj.songId === 'number' ? rawObj.songId : undefined,
        revisionId: typeof rawObj.revisionId === 'number' ? rawObj.revisionId : undefined,
        title: rawObj.title?.trim() || fallbackFileName.replace(/\.(json|har|txt)$/i, ''),
        artist: rawObj.artist?.trim() || 'Artiste Songsterr',
        tempoBpm,
        timeSignature: firstSig,
      },
      tracks,
    };
    const musicXml = songsterrJsonToMusicXml(songJson);
    const bassInfo = detectBassInfoFromTracks(songJson.tracks);
    const measureCount = Math.max(...songJson.tracks.map((t) => t.measures?.length ?? 0));
    const hasLyrics = detectLyricsInTracks(songJson.tracks);
    return [
      {
        id: `raw-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        songId: songJson.song.songId,
        revisionId: songJson.song.revisionId,
        title: songJson.song.title,
        artist: songJson.song.artist,
        tempoBpm,
        trackCount: songJson.tracks.length,
        measureCount,
        hasBassTrack: bassInfo.hasBassTrack,
        hasLyrics,
        tags: [],
        youtubeVideos: [],
        suggestedStyle: 'Rock Alternatif',
        bassTrackName: bassInfo.bassTrackName,
        bassTuning: bassInfo.bassTuning,
        songJson,
        musicXml,
      },
    ];
  }

  // Case C: HAR 1.2 traffic capture
  const har = parsed as HarLog;
  const entries = har?.log?.entries;
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error('Ce fichier ne contient aucune requête réseau HAR ni piste JSON Songsterr exploitable.');
  }

  const metaBySongId = new Map<number, SongsterrMetaResponse>();
  // Les repères comptent les mesures d'une révision précise : on ne les prête pas à une autre.
  const videoPointsByRevision = new Map<string, VideoPoints[]>();
  const chordsByRevision = new Map<number, HarChords>();
  const tracksByRevisionKey = new Map<
    string,
    {
      songId?: number;
      revisionId?: number;
      tracksByIndex: Map<number, SongsterrTrack>;
    }
  >();

  for (const entry of entries) {
    const url = entry.request?.url ?? '';
    const status = entry.response?.status ?? 0;
    if (status < 200 || status >= 400) continue;

    // 1. Songsterr Meta API: https://www.songsterr.com/api/meta/{songId} (with optional /{revisionId})
    const metaMatch = url.match(/songsterr\.com\/api\/meta\/(\d+)(?:\/\d+)?(?:\?|$)/i);
    if (metaMatch) {
      const text = decodeHarText(entry.response?.content);
      const meta = tryParseJson<SongsterrMetaResponse>(text);
      if (meta && (meta.title || meta.tracks)) {
        const sid = Number(meta.songId ?? metaMatch[1]);
        metaBySongId.set(sid, meta);
      }
      continue;
    }

    // 1a. Embedded SSR state inside Songsterr HTML document (used when /api/meta was not re-fetched)
    if (/songsterr\.com\/a\/wsa\//i.test(url) && /html/i.test(entry.response?.content?.mimeType ?? '')) {
      const html = decodeHarText(entry.response?.content);
      const meta = extractSongsterrStateMetaFromHtml(html);
      if (meta) {
        const urlIdMatch = url.match(/-s(\d+)(?:r\d+)?(?:t\d+)?(?:[/?#]|$)/i);
        const sid = Number(meta.songId ?? (urlIdMatch ? urlIdMatch[1] : NaN));
        if (Number.isFinite(sid) && !metaBySongId.has(sid)) {
          metaBySongId.set(sid, meta);
        }
      }
      continue;
    }

    // 1b. Repères vidéo, seuls ou dans { points: [...] }
    const vpMatch = url.match(/songsterr\.com\/api\/video-points\/(\d+)\/(\d+)(?:\/list)?(?:\?|$)/i);
    if (vpMatch) {
      const body = tryParseJson<VideoPoints[] | { points?: VideoPoints[] }>(decodeHarText(entry.response?.content));
      const list = Array.isArray(body) ? body : body?.points;
      if (Array.isArray(list)) videoPointsByRevision.set(`${vpMatch[1]}:${vpMatch[2]}`, list);
      continue;
    }

    // 1c. Accords estimés par Songsterr : l'adresse ne porte que la révision
    const chordMatch = url.match(/songsterr\.com\/api\/chords\/(\d+)/i);
    if (chordMatch) {
      const body = tryParseJson<HarChords>(decodeHarText(entry.response?.content));
      if (Array.isArray(body?.segments)) chordsByRevision.set(Number(chordMatch[1]), body);
      continue;
    }

    // 2. Songsterr Track JSONs on CloudFront / CDN (supports numeric or hash-suffixed revision paths)
    const trackUrlMatch = url.match(/\/(\d+)\/(\d+)\/[^?#]+\/(\d+)\.json(?:\?|$)/i);
    const isCdnTrackJson =
      (url.includes('cloudfront.net') || url.includes('songsterr.com')) &&
      /\/\d+\.json(?:\?|$)/i.test(url);
    if (trackUrlMatch || isCdnTrackJson) {
      const text = decodeHarText(entry.response?.content);
      const trackData = tryParseJson<SongsterrTrack & { songId?: number; revisionId?: number; partId?: number }>(text);
      if (!trackData || !Array.isArray(trackData.measures)) continue;

      const songId = trackData.songId ?? (trackUrlMatch ? Number(trackUrlMatch[1]) : undefined);
      const revisionId = trackData.revisionId ?? (trackUrlMatch ? Number(trackUrlMatch[2]) : undefined);
      const idxMatch = url.match(/\/(\d+)\.json(?:\?|$)/i);
      const trackIdx = idxMatch ? Number(idxMatch[1]) : trackData.partId ?? 0;
      const groupKey = `${songId ?? 'unknown'}:${revisionId ?? 'latest'}`;

      let bucket = tracksByRevisionKey.get(groupKey);
      if (!bucket) {
        bucket = {
          songId,
          revisionId,
          tracksByIndex: new Map<number, SongsterrTrack>(),
        };
        tracksByRevisionKey.set(groupKey, bucket);
      }
      bucket.tracksByIndex.set(trackIdx, trackData);
    }
  }

  if (tracksByRevisionKey.size === 0) {
    throw new Error(
      "Aucune piste Songsterr (*.json avec mesures) trouvée dans ce HAR. Vérifie que tu as ouvert un morceau sur Songsterr pendant l'enregistrement avec « Enregistrer le contenu »."
    );
  }

  const knownUrls = [
    ...(har.log?.pages ?? []).map((p) => p.title ?? ''),
    ...entries.map((e) => e.request?.url ?? ''),
  ].filter((u) => /songsterr\.com\/a\/wsa\//i.test(u));

  // Keep one revision per song: the most complete one, then the one described by the metadata
  const bestKeyBySong = new Map<number, string>();
  for (const [key, bucket] of tracksByRevisionKey.entries()) {
    if (bucket.songId === undefined) continue;
    const currentKey = bestKeyBySong.get(bucket.songId);
    const current = currentKey ? tracksByRevisionKey.get(currentKey) : undefined;
    const isMetaRevision = metaBySongId.get(bucket.songId)?.revisionId === bucket.revisionId;
    if (
      !current ||
      bucket.tracksByIndex.size > current.tracksByIndex.size ||
      (bucket.tracksByIndex.size === current.tracksByIndex.size && isMetaRevision)
    ) {
      bestKeyBySong.set(bucket.songId, key);
    }
  }

  const candidates: ParsedHarSongCandidate[] = [];
  const failures: string[] = [];

  for (const [key, bucket] of tracksByRevisionKey.entries()) {
    if (bucket.songId !== undefined && bestKeyBySong.get(bucket.songId) !== key) continue;
    try {
    // Only trust a page URL that belongs to THIS song
    const pageUrl =
      bucket.songId !== undefined
        ? knownUrls.find((u) => new RegExp(`-s${bucket.songId}(?:r\\d+)?(?:t\\d+)?(?:[/?#]|$)`, 'i').test(u))
        : tracksByRevisionKey.size === 1
        ? knownUrls[0]
        : undefined;
    const fallbackFromUrl = titleFromSongsterrUrl(pageUrl);
    const sortedTrackEntries = [...bucket.tracksByIndex.entries()].sort((a, b) => a[0] - b[0]);
    const sortedTracks = sortedTrackEntries.map(([, tr]) => tr);

    if (sortedTracks.length === 0) continue;

    // Never borrow another song's title, artist or videos: a capture may span several songs
    const isOnlyUnidentifiedSong = bucket.songId === undefined && tracksByRevisionKey.size === 1;
    const meta =
      bucket.songId !== undefined
        ? metaBySongId.get(bucket.songId)
        : isOnlyUnidentifiedSong && metaBySongId.size === 1
        ? [...metaBySongId.values()][0]
        : undefined;
    const tempoBpm = Math.round(readTempos(sortedTracks)[0]?.bpm || 120);
    const firstSig =
      sortedTracks.flatMap((t) => t.measures ?? []).find((m) => Array.isArray(m.signature))?.signature ?? [4, 4];

    const title = meta?.title?.trim() || fallbackFromUrl.title ||
      (bucket.songId !== undefined
        ? `Morceau Songsterr n°${bucket.songId}`
        : fallbackFileName.replace(/\.(har|txt|json)$/i, ''));
    const artist = meta?.artist?.trim() || fallbackFromUrl.artist || 'Artiste Songsterr';
    const tags = normalizeSongsterrTags(meta?.tags);
    const rawVpList =
      bucket.songId !== undefined
        ? videoPointsByRevision.get(key)
        : isOnlyUnidentifiedSong && videoPointsByRevision.size === 1
        ? [...videoPointsByRevision.values()][0]
        : undefined;
    const chords = bucket.revisionId !== undefined ? chordsByRevision.get(bucket.revisionId)?.segments ?? [] : [];
    const youtubeVideosRaw = extractYoutubeVideosFromMeta(
      meta?.videos?.length ? meta.videos : rawVpList
    );
    const hasLyrics = detectLyricsInTracks(sortedTracks);

    const measureCount = Math.max(...sortedTracks.map((t) => t.measures?.length ?? 0));
    const played = computePlayedBarStartSeconds(sortedTracks, measureCount, firstSig, tempoBpm);
    const { syncPoints: videoSyncPoints, coveredBars } = alignVideoPoints(rawVpList ?? [], played);

    const youtubeVideos = youtubeVideosRaw.map((v) =>
      videoSyncPoints[v.videoId]
        ? { ...v, syncPoints: videoSyncPoints[v.videoId], points: videoSyncPoints[v.videoId].length }
        : v
    );

    const songJson: SongsterrExportFile = {
      format: 'local-music-player.songsterr-import',
      version: 1,
      capturedAt: new Date().toISOString(),
      sourceUrl: pageUrl,
      song: {
        songId: bucket.songId,
        revisionId: bucket.revisionId,
        title,
        artist,
        tempoBpm,
        timeSignature: firstSig,
        tags,
        videos: youtubeVideos,
        ...(Object.keys(videoSyncPoints).length > 0 ? { videoSyncPoints } : {}),
        ...(chords.length > 0
          ? { autoChords: chords.flatMap((c) => (c.chord && typeof c.start_tick === 'number' && typeof c.end_tick === 'number' ? [{ chord: c.chord, startTick: c.start_tick, endTick: c.end_tick, confidence: c.confidence }] : [])) }
          : {}),
        ...(meta?.audioV4 && meta.revisionId === bucket.revisionId ? { audio: { hash: meta.audioV4 } } : {}),
      },
      tracks: sortedTrackEntries.map(([origIdx, t], i) => ({
        // D'abord tout ce que Songsterr a envoyé, pour ne perdre aucun champ ; puis nos valeurs par défaut.
        ...t,
        name: t.name ?? meta?.tracks?.[origIdx]?.name ?? `Piste ${i + 1}`,
        instrument: t.instrument ?? meta?.tracks?.[origIdx]?.instrument,
        instrumentId: t.instrumentId ?? meta?.tracks?.[origIdx]?.instrumentId,
        volume: t.volume ?? meta?.tracks?.[origIdx]?.volume ?? 1,
        balance: t.balance ?? meta?.tracks?.[origIdx]?.balance ?? 0,
        capo: t.capo ?? meta?.tracks?.[origIdx]?.capo,
        twelveStringSound:
          t.twelveStringSound ?? meta?.tracks?.[origIdx]?.twelveStringSound,
        tuning: t.tuning ?? meta?.tracks?.[origIdx]?.tuning,
        frets: t.frets,
        strings: t.strings,
        isVocalTrack:
          t.isVocalTrack === true || meta?.tracks?.[origIdx]?.isVocalTrack === true
            ? true
            : t.isVocalTrack ?? meta?.tracks?.[origIdx]?.isVocalTrack,
        newLyrics:
          typeof t.newLyrics === 'string' && t.newLyrics.trim().length > 0
            ? t.newLyrics
            : Array.isArray(t.newLyrics) && t.newLyrics.length > 0
            ? t.newLyrics
            : undefined,
        automations: t.automations,
        measures: t.measures,
      })),
    };

    const musicXml = songsterrJsonToMusicXml(songJson);
    const bassInfo = detectBassInfoFromTracks(songJson.tracks);

    const warnings: string[] = [];
    if (!meta) warnings.push('le fichier ne donne pas son vrai titre ni son artiste.');
    const expectedTracks = meta?.tracks?.length ?? 0;
    if (expectedTracks > sortedTracks.length) {
      warnings.push(`${sortedTracks.length} piste(s) capturée(s) sur ${expectedTracks}.`);
    }
    if (!bassInfo.hasBassTrack) warnings.push('aucune piste de basse trouvée.');
    else if (!bassInfo.bassTuning) {
      warnings.push('la basse est jouée à la guitare : tablature réadaptée sur une basse 4 cordes.');
    }
    if (!hasLyrics) warnings.push('pas de paroles dans cette tablature.');
    const mainVideo = youtubeVideos[0]?.videoId;
    if (youtubeVideos.length > 0 && Object.keys(videoSyncPoints).length === 0) {
      warnings.push('la vidéo ne suivra pas la tablature toute seule. Dans le lecteur, « Décalage » permet de la caler.');
    } else if (mainVideo && played.unrolledBarStartSec.length - (coveredBars[mainVideo] ?? Infinity) > 4) {
      warnings.push(`la vidéo suit les mesures 1 à ${coveredBars[mainVideo]}. La tablature en compte ${played.unrolledBarStartSec.length} : la suite se joue sans la vidéo.`);
    }

    candidates.push({
      id: `har-${key}-${candidates.length}`,
      songId: bucket.songId,
      revisionId: bucket.revisionId,
      title,
      artist,
      tempoBpm,
      trackCount: songJson.tracks.length,
      measureCount,
      hasBassTrack: bassInfo.hasBassTrack,
      hasLyrics,
      tags,
      youtubeVideos,
      videoSyncPoints: Object.keys(videoSyncPoints).length > 0 ? videoSyncPoints : undefined,
      suggestedStyle: inferStyleFromTags(tags),
      bassTrackName: bassInfo.bassTrackName,
      bassTuning: bassInfo.bassTuning,
      sourceUrl: pageUrl,
      songJson,
      musicXml,
      warnings,
    });
    } catch (err) {
      failures.push(
        `Morceau n°${bucket.songId ?? '?'} illisible (${err instanceof Error ? err.message : String(err)})`
      );
    }
  }

  if (candidates.length === 0) {
    throw new Error(failures.join(' · ') || 'Aucun morceau exploitable dans ce fichier.');
  }
  if (failures.length > 0) candidates[0].warnings?.push(...failures);
  return candidates;
}

/**
 * La chanson déjà rangée, complétée par une nouvelle capture. Rend `null` si le fichier n'apporte rien.
 * Les repères vidéo que l'élève a déplacés à la main restent les siens.
 */
export function refreshedSong(song: LibrarySong, cand: ParsedHarSongCandidate): LibrarySong | null {
  const old = tryParseJson<SongsterrExportFile>(song.songsterrJsonPayload ?? null);
  if (!old || !cand.songId || song.songsterrSongId !== cand.songId || cand.trackCount < song.trackCount) return null;
  if ((cand.revisionId ?? 0) < (old.song?.revisionId ?? 0)) return null;
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const sync = { ...(cand.videoSyncPoints ?? {}) };
  for (const [id, points] of Object.entries(song.youtubeSyncPoints ?? {})) {
    if (points.length > 0 && (!sync[id] || !same(points, old.song.videoSyncPoints?.[id]))) sync[id] = points;
  }
  const { capturedAt: _a, sourceUrl: _b, ...before } = old;
  const { capturedAt: _c, sourceUrl: _d, ...after } = cand.songJson;
  if (same(before, JSON.parse(JSON.stringify(after))) && same(sync, song.youtubeSyncPoints ?? {})) return null;
  return {
    ...song,
    measureCount: cand.measureCount,
    trackCount: cand.trackCount,
    hasBassTrack: cand.hasBassTrack,
    hasLyrics: cand.hasLyrics,
    youtubeVideos: cand.youtubeVideos.length > 0 ? cand.youtubeVideos : song.youtubeVideos,
    selectedYoutubeVideoId: song.selectedYoutubeVideoId || cand.youtubeVideos[0]?.videoId,
    youtubeSyncPoints: sync,
    contentHash: undefined,
    payload: cand.musicXml,
    songsterrJsonPayload: JSON.stringify(cand.songJson, null, 2),
  };
}
