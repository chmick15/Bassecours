import {
  computePlayedBarStartSeconds,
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

export interface ParsedHarSongCandidate {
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

export function detectBassInfoFromTracks(tracks: SongsterrTrack[]): {
  hasBassTrack: boolean;
  bassTrackName?: string;
  bassTuning?: number[];
} {
  const candidates = tracks.filter(
    (t) =>
      (t.instrumentId !== undefined && t.instrumentId >= 32 && t.instrumentId <= 39) ||
      /bass|basse|stingray|contrabass/i.test(`${t.instrument ?? ''} ${t.name ?? ''}`)
  );
  if (candidates.length === 0) return { hasBassTrack: false };
  const noteCountOf = (t: SongsterrTrack) =>
    (t.measures ?? []).reduce(
      (acc, m) =>
        acc +
        (m.voices?.[0]?.beats ?? []).reduce(
          (bAcc, b) =>
            bAcc +
            (b.notes ?? []).filter(
              (n) => n && !n.rest && typeof n.fret === 'number'
            ).length,
          0
        ),
      0
    );
  const rank = (t: SongsterrTrack) => {
    const isElectricBass =
      t.instrumentId !== undefined && t.instrumentId >= 33 && t.instrumentId <= 37;
    const is4Str = t.tuning?.length === 4;
    return (isElectricBass ? 100000 : 0) + (is4Str ? 10000 : 0) + noteCountOf(t);
  };
  const bassTrack = [...candidates].sort((a, b) => rank(b) - rank(a))[0];
  return {
    hasBassTrack: true,
    bassTrackName: bassTrack.name || bassTrack.instrument,
    bassTuning: bassTrack.tuning,
  };
}

export function formatTuningLabel(tuning?: number[]): string {
  if (!tuning || tuning.length === 0) return 'Standard 4 cordes (E A D G)';
  const names = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const notes = [...tuning].reverse().map((m) => names[((m % 12) + 12) % 12]);
  return `${tuning.length} cordes (${notes.join(' ')})`;
}

export function extractYoutubeVideosFromMeta(videos?: SongsterrMetaVideo[]): SongYoutubeVideo[] {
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

export function normalizeSongsterrTags(tags?: string[]): string[] {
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

export function inferStyleFromTags(tags?: string[]): string {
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

export function detectLyricsInTracks(tracks: SongsterrTrack[]): boolean {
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
  const videoPointsBySongId = new Map<
    number,
    Array<{ videoId?: string; points?: number[]; status?: string; feature?: string | null; id?: number }>
  >();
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
        const urlIdMatch = url.match(/-s(\d+)(?:[/?#]|$)/i);
        const sid = Number(meta.songId ?? (urlIdMatch ? urlIdMatch[1] : NaN));
        if (Number.isFinite(sid) && !metaBySongId.has(sid)) {
          metaBySongId.set(sid, meta);
        }
      }
      continue;
    }

    // 1b. Songsterr video-points API (supports both /list and direct array/object responses)
    const vpMatch = url.match(/songsterr\.com\/api\/video-points\/(\d+)\/\d+(?:\/list)?(?:\?|$)/i);
    if (vpMatch) {
      const text = decodeHarText(entry.response?.content);
      const vpList = tryParseJson<
        | Array<{ videoId?: string; points?: number[]; status?: string; feature?: string | null; id?: number }>
        | { points?: Array<{ videoId?: string; points?: number[]; status?: string; feature?: string | null; id?: number }> }
      >(text);
      const sid = Number(vpMatch[1]);
      if (Array.isArray(vpList)) {
        videoPointsBySongId.set(sid, vpList);
      } else if (vpList && Array.isArray(vpList.points)) {
        videoPointsBySongId.set(sid, vpList.points);
      }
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
      "Aucune piste Songsterr (*.json avec mesures) trouvée dans ce HAR. Assurez-vous d'avoir ouvert un morceau sur Songsterr pendant l'enregistrement avec « Enregistrer le contenu »."
    );
  }

  const pageUrl = har.log?.pages?.[0]?.title;
  const fallbackFromUrl = titleFromSongsterrUrl(pageUrl);
  const candidates: ParsedHarSongCandidate[] = [];

  for (const [key, bucket] of tracksByRevisionKey.entries()) {
    const sortedTrackEntries = [...bucket.tracksByIndex.entries()].sort((a, b) => a[0] - b[0]);
    const sortedTracks = sortedTrackEntries.map(([, tr]) => tr);

    if (sortedTracks.length === 0) continue;

    const meta =
      (bucket.songId !== undefined ? metaBySongId.get(bucket.songId) : undefined) ??
      (metaBySongId.size === 1 ? [...metaBySongId.values()][0] : undefined);
    const tempoFromAutomation = sortedTracks
      .flatMap((t) => t.automations?.tempo ?? [])
      .find((item) => typeof item.bpm === 'number' && item.bpm > 10)?.bpm;
    const tempoBpm = Math.round(tempoFromAutomation || 120);
    const firstSig =
      sortedTracks.flatMap((t) => t.measures ?? []).find((m) => Array.isArray(m.signature))?.signature ?? [4, 4];

    const title = meta?.title?.trim() || fallbackFromUrl.title || fallbackFileName.replace(/\.(har|txt|json)$/i, '');
    const artist = meta?.artist?.trim() || fallbackFromUrl.artist || 'Artiste Songsterr';
    const tags = normalizeSongsterrTags(meta?.tags);
    const rawVpList =
      (bucket.songId !== undefined ? videoPointsBySongId.get(bucket.songId) : undefined) ??
      (videoPointsBySongId.size === 1 ? [...videoPointsBySongId.values()][0] : undefined);
    const youtubeVideosRaw = extractYoutubeVideosFromMeta(
      meta?.videos?.length ? meta.videos : rawVpList
    );
    const hasLyrics = detectLyricsInTracks(sortedTracks);

    // Compute cumulative bar start seconds for both written and repeat-unrolled timelines
    // so captured Songsterr video-points align with alphaTab's actual playback clock.
    const videoSyncPoints: Record<string, SongVideoSyncPoint[]> = {};
    if (rawVpList && rawVpList.length > 0) {
      const measureCount = Math.max(...sortedTracks.map((t) => t.measures?.length ?? 0));
      const { writtenBarStartSec, unrolledBarStartSec, hasRepeats } =
        computePlayedBarStartSeconds(sortedTracks, measureCount, firstSig, tempoBpm);

      const bestByVideoId = new Map<
        string,
        { points: number[]; barStartSec: number[]; score: number; usedUnrolled: boolean }
      >();

      for (const item of rawVpList) {
        const vid = item?.videoId?.trim();
        if (!vid || !Array.isArray(item.points) || item.points.length === 0) continue;
        const len = item.points.length;
        const diffUnrolled = Math.abs(len - unrolledBarStartSec.length);
        const diffWritten = Math.abs(len - writtenBarStartSec.length);
        const useUnrolled =
          hasRepeats && (len > writtenBarStartSec.length || diffUnrolled <= diffWritten);
        const targetTimeline = useUnrolled ? unrolledBarStartSec : writtenBarStartSec;
        const bestDiff = useUnrolled ? diffUnrolled : diffWritten;

        // Ignore wildly mismatched sync tracks from unrelated arrangements (e.g. 229 pts on a 91-bar song)
        const maxAllowedDiff = Math.max(12, Math.round(targetTimeline.length * 0.25));
        if (bestDiff > maxAllowedDiff) continue;

        const existing = bestByVideoId.get(vid);
        if (!existing || bestDiff < existing.score) {
          bestByVideoId.set(vid, {
            points: item.points,
            barStartSec: targetTimeline,
            score: bestDiff,
            usedUnrolled: useUnrolled,
          });
        }
      }

      for (const [vid, chosen] of bestByVideoId.entries()) {
        const { points, barStartSec, usedUnrolled } = chosen;
        const anchors: SongVideoSyncPoint[] = [];
        let lastValidYtSec = -Infinity;
        const count = Math.min(points.length, barStartSec.length);
        for (let mi = 0; mi < count; mi++) {
          const ytSec = Number(points[mi]);
          // Allow negative ytSec values (videos that start after bar 0) so intro interpolation stays exact
          if (!Number.isFinite(ytSec)) continue;
          // Ignore placeholder 0s points after bar 0 and backward jumps that would corrupt interpolation
          if (mi > 0 && ytSec === 0) continue;
          if (ytSec < lastValidYtSec - 0.05) continue;
          lastValidYtSec = Math.max(lastValidYtSec, ytSec);
          // Keep every measure when short or stride lightly for huge arrays while always keeping first & last
          if (count <= 240 || mi === 0 || mi === count - 1 || mi % 2 === 0) {
            anchors.push({
              tabSec: Math.round(barStartSec[mi] * 1000) / 1000,
              ytSec: Math.round(ytSec * 1000) / 1000,
              label: usedUnrolled ? `p.${mi + 1}` : `m.${mi + 1}`,
            });
          }
        }
        if (anchors.length > 0) {
          videoSyncPoints[vid] = anchors;
        }
      }
    }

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
      },
      tracks: sortedTrackEntries.map(([origIdx, t], i) => ({
        name: t.name ?? meta?.tracks?.[origIdx]?.name ?? meta?.tracks?.[i]?.name ?? `Piste ${i + 1}`,
        instrument: t.instrument ?? meta?.tracks?.[origIdx]?.instrument ?? meta?.tracks?.[i]?.instrument,
        instrumentId: t.instrumentId ?? meta?.tracks?.[origIdx]?.instrumentId ?? meta?.tracks?.[i]?.instrumentId,
        volume: t.volume ?? meta?.tracks?.[origIdx]?.volume ?? meta?.tracks?.[i]?.volume ?? 1,
        balance: t.balance ?? meta?.tracks?.[origIdx]?.balance ?? meta?.tracks?.[i]?.balance ?? 0,
        capo: t.capo ?? meta?.tracks?.[origIdx]?.capo ?? meta?.tracks?.[i]?.capo,
        twelveStringSound:
          t.twelveStringSound ?? meta?.tracks?.[origIdx]?.twelveStringSound ?? meta?.tracks?.[i]?.twelveStringSound,
        tuning: t.tuning ?? meta?.tracks?.[origIdx]?.tuning ?? meta?.tracks?.[i]?.tuning,
        frets: t.frets,
        strings: t.strings,
        isVocalTrack:
          t.isVocalTrack === true || meta?.tracks?.[origIdx]?.isVocalTrack === true
            ? true
            : t.isVocalTrack ?? meta?.tracks?.[origIdx]?.isVocalTrack ?? meta?.tracks?.[i]?.isVocalTrack,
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
    const measureCount = Math.max(...songJson.tracks.map((t) => t.measures?.length ?? 0));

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
    });
  }

  return candidates;
}

/**
 * Parses one or more uploaded Songsterr files (.har, .txt, unified .json, or legacy raw
 * per-track JSON files like songsterr-tab.json + songsterr-tab-2.json).
 * When multiple raw Songsterr JSON fragments (tracks, /api/meta, /api/video-points) are
 * selected together, merges them into a single HAR envelope before conversion so nothing is lost.
 */
export function parseMultipleSongsterrFiles(
  files: Array<{ name: string; text: string }>
): { candidates: ParsedHarSongCandidate[]; errors: string[] } {
  const candidates: ParsedHarSongCandidate[] = [];
  const errors: string[] = [];
  const rawTrackEntries: HarEntry[] = [];
  const rawNames: string[] = [];

  // Pre-scan shared songId/revisionId across raw fragments so tracks, meta and video-points align
  let sharedSongId = 0;
  let sharedRevisionId = 0;
  if (files.length > 1) {
    for (const file of files) {
      try {
        const obj = JSON.parse(file.text.trim()) as Record<string, unknown>;
        if (!sharedSongId && typeof obj?.songId === 'number' && obj.songId > 0) {
          sharedSongId = obj.songId;
        }
        if (!sharedRevisionId && typeof obj?.revisionId === 'number' && obj.revisionId > 0) {
          sharedRevisionId = obj.revisionId;
        }
      } catch {
        // Ignore non-JSON or malformed fragments during pre-scan
      }
    }
  }

  for (const file of files) {
    const trimmed = file.text.trim();
    if (!trimmed) {
      errors.push(`${file.name} : fichier vide.`);
      continue;
    }

    // Detect legacy raw JSON fragments when multiple files are dropped together
    if (files.length > 1) {
      try {
        const obj = JSON.parse(trimmed) as Record<string, unknown>;
        const isHar = Boolean((obj as HarLog)?.log?.entries);
        const isUnified = obj?.format === 'local-music-player.songsterr-import';
        const isRawTrack = Array.isArray(obj?.measures);
        const isRawMeta =
          !isHar && !isUnified && !isRawTrack && Array.isArray(obj?.tracks) && Boolean(obj?.title || obj?.songId);
        const isRawVp =
          !isHar && !isUnified && Array.isArray(obj) && obj.some((x) => x && typeof x === 'object' && 'videoId' in x);

        if (isRawTrack) {
          const sid = typeof obj.songId === 'number' && obj.songId > 0 ? obj.songId : sharedSongId;
          const rev = typeof obj.revisionId === 'number' && obj.revisionId > 0 ? obj.revisionId : sharedRevisionId;
          const idx = typeof obj.partId === 'number' ? obj.partId : rawTrackEntries.length;
          rawTrackEntries.push({
            request: {
              method: 'GET',
              url: `https://dqsljvtekg760.cloudfront.net/${sid}/${rev}/legacy/${idx}.json`,
            },
            response: {
              status: 200,
              content: { mimeType: 'application/json', text: trimmed },
            },
          });
          rawNames.push(file.name);
          continue;
        }
        if (isRawMeta) {
          const sid = typeof obj.songId === 'number' && obj.songId > 0 ? obj.songId : sharedSongId;
          rawTrackEntries.push({
            request: { method: 'GET', url: `https://www.songsterr.com/api/meta/${sid}` },
            response: {
              status: 200,
              content: { mimeType: 'application/json', text: trimmed },
            },
          });
          rawNames.push(file.name);
          continue;
        }
        if (isRawVp) {
          rawTrackEntries.push({
            request: {
              method: 'GET',
              url: `https://www.songsterr.com/api/video-points/${sharedSongId}/${sharedRevisionId}/list`,
            },
            response: {
              status: 200,
              content: { mimeType: 'application/json', text: trimmed },
            },
          });
          rawNames.push(file.name);
          continue;
        }
      } catch {
        // Fall through to normal parse error reporting
      }
    }

    try {
      candidates.push(...parseSongsterrHar(trimmed, file.name));
    } catch (err) {
      errors.push(`${file.name} : ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (rawTrackEntries.length > 0) {
    try {
      const mergedHar: HarLog = {
        log: {
          pages: [{ title: rawNames[0] || 'legacy-songsterr-merge' }],
          entries: rawTrackEntries,
        },
      };
      candidates.push(
        ...parseSongsterrHar(JSON.stringify(mergedHar), rawNames[0] || 'songsterr-merge.json')
      );
    } catch (err) {
      errors.push(
        `Fusion JSON bruts : ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  return { candidates, errors };
}

/**
 * Generates the unified Songsterr capture script (v3.3) usable both in browser DevTools
 * console and as a Tampermonkey userscript (@run-at document-start).
 * Starts EMPTY/ARMED so an already-open song is NEVER grabbed prematurely when pasting
 * in Console: captures ONLY the new song opened/searched after launch (or loaded fresh
 * on F5 with Tampermonkey), fetches missing tracks & /api/video-points strictly for that
 * new song, renders a DRAGGABLE HUD (mouse + touch, clamped, position persisted), and
 * downloads ONE single HAR 1.2 file only on manual click / bassCoursExport().
 */
export function generateSongsterrHarRecorderScript(): string {
  return `// ==UserScript==
// @name         Bass_Cours — Capture Songsterr v3.3 (déplaçable, nouvelle recherche)
// @namespace    https://basscours.studio/
// @version      3.3
// @description  Widget déplaçable (souris + tactile). Démarre vide (ignore la chanson déjà ouverte en Console). Capture uniquement la nouvelle recherche / navigation + vérifie paroles & synchro YT. Téléchargement manuel uniquement.
// @match        https://www.songsterr.com/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
  if (window.__bassCoursRecorderCleanup) {
    try { window.__bassCoursRecorderCleanup(); } catch {}
  }
  window.__bassCoursRecorder = '3.3';
  const HUD_POS_KEY = 'basscours_har_hud_pos_v1';

  const origFetch = window.fetch.bind(window);
  const origXhrOpen = XMLHttpRequest.prototype.open;
  const origXhrSend = XMLHttpRequest.prototype.send;
  const origPushState = history.pushState;
  const origReplaceState = history.replaceState;

  // In Console on an already-loaded song page, ignore that already-open song until the user
  // navigates to a new song (or presses "Vider"). In Tampermonkey (@run-at document-start),
  // readyState === 'loading' so we capture the current page load from byte 0.
  const isFreshPageLoad = document.readyState === 'loading';
  let ignoredSongId = isFreshPageLoad ? null : parseSongIdFromLocation();
  let ignoredPath = isFreshPageLoad ? null : location.pathname;
  let capturedSongId = null;
  let capturedRevisionId = null;
  let metaObj = null;
  let hasVideoPoints = false;
  let videoPointsCount = 0;
  let cdnBasePrefix = null;
  let entriesByUrl = new Map();
  let trackUrlsByIndex = new Map();
  let lyricsTrackCount = 0;
  let lyricsOnVocalCount = 0;
  let activeScopePath = location.pathname;
  let autoSyncTimer = null;

  function absUrl(raw) {
    try {
      return new URL(String(raw), location.href).href;
    } catch {
      return String(raw || '');
    }
  }

  function parseSongIdFromLocation() {
    const m = location.href.match(/-s(\\d+)(?:[/?#]|$)/i);
    return m ? Number(m[1]) : null;
  }

  function isTrackJsonUrl(url) {
    return (
      /\\/\\d+\\/\\d+\\/[^?#]+\\/\\d+\\.json(\\?|$)/i.test(url) ||
      ((url.includes('cloudfront.net') || url.includes('songsterr.com')) && /\\/\\d+\\.json(\\?|$)/i.test(url))
    );
  }

  function isRelevantUrl(url) {
    return (
      url.includes('/api/meta/') ||
      url.includes('/api/video-points/') ||
      isTrackJsonUrl(url)
    );
  }

  function hasNonEmptyLyrics(trackObj) {
    const raw = trackObj && trackObj.newLyrics;
    if (typeof raw === 'string') return raw.replace(/\\u00a0/g, '').trim().length > 0;
    if (Array.isArray(raw)) {
      return raw.some((l) => l && typeof l.text === 'string' && l.text.replace(/\\u00a0/g, '').trim().length > 0);
    }
    return false;
  }

  function clearCapture(ignoreCurrent) {
    if (autoSyncTimer) {
      clearTimeout(autoSyncTimer);
      autoSyncTimer = null;
    }
    entriesByUrl = new Map();
    trackUrlsByIndex = new Map();
    metaObj = null;
    hasVideoPoints = false;
    videoPointsCount = 0;
    cdnBasePrefix = null;
    lyricsTrackCount = 0;
    lyricsOnVocalCount = 0;
    capturedSongId = null;
    capturedRevisionId = null;
    activeScopePath = location.pathname;
    if (ignoreCurrent) {
      ignoredSongId = parseSongIdFromLocation();
      ignoredPath = location.pathname;
    } else {
      ignoredSongId = null;
      ignoredPath = null;
    }
    updateHud();
  }

  function checkNavigation() {
    const currentPath = location.pathname;
    const currentSid = parseSongIdFromLocation();
    if (currentPath !== activeScopePath) {
      // User navigated to a brand-new page/song -> reset cleanly and start capturing it!
      if (ignoredPath && currentPath !== ignoredPath) {
        clearCapture(false);
        if (currentSid) capturedSongId = currentSid;
        updateHud('Nouveau morceau détecté…');
      } else if (capturedSongId && currentSid && currentSid !== capturedSongId) {
        clearCapture(false);
        capturedSongId = currentSid;
        updateHud('Nouveau morceau détecté…');
      } else {
        activeScopePath = currentPath;
      }
    }
  }

  function shouldAcceptUrlSongId(urlSongId) {
    // Still ignoring the song that was already open when the script was pasted in Console
    if (ignoredSongId !== null && (!urlSongId || urlSongId === ignoredSongId)) {
      return false;
    }
    // If we noticed a different songId arrive live, unlock and switch cleanly to it
    if (ignoredSongId !== null && urlSongId && urlSongId !== ignoredSongId) {
      ignoredSongId = null;
      ignoredPath = null;
    }
    // Never mix responses from two different songs
    if (capturedSongId !== null && urlSongId && urlSongId !== capturedSongId) {
      return false;
    }
    return true;
  }

  function recomputeLyricsCount() {
    let count = 0;
    let vocalCount = 0;
    for (const [idx, url] of trackUrlsByIndex.entries()) {
      const entry = entriesByUrl.get(url);
      if (!entry) continue;
      try {
        const parsed = JSON.parse(entry.response.content.text);
        if (hasNonEmptyLyrics(parsed)) {
          count++;
          const metaTrack = Array.isArray(metaObj?.tracks) ? metaObj.tracks[idx] : null;
          const name = String(parsed.name || metaTrack?.name || '') + ' ' + String(parsed.instrument || metaTrack?.instrument || '');
          if (parsed.isVocalTrack === true || metaTrack?.isVocalTrack === true || /vocal|voice|chant|sing|choir|vox|lyric/i.test(name)) {
            vocalCount++;
          }
        }
      } catch {}
    }
    lyricsTrackCount = count;
    lyricsOnVocalCount = vocalCount;
  }

  function scheduleAutoComplete() {
    if (autoSyncTimer) clearTimeout(autoSyncTimer);
    if (!capturedSongId) return;
    autoSyncTimer = setTimeout(() => {
      autoSyncTimer = null;
      if (capturedSongId) {
        completeCapturedSong().then(() => updateHud());
      }
    }, 900);
  }

  function recordEntry(rawUrl, status, mimeType, text) {
    const url = absUrl(rawUrl);
    if (!url || !text || (status && (status < 200 || status >= 400))) return;
    if (!isRelevantUrl(url)) return;

    const trackMatch = url.match(/^(https?:\\/\\/[^?#]+)\\/(\\d+)\\.json(?:\\?|$)/i);
    const trackPathIds = url.match(/\\/(\\d+)\\/(\\d+)\\/[^?#]+\\/\\d+\\.json(?:\\?|$)/i);
    const metaMatch = url.match(/\\/api\\/meta\\/(\\d+)(?:\\/(\\d+))?/i);
    const vpMatch = url.match(/\\/api\\/video-points\\/(\\d+)\\/(\\d+)/i);

    let urlSongId = null;
    if (metaMatch) urlSongId = Number(metaMatch[1]);
    else if (vpMatch) urlSongId = Number(vpMatch[1]);
    else if (trackPathIds) urlSongId = Number(trackPathIds[1]);

    if (!shouldAcceptUrlSongId(urlSongId)) return;

    // Parse payload to extract authoritative songId/revisionId before storing
    let parsed = null;
    try { parsed = JSON.parse(text); } catch { return; }
    const bodySongId =
      parsed && typeof parsed === 'object' && !Array.isArray(parsed) && typeof parsed.songId === 'number'
        ? Number(parsed.songId)
        : urlSongId;

    if (!shouldAcceptUrlSongId(bodySongId)) return;

    if (bodySongId && !capturedSongId) {
      capturedSongId = bodySongId;
    }

    const prev = entriesByUrl.get(url);
    if (!prev || text.length >= (prev.response.content.size || 0)) {
      entriesByUrl.set(url, {
        startedDateTime: new Date().toISOString(),
        request: { method: 'GET', url },
        response: {
          status: status || 200,
          content: {
            size: text.length,
            mimeType: mimeType || 'application/json',
            text,
          },
        },
      });
    }

    if (metaMatch && parsed && (parsed.title || parsed.tracks)) {
      metaObj = parsed;
      if (parsed.songId) capturedSongId = Number(parsed.songId);
      if (parsed.revisionId) capturedRevisionId = Number(parsed.revisionId);
      scheduleAutoComplete();
    } else if (vpMatch) {
      const vpItems = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.points) ? parsed.points : [];
      const validCount = vpItems.filter((item) => item && Array.isArray(item.points) && item.points.length > 0).length;
      if (validCount > 0) {
        hasVideoPoints = true;
        videoPointsCount = validCount;
      }
    } else if (trackMatch && isTrackJsonUrl(url) && parsed && Array.isArray(parsed.measures)) {
      const idx = Number(trackMatch[2]);
      trackUrlsByIndex.set(idx, url);
      if (!cdnBasePrefix) {
        const query = url.includes('?') ? url.slice(url.indexOf('?')) : '';
        cdnBasePrefix = { base: trackMatch[1], query };
      }
      if (parsed.songId && !capturedSongId) capturedSongId = Number(parsed.songId);
      if (parsed.revisionId && !capturedRevisionId) capturedRevisionId = Number(parsed.revisionId);
      else if (trackPathIds && !capturedRevisionId) capturedRevisionId = Number(trackPathIds[2]);
      recomputeLyricsCount();
      scheduleAutoComplete();
    }

    updateHud();
  }

  function readMatchingDomState(expectedSongId) {
    if (!expectedSongId) return null;
    try {
      const el = document.getElementById('state');
      if (!el || !el.textContent) return null;
      const state = JSON.parse(el.textContent);
      const current = state?.meta?.current || null;
      if (current && Number(current.songId) === Number(expectedSongId)) {
        return current;
      }
      return null;
    } catch {
      return null;
    }
  }

  async function completeCapturedSong() {
    const sid = capturedSongId;
    if (!sid) return;

    // 1. Ensure /api/meta/{sid} strictly for the newly captured song
    if (!metaObj || !Array.isArray(metaObj.tracks) || !Array.isArray(metaObj.videos)) {
      const domMatch = readMatchingDomState(sid);
      if (domMatch && !metaObj) {
        metaObj = domMatch;
        if (domMatch.revisionId && !capturedRevisionId) capturedRevisionId = Number(domMatch.revisionId);
        recordEntry('https://www.songsterr.com/api/meta/' + sid, 200, 'application/json', JSON.stringify(domMatch));
      }
      const metaCandidates = [
        'https://www.songsterr.com/api/meta/' + sid,
        capturedRevisionId ? 'https://www.songsterr.com/api/meta/' + sid + '/' + capturedRevisionId : null,
      ].filter(Boolean);
      for (const mu of metaCandidates) {
        if (metaObj && Array.isArray(metaObj.tracks) && Array.isArray(metaObj.videos)) break;
        try {
          const res = await origFetch(mu, { credentials: 'include' });
          if (res.ok) {
            const txt = await res.text();
            recordEntry(res.url || mu, res.status, 'application/json', txt);
          }
        } catch {}
      }
    }

    // 2. Ensure /api/video-points/{sid}/{revId}/list strictly for YouTube sync
    const revId = capturedRevisionId || metaObj?.revisionId || null;
    if (sid && revId && !hasVideoPoints) {
      const vpUrl = 'https://www.songsterr.com/api/video-points/' + sid + '/' + revId + '/list';
      try {
        const res = await origFetch(vpUrl, { credentials: 'include' });
        if (res.ok) {
          const txt = await res.text();
          recordEntry(res.url || vpUrl, res.status, 'application/json', txt);
        }
      } catch {}
    }

    // 3. Actively fetch ANY missing track JSON (vocal/lyrics & bass included) for the captured song
    const expectedCount = Array.isArray(metaObj?.tracks) ? metaObj.tracks.length : 0;
    if (cdnBasePrefix && expectedCount > 0) {
      const missingIndices = [];
      for (let i = 0; i < expectedCount; i++) {
        if (!trackUrlsByIndex.has(i)) missingIndices.push(i);
      }
      await Promise.all(
        missingIndices.map(async (idx) => {
          const candidates = [
            cdnBasePrefix.base + '/' + idx + '.json' + cdnBasePrefix.query,
            cdnBasePrefix.query ? cdnBasePrefix.base + '/' + idx + '.json' : null,
          ].filter(Boolean);
          for (const url of candidates) {
            try {
              const res = await origFetch(url, { credentials: 'omit' });
              if (res.ok) {
                const txt = await res.text();
                recordEntry(res.url || url, res.status, res.headers.get('content-type') || 'application/json', txt);
                break;
              }
            } catch {}
          }
        })
      );
    }

    recomputeLyricsCount();
  }

  // Intercept fetch
  window.fetch = async function (...args) {
    checkNavigation();
    const res = await origFetch(...args);
    try {
      const reqUrl = typeof args[0] === 'string' ? args[0] : args[0]?.url || res.url;
      const url = absUrl(reqUrl);
      if (isRelevantUrl(url)) {
        const clone = res.clone();
        const ct = clone.headers.get('content-type') || 'application/json';
        clone.text().then((txt) => recordEntry(url, res.status, ct, txt)).catch(() => {});
      }
    } catch {}
    return res;
  };

  // Intercept XMLHttpRequest
  XMLHttpRequest.prototype.open = function (method, url) {
    this.__bcUrl = absUrl(url);
    return origXhrOpen.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function () {
    checkNavigation();
    this.addEventListener('load', function () {
      try {
        if (this.__bcUrl && isRelevantUrl(this.__bcUrl) && typeof this.responseText === 'string') {
          recordEntry(
            this.__bcUrl,
            this.status,
            this.getResponseHeader('content-type') || 'application/json',
            this.responseText
          );
        }
      } catch {}
    });
    return origXhrSend.apply(this, arguments);
  };

  // Detect SPA navigation between songs on songsterr.com
  const onNav = () => setTimeout(checkNavigation, 80);
  history.pushState = function () {
    const r = origPushState.apply(this, arguments);
    onNav();
    return r;
  };
  history.replaceState = function () {
    const r = origReplaceState.apply(this, arguments);
    onNav();
    return r;
  };
  window.addEventListener('popstate', onNav);

  // Draggable floating HUD (starts EMPTY & ARMED; manual download ONLY)
  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:2147483647;pointer-events:auto;background:#161320;color:#ede9f5;border:1.5px solid #8a4fd1;border-radius:12px;padding:9px 12px;font-family:system-ui,-apple-system,sans-serif;font-size:12px;display:flex;align-items:center;gap:8px;box-shadow:0 12px 30px rgba(0,0,0,0.65);max-width:94vw;flex-wrap:wrap;user-select:none;';

  const dragHandle = document.createElement('span');
  dragHandle.textContent = '⋮⋮';
  dragHandle.title = 'Glisser pour déplacer le widget';
  dragHandle.setAttribute('aria-label', 'Déplacer le widget');
  dragHandle.style.cssText = 'cursor:grab;color:#a78bfa;font-weight:700;font-size:14px;line-height:1;padding:4px 5px;border-radius:6px;background:#231d33;touch-action:none;user-select:none;flex-shrink:0;';

  const label = document.createElement('span');
  label.style.cssText = 'cursor:grab;touch-action:none;';
  label.title = 'Glisser pour déplacer le widget';

  const exportBtn = document.createElement('button');
  exportBtn.type = 'button';
  exportBtn.textContent = 'Télécharger (1 fichier)';
  exportBtn.style.cssText = 'background:#7c3aed;color:#fff;border:none;border-radius:8px;padding:7px 13px;font-weight:700;cursor:pointer;white-space:nowrap;';
  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.textContent = 'Vider';
  resetBtn.title = 'Réarmer pour la prochaine recherche';
  resetBtn.style.cssText = 'background:#231d33;color:#d6cfe6;border:1px solid #3c3354;border-radius:8px;padding:6px 10px;font-weight:600;cursor:pointer;white-space:nowrap;';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = '×';
  closeBtn.title = 'Fermer';
  closeBtn.style.cssText = 'background:transparent;color:#a39bb8;border:none;font-size:16px;line-height:1;cursor:pointer;padding:2px 4px;';

  function clampHudPosition(left, top) {
    const rect = bar.getBoundingClientRect();
    const w = rect.width || 320;
    const h = rect.height || 48;
    const maxL = Math.max(6, window.innerWidth - w - 6);
    const maxT = Math.max(6, window.innerHeight - h - 6);
    return {
      left: Math.min(maxL, Math.max(6, Math.round(left))),
      top: Math.min(maxT, Math.max(6, Math.round(top))),
    };
  }

  function applyHudPosition(left, top, persist) {
    const pos = clampHudPosition(left, top);
    bar.style.right = 'auto';
    bar.style.bottom = 'auto';
    bar.style.left = pos.left + 'px';
    bar.style.top = pos.top + 'px';
    if (persist) {
      try { localStorage.setItem(HUD_POS_KEY, JSON.stringify(pos)); } catch {}
    }
  }

  function restoreHudPosition() {
    try {
      const saved = JSON.parse(localStorage.getItem(HUD_POS_KEY) || 'null');
      if (saved && typeof saved.left === 'number' && typeof saved.top === 'number') {
        applyHudPosition(saved.left, saved.top, false);
      }
    } catch {}
  }

  let dragState = null;
  function onDragStart(ev) {
    if (ev.button !== undefined && ev.button !== 0) return;
    if (ev.target && ev.target.closest && ev.target.closest('button')) return;
    const rect = bar.getBoundingClientRect();
    dragState = {
      pointerId: ev.pointerId,
      offsetX: ev.clientX - rect.left,
      offsetY: ev.clientY - rect.top,
    };
    dragHandle.style.cursor = 'grabbing';
    label.style.cursor = 'grabbing';
    if (bar.setPointerCapture) {
      try { bar.setPointerCapture(ev.pointerId); } catch {}
    }
    ev.preventDefault();
  }
  function onDragMove(ev) {
    if (!dragState || ev.pointerId !== dragState.pointerId) return;
    applyHudPosition(ev.clientX - dragState.offsetX, ev.clientY - dragState.offsetY, false);
  }
  function onDragEnd(ev) {
    if (!dragState || (ev.pointerId !== undefined && ev.pointerId !== dragState.pointerId)) return;
    dragHandle.style.cursor = 'grab';
    label.style.cursor = 'grab';
    if (bar.releasePointerCapture && dragState.pointerId !== undefined) {
      try { bar.releasePointerCapture(dragState.pointerId); } catch {}
    }
    const rect = bar.getBoundingClientRect();
    applyHudPosition(rect.left, rect.top, true);
    dragState = null;
  }
  function onWindowResize() {
    if (bar.style.left && bar.style.left !== 'auto') {
      const rect = bar.getBoundingClientRect();
      applyHudPosition(rect.left, rect.top, false);
    }
  }

  bar.addEventListener('pointerdown', onDragStart);
  bar.addEventListener('pointermove', onDragMove);
  bar.addEventListener('pointerup', onDragEnd);
  bar.addEventListener('pointercancel', onDragEnd);
  window.addEventListener('resize', onWindowResize);

  function updateHud(extra) {
    const hasTracks = trackUrlsByIndex.size > 0;
    exportBtn.disabled = !hasTracks;
    exportBtn.style.opacity = hasTracks ? '1' : '0.45';
    exportBtn.style.cursor = hasTracks ? 'pointer' : 'not-allowed';

    if (!capturedSongId && !hasTracks) {
      label.textContent =
        'Bass_Cours v3.3 · ' +
        (extra || 'En attente d’une nouvelle chanson (lancez une recherche)…');
      return;
    }

    const namePart = [metaObj?.artist, metaObj?.title].filter(Boolean).join(' — ');
    const total = Array.isArray(metaObj?.tracks) ? metaObj.tracks.length : 0;
    const trTag = total > 0 ? trackUrlsByIndex.size + '/' + total + ' pistes' : trackUrlsByIndex.size + ' piste(s)';
    const metaTag = metaObj ? 'Méta ✓' : 'Méta …';
    const lyrTag =
      lyricsTrackCount > 0
        ? lyricsOnVocalCount > 0
          ? 'Paroles ✓ (Voix)'
          : 'Paroles ✓ (Hors voix)'
        : 'Paroles —';
    const ytCount = Array.isArray(metaObj?.videos) ? metaObj.videos.length : 0;
    const vpTag = hasVideoPoints
      ? 'Synchro YT ✓ (' + videoPointsCount + ')'
      : ytCount > 0
      ? ytCount + ' vidéo(s) · synchro …'
      : 'Synchro —';
    label.textContent =
      'Bass_Cours v3.3' +
      (namePart ? ' · ' + namePart : ' · #' + capturedSongId) +
      ' · ' + trTag +
      ' · ' + lyrTag +
      ' · ' + metaTag +
      ' · ' + vpTag +
      (extra ? ' · ' + extra : '');
  }

  async function exportNow() {
    if (trackUrlsByIndex.size === 0) {
      console.warn('Aucune nouvelle chanson capturée : lancez d’abord une recherche ou ouvrez un nouveau morceau sur Songsterr.');
      updateHud('Aucune nouvelle chanson capturée');
      return;
    }
    exportBtn.disabled = true;
    exportBtn.textContent = 'Vérification…';
    try {
      await completeCapturedSong();
      const entries = [...entriesByUrl.values()];
      const matchingDom = readMatchingDomState(capturedSongId);
      if (matchingDom) {
        const stateEl = document.getElementById('state');
        if (stateEl?.textContent) {
          entries.push({
            startedDateTime: new Date().toISOString(),
            request: { method: 'GET', url: location.href },
            response: {
              status: 200,
              content: {
                size: stateEl.outerHTML.length,
                mimeType: 'text/html',
                text: '<!doctype html><html><body>' + stateEl.outerHTML + '</body></html>',
              },
            },
          });
        }
      }

      const har = {
        log: {
          version: '1.2',
          creator: { name: 'Bass_Cours Capture Script', version: '3.3' },
          pages: [{ startedDateTime: new Date().toISOString(), id: 'page_1', title: location.href }],
          entries,
        },
      };

      const titlePart = [metaObj?.artist, metaObj?.title].filter(Boolean).join('-') || ('songsterr-' + (capturedSongId || 'capture'));
      const slug = titlePart.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64);
      const fileName = slug + '-basscours-v3.3.har';
      const blob = new Blob([JSON.stringify(har, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);

      console.log('✔ Téléchargement Bass_Cours v3.3 :', fileName, {
        songId: capturedSongId,
        pistes: trackUrlsByIndex.size + (Array.isArray(metaObj?.tracks) ? '/' + metaObj.tracks.length : ''),
        paroles: lyricsTrackCount > 0,
        parolesSurVoix: lyricsOnVocalCount > 0,
        meta: Boolean(metaObj),
        synchroYouTube: hasVideoPoints ? videoPointsCount + ' vidéo(s)' : false,
        videos: Array.isArray(metaObj?.videos) ? metaObj.videos.length : 0,
      });
      updateHud('Téléchargé ✓');
    } finally {
      exportBtn.textContent = 'Télécharger (1 fichier)';
      updateHud();
    }
  }

  exportBtn.onclick = exportNow;
  resetBtn.onclick = () => clearCapture(true);
  window.bassCoursExport = exportNow;
  window.bassCoursReset = () => clearCapture(true);

  function cleanup() {
    if (autoSyncTimer) {
      clearTimeout(autoSyncTimer);
      autoSyncTimer = null;
    }
    window.fetch = origFetch;
    XMLHttpRequest.prototype.open = origXhrOpen;
    XMLHttpRequest.prototype.send = origXhrSend;
    history.pushState = origPushState;
    history.replaceState = origReplaceState;
    window.removeEventListener('popstate', onNav);
    window.removeEventListener('resize', onWindowResize);
    bar.removeEventListener('pointerdown', onDragStart);
    bar.removeEventListener('pointermove', onDragMove);
    bar.removeEventListener('pointerup', onDragEnd);
    bar.removeEventListener('pointercancel', onDragEnd);
    if (bar.parentNode) bar.parentNode.removeChild(bar);
    delete window.__bassCoursRecorderCleanup;
    delete window.bassCoursExport;
    delete window.bassCoursReset;
  }
  closeBtn.onclick = cleanup;
  window.__bassCoursRecorderCleanup = cleanup;

  bar.appendChild(dragHandle);
  bar.appendChild(label);
  bar.appendChild(exportBtn);
  bar.appendChild(resetBtn);
  bar.appendChild(closeBtn);

  function mountHud() {
    if (bar.parentNode || !document.body) return;
    document.body.appendChild(bar);
    updateHud();
    restoreHudPosition();
  }
  if (document.body) {
    mountHud();
  } else {
    document.addEventListener('DOMContentLoaded', mountHud, { once: true });
  }

  updateHud();
  console.log('✔ Capture Bass_Cours v3.3 armée (vide). Glissez la poignée ⋮⋮ pour déplacer le widget. Lancez une nouvelle recherche ou ouvrez un morceau, vérifiez le bandeau, puis cliquez sur « Télécharger (1 fichier) ».');
})();`;
}
