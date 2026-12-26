// ==UserScript==
// @name         Bass_Cours — Capture Songsterr v4.0
// @namespace    https://basscours.studio/
// @version      4.0
// @description  Garde ce que la page Songsterr charge quand tu ouvres un morceau : fiche, pistes, repères vidéo, accords. Passif : n’envoie aucune requête. Téléchargement manuel uniquement.
// @match        https://www.songsterr.com/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
  if (window.__bassCoursRecorderCleanup) {
    try { window.__bassCoursRecorderCleanup(); } catch {}
  }
  const VERSION = '4.0';
  window.__bassCoursRecorder = VERSION;
  const HUD_POS_KEY = 'basscours_har_hud_pos_v1';
  // Songs kept side by side, and the most sound kept in memory
  const MAX_SONGS = 4;
  const MAX_AUDIO_BYTES = 80 * 1024 * 1024;

  const origFetch = window.fetch;
  const origXhrOpen = XMLHttpRequest.prototype.open;
  const origXhrSend = XMLHttpRequest.prototype.send;
  const origPushState = history.pushState;
  const origReplaceState = history.replaceState;

  // In Console on an already-loaded song page, ignore that already-open song until the user
  // navigates to a new song (or presses "Vider"). In Tampermonkey (@run-at document-start),
  // readyState === 'loading' so we capture the current page load from byte 0.
  const isFreshPageLoad = document.readyState === 'loading';
  let ignoredSongId = isFreshPageLoad ? null : parseSongIdFromLocation();
  let activeScopePath = location.pathname;
  let accessDenied = false;
  let audioBytes = 0;

  // One drawer per song: a song that starts loading before the address changes is never lost,
  // and two songs are never mixed.
  let songs = new Map();
  let lastSongId = null;
  // Chord addresses only carry the revision: they wait here until a song claims it
  let chordsByRevision = new Map();

  function absUrl(raw) {
    try {
      return new URL(String(raw), location.href).href;
    } catch {
      return String(raw || '');
    }
  }

  function parseSongIdFromLocation() {
    const m = location.href.match(/-s(\d+)(?:r\d+)?(?:t\d+)?(?:[/?#]|$)/i);
    return m ? Number(m[1]) : null;
  }

  // An older revision has its own address: ...-s22950r31308
  function parseRevisionFromLocation() {
    const m = location.href.match(/-s\d+r(\d+)/i);
    return m ? Number(m[1]) : null;
  }

  // What an address is, and which song, revision and part it belongs to. null = not for us.
  function classify(url) {
    if (!/^https:\/\/([\w-]+\.)*(songsterr\.com|cloudfront\.net)\//i.test(url)) return null;
    const path = url.replace(/[?#].*$/, '');
    let m = path.match(/\/api\/meta\/(\d+)(?:\/(\d+))?$/i);
    if (m) return { kind: 'meta', songId: Number(m[1]), revisionId: m[2] ? Number(m[2]) : null };
    m = path.match(/\/api\/video-points\/(\d+)\/(\d+)(?:\/list)?$/i);
    if (m) return { kind: 'videoPoints', songId: Number(m[1]), revisionId: Number(m[2]) };
    m = path.match(/\/api\/chords\/(\d+)(?:\/\w+)?$/i);
    if (m) return { kind: 'chords', songId: null, revisionId: Number(m[1]) };
    m = path.match(/\/(\d+)\/(\d+)\/(v\d[^/]*)\/(\d+)\/(?:([a-z]+)\/)?([^/]+)\.opus(\.index)?$/i);
    if (m) {
      return {
        kind: m[7] ? 'audioIndex' : 'audio', songId: Number(m[1]), revisionId: Number(m[2]),
        audioHash: m[3], speed: Number(m[4]), mode: m[5] || 'mix', part: /^\d+$/.test(m[6]) ? Number(m[6]) : m[6],
      };
    }
    m = path.match(/\/(\d+)\/(\d+)\/(?:[^/]+\/)+(\d+)\.json$/i);
    if (m) return { kind: 'track', songId: Number(m[1]), revisionId: Number(m[2]), part: Number(m[3]) };
    return null;
  }

  // The part addresses carry a token that changes between visits: the identity comes from the ids, never from the address
  function keyOf(info, range) {
    const audio = info.kind === 'audio' || info.kind === 'audioIndex';
    return [info.kind, info.revisionId || '', info.part ?? '', audio ? info.audioHash + '/' + info.speed + '/' + info.mode : '', range || ''].join(':');
  }

  function songOf(songId) {
    let song = songs.get(songId);
    if (!song) {
      song = { songId, entries: new Map(), metas: new Map(), tracks: new Map(), points: new Map() };
      songs.set(songId, song);
      const here = parseSongIdFromLocation();
      for (const id of [...songs.keys()]) {
        if (songs.size <= MAX_SONGS) break;
        if (id !== songId && id !== here) dropSong(id);
      }
    }
    lastSongId = songId;
    return song;
  }

  function dropSong(songId) {
    const song = songs.get(songId);
    if (!song) return;
    for (const item of song.entries.values()) if (item.info.kind === 'audio') audioBytes -= item.entry.response.content.size;
    songs.delete(songId);
  }

  // The song on screen; on a search page, the last one received
  function currentSong() {
    const here = parseSongIdFromLocation();
    return here !== null ? songs.get(here) || null : songs.get(lastSongId) || null;
  }

  // The revision to export: the one the sheet describes, else the one with the most parts
  function currentRevision(song) {
    const asked = parseRevisionFromLocation();
    if (asked && song.tracks.has(asked)) return asked;
    const meta = song.metas.get('current');
    if (meta && meta.revisionId && (song.tracks.has(meta.revisionId) || song.tracks.size === 0)) return meta.revisionId;
    let best = null;
    for (const [rev, parts] of song.tracks) if (best === null || parts.size > song.tracks.get(best).size) best = rev;
    return best;
  }

  function metaOf(song, revisionId) {
    const own = song.metas.get(revisionId);
    if (own) return own;
    const current = song.metas.get('current');
    return current || null;
  }

  function hasNonEmptyLyrics(trackObj) {
    const raw = trackObj && trackObj.newLyrics;
    if (typeof raw === 'string') return raw.replace(/\u00a0/g, '').trim().length > 0;
    if (Array.isArray(raw)) {
      return raw.some((l) => l && typeof l.text === 'string' && l.text.replace(/\u00a0/g, '').trim().length > 0);
    }
    return false;
  }

  function clearCapture(ignoreCurrent) {
    accessDenied = false;
    songs = new Map();
    chordsByRevision = new Map();
    lastSongId = null;
    audioBytes = 0;
    activeScopePath = location.pathname;
    ignoredSongId = ignoreCurrent ? parseSongIdFromLocation() : null;
    updateHud();
  }

  function checkNavigation() {
    if (location.pathname === activeScopePath) return;
    activeScopePath = location.pathname;
    accessDenied = false;
    // The page left the song that was open when the script was pasted: it can be captured from now on
    if (parseSongIdFromLocation() !== ignoredSongId) ignoredSongId = null;
    updateHud();
  }

  function toBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }

  // "bytes 197-58978/5410812" -> what was really received
  function parseContentRange(value) {
    const m = String(value || '').match(/bytes\s+(\d+)-(\d+)\/(\d+|\*)/i);
    return m ? { start: Number(m[1]), end: Number(m[2]), total: m[3] === '*' ? null : Number(m[3]) } : null;
  }

  /**
   * One response the page received. body: text for JSON, ArrayBuffer for sound.
   * The original text is stored untouched.
   */
  function recordEntry(info, res, body) {
    const status = res.status || 200;
    if (status === 401 || status === 403 || status === 429) {
      accessDenied = true;
      updateHud();
      return;
    }
    if (status < 200 || status >= 300 || !body) return;
    if (info.songId !== null && info.songId === ignoredSongId) return;

    const isSound = info.kind === 'audio' || info.kind === 'audioIndex';
    const range = parseContentRange(res.contentRange);
    let parsed = null;
    let content;
    if (isSound) {
      if (!body.byteLength || (status === 206 && !range)) return;
      if (info.kind === 'audio' && audioBytes + body.byteLength > MAX_AUDIO_BYTES) return;
      content = { size: body.byteLength, mimeType: res.mimeType, encoding: 'base64', text: toBase64(body) };
    } else {
      // A part of a JSON document cannot be read: wait for the whole one
      if (status === 206 && !(range && range.start === 0 && range.end + 1 === range.total)) return;
      try { parsed = JSON.parse(body); } catch { return; }
      if (!parsed || typeof parsed !== 'object') return;
      if (info.kind === 'track' && !Array.isArray(parsed.measures)) return;
      if (info.kind === 'meta' && !(parsed.title || parsed.tracks)) return;
      content = { size: body.length, mimeType: res.mimeType || 'application/json', text: body };
    }

    const headers = [{ name: 'content-type', value: content.mimeType || '' }];
    if (res.contentRange) headers.push({ name: 'content-range', value: res.contentRange });
    const item = {
      info,
      range,
      entry: {
        startedDateTime: new Date(res.startedAt || Date.now()).toISOString(),
        request: { method: 'GET', url: res.url, headers: range ? [{ name: 'Range', value: 'bytes=' + range.start + '-' + range.end }] : [] },
        response: { status, headers, content },
      },
    };

    if (info.kind === 'chords') {
      chordsByRevision.set(info.revisionId, item);
      updateHud();
      return;
    }

    // The body knows better than the address
    if (parsed && typeof parsed.songId === 'number') info.songId = parsed.songId;
    if (parsed && typeof parsed.revisionId === 'number' && info.kind !== 'videoPoints' && !(info.kind === 'meta' && !info.revisionId)) info.revisionId = parsed.revisionId;
    if (info.songId === null || info.songId === ignoredSongId) return;

    const song = songOf(info.songId);
    const key = keyOf(info, isSound && range ? range.start + '-' + range.end : '');
    const prev = song.entries.get(key);
    // Same thing received again: keep the first, or the fuller one
    if (prev && prev.entry.response.content.size >= content.size) {
      updateHud();
      return;
    }
    if (info.kind === 'audio') audioBytes += content.size - (prev ? prev.entry.response.content.size : 0);
    song.entries.set(key, item);

    if (info.kind === 'meta') {
      song.metas.set(info.revisionId || 'current', parsed);
    } else if (info.kind === 'videoPoints') {
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.points) ? parsed.points : [];
      song.points.set(info.revisionId, list.filter((v) => v && Array.isArray(v.points) && v.points.length > 0).map((v) => ({ videoId: v.videoId, feature: v.feature ?? null, points: v.points.length })));
    } else if (info.kind === 'track') {
      if (!song.tracks.has(info.revisionId)) song.tracks.set(info.revisionId, new Map());
      song.tracks.get(info.revisionId).set(info.part, {
        name: parsed.name || '', instrument: parsed.instrument || '', measures: parsed.measures.length,
        lyrics: hasNonEmptyLyrics(parsed), vocal: parsed.isVocalTrack === true || /vocal|voice|chant|sing|choir|vox|lyric/i.test((parsed.name || '') + ' ' + (parsed.instrument || '')),
      });
      readMetaFromPage(song);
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

  // The page embeds the song sheet in its HTML on a full load: read it, never re-request it.
  // Only the sheet is kept: the rest of the page state can hold the visitor's account.
  function readMetaFromPage(song) {
    if (song.metas.has('current')) return;
    const domMeta = readMatchingDomState(song.songId);
    if (domMeta) {
      recordEntry(
        { kind: 'meta', songId: song.songId, revisionId: null },
        { url: 'https://www.songsterr.com/api/meta/' + song.songId, status: 200, mimeType: 'application/json' },
        JSON.stringify(domMeta)
      );
    }
  }

  // Intercept fetch: the page gets its own promise back, untouched
  window.fetch = function () {
    checkNavigation();
    const startedAt = Date.now();
    const asked = arguments[0];
    const promise = origFetch.apply(window, arguments);
    promise.then((res) => {
      try {
        const url = absUrl(typeof asked === 'string' ? asked : asked?.url || asked?.href || res.url);
        const info = classify(url);
        if (!info || res.type === 'opaque') return;
        const head = { url, status: res.status, startedAt, mimeType: res.headers.get('content-type') || '', contentRange: res.headers.get('content-range') || '' };
        const copy = res.clone();
        const body = info.kind === 'audio' || info.kind === 'audioIndex' ? copy.arrayBuffer() : copy.text();
        body.then((data) => recordEntry(info, head, data)).catch(() => {});
      } catch {}
    }, () => {});
    return promise;
  };

  // Intercept XMLHttpRequest
  XMLHttpRequest.prototype.open = function (method, url) {
    this.__bcUrl = absUrl(url);
    return origXhrOpen.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function () {
    checkNavigation();
    const info = this.__bcUrl ? classify(this.__bcUrl) : null;
    if (info) {
      const startedAt = Date.now();
      this.addEventListener('load', function () {
        try {
          const sound = info.kind === 'audio' || info.kind === 'audioIndex';
          const kind = this.responseType || 'text';
          let body = null;
          if (kind === 'arraybuffer') body = sound ? this.response : new TextDecoder().decode(this.response);
          else if (kind === 'json') body = JSON.stringify(this.response);
          else if (kind === 'text' && !sound) body = this.responseText;
          recordEntry(info, {
            url: this.__bcUrl, status: this.status, startedAt,
            mimeType: this.getResponseHeader('content-type') || '', contentRange: this.getResponseHeader('content-range') || '',
          }, body);
        } catch {}
      });
    }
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
  // Everything the HUD and the file say about a song comes from here
  function describe(song) {
    const revisionId = currentRevision(song);
    const meta = metaOf(song, revisionId);
    const parts = song.tracks.get(revisionId) || new Map();
    const expected = Array.isArray(meta?.tracks) ? meta.tracks.map((t, i) => (typeof t?.partId === 'number' ? t.partId : i)) : [];
    const missingParts = expected.filter((p) => !parts.has(p));
    const videos = song.points.get(revisionId) || [];
    const measures = Math.max(0, ...[...parts.values()].map((t) => t.measures));
    const chords = chordsByRevision.get(revisionId) || null;

    const sounds = new Map();
    for (const item of song.entries.values()) {
      if ((item.info.kind !== 'audio' && item.info.kind !== 'audioIndex') || item.info.revisionId !== revisionId) continue;
      const id = [item.info.audioHash, item.info.speed, item.info.mode, item.info.part].join('/');
      if (!sounds.has(id)) sounds.set(id, { hash: item.info.audioHash, speed: item.info.speed, mode: item.info.mode, part: item.info.part, hasIndex: false, totalBytes: null, ranges: [] });
      const sound = sounds.get(id);
      if (item.info.kind === 'audioIndex') { sound.hasIndex = true; continue; }
      const size = item.entry.response.content.size;
      sound.ranges.push(item.range ? [item.range.start, item.range.end] : [0, size - 1]);
      sound.totalBytes = item.range ? item.range.total : size;
    }
    const audio = [...sounds.values()].map((sound) => {
      const merged = [];
      for (const [start, end] of sound.ranges.sort((a, b) => a[0] - b[0])) {
        const last = merged[merged.length - 1];
        if (last && start <= last[1] + 1) last[1] = Math.max(last[1], end);
        else merged.push([start, end]);
      }
      return { ...sound, ranges: merged, complete: sound.totalBytes !== null && merged.length === 1 && merged[0][0] === 0 && merged[0][1] + 1 === sound.totalBytes };
    });

    const missing = [];
    if (!meta) missing.push('fiche du morceau');
    if (missingParts.length > 0) missing.push('piste(s) ' + missingParts.join(', '));
    if (videos.length === 0) missing.push('repères vidéo');
    if (!chords) missing.push('accords estimés');
    return { revisionId, meta, parts, expected, missingParts, videos, measures, chords, audio, missing };
  }

  function updateHud(extra) {
    const song = currentSong();
    const d = song ? describe(song) : null;
    const hasTracks = Boolean(d && d.parts.size > 0);
    exportBtn.disabled = !hasTracks;
    exportBtn.style.opacity = hasTracks ? '1' : '0.45';
    exportBtn.style.cursor = hasTracks ? 'pointer' : 'not-allowed';

    if (accessDenied && !hasTracks) {
      label.textContent = 'Bass_Cours v' + VERSION + ' · Songsterr refuse l’accès : n’insiste pas, réessaie plus tard à la main.';
      return;
    }
    if (!d) {
      label.textContent =
        'Bass_Cours v' + VERSION + ' · ' +
        (extra || 'En attente d’une nouvelle chanson (lance une recherche)…');
      return;
    }

    const namePart = [d.meta?.artist, d.meta?.title].filter(Boolean).join(' — ');
    const total = d.expected.length;
    const lyrics = [...d.parts.values()].filter((t) => t.lyrics);
    label.textContent = [
      'Bass_Cours v' + VERSION,
      namePart || '#' + song.songId,
      total > 0 ? d.parts.size + '/' + total + ' pistes' : d.parts.size + ' piste(s)',
      lyrics.length > 0 ? (lyrics.some((t) => t.vocal) ? 'Paroles ✓ (Voix)' : 'Paroles ✓ (Hors voix)') : 'Paroles —',
      d.meta ? 'Méta ✓' : 'Méta …',
      d.videos.length > 0 ? 'Synchro YT ✓ (' + d.videos.length + ')' : d.meta?.videos?.length > 0 ? d.meta.videos.length + ' vidéo(s) sans repères' : 'Synchro —',
      d.chords ? 'Accords ✓' : 'Accords —',
      extra || '',
    ].filter(Boolean).join(' · ');
  }

  // A map of the file, so that nothing has to be searched by hand. Entries are numbered from 0, as in log.entries.
  function buildManifest(song, d, items) {
    const at = (kind, part) => items.findIndex((i) => i.info.kind === kind && i.info.revisionId === d.revisionId && (part === undefined || i.info.part === part));
    const orNull = (i) => (i >= 0 ? i : null);
    const metaAt = items.findIndex((i) => i.info.kind === 'meta');
    return {
      format: 'basscours.capture',
      version: 1,
      capturedAt: new Date().toISOString(),
      page: location.href,
      song: { songId: song.songId, revisionId: d.revisionId, artist: d.meta?.artist ?? null, title: d.meta?.title ?? null, measures: d.measures },
      meta: orNull(metaAt),
      videoPoints: { entry: orNull(at('videoPoints')), rule: 'points[i] = seconde de la vidéo où commence la i-ième mesure jouée, reprises comprises', videos: d.videos },
      chords: { entry: orNull(at('chords')), estimated: true },
      tracks: (d.expected.length > 0 ? d.expected : [...d.parts.keys()]).map((part) => {
        const sheet = Array.isArray(d.meta?.tracks) ? d.meta.tracks.find((t, i) => (t?.partId ?? i) === part) : null;
        const own = d.parts.get(part);
        return { part, entry: orNull(at('track', part)), name: own?.name || sheet?.name || '', instrument: own?.instrument || sheet?.instrument || '', hash: sheet?.hash ?? null, measures: own?.measures ?? null };
      }),
      audio: {
        hash: d.meta?.audioV4 ?? d.meta?.audios?.current?.hash ?? null,
        captured: d.audio,
        note: d.audio.length > 0 ? null : 'Songsterr charge le son dans un worker, hors de portée d’un script de page.',
      },
      complete: Boolean(d.meta) && d.missingParts.length === 0,
      missing: d.missing,
    };
  }

  function exportNow() {
    const song = currentSong();
    if (song) readMetaFromPage(song);
    const d = song ? describe(song) : null;
    if (!d || d.parts.size === 0) {
      console.warn('Aucune nouvelle chanson capturée : lance d’abord une recherche ou ouvre un nouveau morceau sur Songsterr.');
      updateHud('Aucune nouvelle chanson capturée');
      return;
    }
    if (
      d.missingParts.length > 0 &&
      !confirm('Seulement ' + d.parts.size + ' piste(s) sur ' + d.expected.length + ' sont chargées. Télécharger quand même ?')
    ) {
      return;
    }
    exportBtn.disabled = true;
    let done = '';
    try {
      const order = ['meta', 'track', 'videoPoints', 'chords', 'audioIndex', 'audio'];
      const items = [...song.entries.values(), ...(d.chords ? [d.chords] : [])]
        .filter((i) => i.info.kind === 'meta' || i.info.revisionId === d.revisionId)
        .sort((a, b) => order.indexOf(a.info.kind) - order.indexOf(b.info.kind) || Number(a.info.part ?? 0) - Number(b.info.part ?? 0) || (a.range?.start ?? 0) - (b.range?.start ?? 0));
      const manifest = buildManifest(song, d, items);
      const har = {
        log: {
          version: '1.2',
          creator: { name: 'Bass_Cours Capture Script', version: VERSION },
          pages: [{ startedDateTime: new Date().toISOString(), id: 'page_1', title: location.href }],
          _basscours: manifest,
          entries: items.map((i) => i.entry),
        },
      };

      const titlePart = [d.meta?.artist, d.meta?.title].filter(Boolean).join('-') || 'songsterr-' + song.songId;
      const slug = titlePart.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64) || 'songsterr-' + song.songId;
      const fileName = slug + '-basscours-v' + VERSION + '.har';
      const blob = new Blob([JSON.stringify(har, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      console.log('✔ Téléchargement Bass_Cours v' + VERSION + ' :', fileName, manifest);
      done = 'Téléchargé ✓';
    } finally {
      updateHud(done);
    }
  }

  exportBtn.onclick = exportNow;
  resetBtn.onclick = () => clearCapture(true);
  window.bassCoursExport = exportNow;
  window.bassCoursReset = () => clearCapture(true);

  function cleanup() {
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
  console.log('✔ Capture Bass_Cours v' + VERSION + ' armée (vide). Glisse la poignée ⋮⋮ pour déplacer le widget. Lance une nouvelle recherche ou ouvre un morceau, vérifie le bandeau, puis clique sur « Télécharger (1 fichier) ».');
})();