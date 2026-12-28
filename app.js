import {
  KEYS_LIST,
  formatChord,
  getTransposedKey,
  parseSongContent,
  parseChordProImport,
  parseOpenSongXml,
  parseSmartPastedSong,
  exportSongAsChordPro,
  getSongTotalBars
} from './chords.js';
import {
  loadSongs, saveSongs,
  loadSetlists, saveSetlists,
  loadSettings, saveSettings,
  loadActiveSongId, saveActiveSongId,
  loadActiveSetlistId, saveActiveSetlistId,
  loadAllCueClips, saveCueClip, deleteCueClip
} from './storage.js';
import { SAMPLE_SONGS, SAMPLE_SETLISTS } from './songs.js';
import { StageAudioEngine, CUE_WORDS } from './audio-engine.js';

// ==================== APP STATE ====================
const state = {
  songs: loadSongs(SAMPLE_SONGS),
  setlists: loadSetlists(SAMPLE_SETLISTS),
  settings: loadSettings(),
  activeSongId: loadActiveSongId(),
  activeSetlistId: loadActiveSetlistId(),
  selectedSetlistId: null,
  activeView: 'stage',
  activeRole: 'md', // 'singer' | 'player' | 'chords' | 'md'
  activeLangFilter: 'All',
  libraryVisibleLimit: 60,
  panelShow: {
    chords: true,
    lyrics: true,
    beatBar: true,
    mdDock: true,
    cuePads: true,
    sectionStrip: true
  },
  activeKey: null,       // Active display key (supports live transpose & setlist override)
  parsedSections: [],
  activeSectionIdx: 0,
  autoScrollTimer: null,
  tapTimes: [],
  jumpInput: '',
  pendingUploadCueWord: null,
  mediaRecorder: null,
  recordingWord: null
};

if (!state.activeSongId || !state.songs.some((s) => s.id === state.activeSongId)) {
  state.activeSongId = state.songs[0]?.id || null;
}
state.selectedSetlistId = state.activeSetlistId || state.setlists[0]?.id || null;

// ==================== AUDIO ENGINE ====================
const audio = new StageAudioEngine({
  onBeat: handleBeat,
  onCueBanner: handleCueBanner,
  onSectionChange: handleSectionChange,
  onStateChange: handleAudioState
});

// ==================== DOM HELPERS ====================
const $ = (id) => document.getElementById(id);

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 2400);
}

function getActiveSong() {
  return state.songs.find((s) => s.id === state.activeSongId) || state.songs[0] || null;
}

function getActiveSetlist() {
  return state.setlists.find((sl) => sl.id === state.activeSetlistId) || null;
}

function formatSongNumber(num) {
  return String(num ?? 0).padStart(3, '0');
}

// ==================== INITIALIZATION ====================
async function init() {
  // Populate key dropdown in editor
  const edKey = $('edKey');
  edKey.innerHTML = KEYS_LIST.map((k) => `<option value="${k}">${k}</option>`).join('') +
    KEYS_LIST.map((k) => `<option value="${k}m">${k}m</option>`).join('');

  audio.updateSettings(state.settings);
  applyVisualSettings();
  applyRolePreset('md', false);
  selectSong(state.activeSongId, { preserveSetlist: true });
  renderLibrary();
  renderSetlists();
  populateVoices();
  wireEvents();

  // Load any custom recorded MD audio clips stored in IndexedDB
  try {
    const rawClips = await loadAllCueClips();
    await audio.loadCustomClipMap(rawClips);
  } catch {}
  renderCueRecorderList();

  // Register offline Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

// ==================== ROLE PRESETS & COLLAPSIBLE PANELS ====================
function applyRolePreset(role, notify = true) {
  state.activeRole = role;
  document.querySelectorAll('.role-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.role === role);
  });

  if (role === 'singer') {
    state.panelShow.chords = false;
    state.panelShow.lyrics = true;
    state.panelShow.beatBar = false;
    state.panelShow.mdDock = false;
    state.panelShow.cuePads = false;
    state.panelShow.sectionStrip = false;
  } else if (role === 'player') {
    state.panelShow.chords = true;
    state.panelShow.lyrics = true;
    state.panelShow.beatBar = true;
    state.panelShow.mdDock = false;
    state.panelShow.cuePads = false;
    state.panelShow.sectionStrip = true;
  } else if (role === 'chords') {
    state.panelShow.chords = true;
    state.panelShow.lyrics = false;
    state.panelShow.beatBar = true;
    state.panelShow.mdDock = false;
    state.panelShow.cuePads = false;
    state.panelShow.sectionStrip = true;
  } else {
    // Full Music Director (MD) view
    state.panelShow.chords = true;
    state.panelShow.lyrics = true;
    state.panelShow.beatBar = true;
    state.panelShow.mdDock = true;
    state.panelShow.cuePads = true;
    state.panelShow.sectionStrip = true;
  }

  syncPanelVisibility();
  if (notify) {
    const labels = {
      singer: 'Singer view — lyrics only',
      player: 'Player view — lyrics, chords & beat bar',
      chords: 'Chords-only compact view',
      md: 'Full MD view — metronome & voice cues'
    };
    showToast(labels[role] || 'View updated');
  }
}

function syncPanelVisibility() {
  document.body.classList.toggle('mode-singer', state.activeRole === 'singer');
  document.body.classList.toggle('hide-chords', !state.panelShow.chords);
  document.body.classList.toggle('hide-lyrics', !state.panelShow.lyrics);
  document.body.classList.toggle('hide-md-dock', !state.panelShow.mdDock);

  $('togChords').classList.toggle('on', state.panelShow.chords);
  $('togLyrics').classList.toggle('on', state.panelShow.lyrics);
  $('togBeatBar').classList.toggle('on', state.panelShow.beatBar);
  $('togMdDock').classList.toggle('on', state.panelShow.mdDock);

  $('beatBarPanel').classList.toggle('hidden', !state.panelShow.beatBar);
  $('mdDock').classList.toggle('hidden', !state.panelShow.mdDock);
  $('sectionJumpStrip').classList.toggle('hidden', !state.panelShow.sectionStrip);
  $('cuePadsGrid').classList.toggle('hidden', !state.panelShow.cuePads);
  $('btnToggleCuePads').classList.toggle('on', state.panelShow.cuePads);
  $('btnToggleCuePads').textContent = state.panelShow.cuePads ? 'Pads ▾' : 'Pads ▸';

  // Hide key & notation toggles in strict singer-only mode for clutter-free screen
  const hideMusicalMeta = !state.panelShow.chords;
  $('keyControl').classList.toggle('hidden', hideMusicalMeta);
  $('notationControl').classList.toggle('hidden', hideMusicalMeta);
}

function toggleZenMode(force) {
  const next = typeof force === 'boolean' ? force : !document.body.classList.contains('zen-mode');
  document.body.classList.toggle('zen-mode', next);
  $('togHeader').classList.toggle('on', next);
  $('btnRestoreChrome').classList.toggle('hidden', !next);
}

// ==================== VISUAL SETTINGS ====================
function applyVisualSettings() {
  document.body.classList.toggle('oled-black', Boolean(state.settings.oledBlack));
  ['amber', 'cyan', 'emerald', 'rose', 'white'].forEach((c) => {
    document.body.classList.toggle(`chord-${c}`, state.settings.chordColor === c);
  });
  document.documentElement.style.setProperty('--stage-font-size', `${state.settings.fontSize}px`);

  document.querySelectorAll('#notationControl .seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.notation === state.settings.notation);
  });

  $('btnToggleCountIn').classList.toggle('on', Boolean(state.settings.countIn));
  $('btnToggleAutoCue').classList.toggle('on', Boolean(state.settings.autoCues));
  $('btnToggleVoice').classList.toggle('on', Boolean(state.settings.cueEnabled));
}

// ==================== VIEW SWITCHING ====================
function switchView(viewName) {
  state.activeView = viewName;
  document.querySelectorAll('.nav-tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.view === viewName);
  });
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  $(`view-${viewName}`).classList.add('active');

  if (viewName === 'library') renderLibrary();
  if (viewName === 'setlists') renderSetlists();
  if (viewName === 'editor') loadSongIntoEditor(getActiveSong());
  if (viewName === 'stage') renderStage();
}

// ==================== SONG SELECTION & STAGE RENDER ====================
function selectSong(songId, { keyOverride = '', preserveSetlist = false } = {}) {
  const song = state.songs.find((s) => s.id === songId) || state.songs[0];
  if (!song) return;

  if (audio.isPlaying) audio.stop();

  state.activeSongId = song.id;
  saveActiveSongId(song.id);

  if (!preserveSetlist) {
    state.activeSetlistId = null;
    saveActiveSetlistId(null);
  }

  state.activeKey = keyOverride || song.key || 'C';
  state.parsedSections = parseSongContent(song.content);
  state.activeSectionIdx = 0;

  audio.setSongParams({
    bpm: song.bpm,
    timeSig: song.timeSig,
    sections: state.parsedSections
  });

  renderStage();
  renderBeatDots(song.timeSig, 0);
  $('barCounter').textContent = 'BAR --';
  $('cueBanner').textContent = 'READY';
  $('cueBanner').className = 'cue-banner';
  $('stageScrollArea').scrollTop = 0;
}

function renderStage() {
  const song = getActiveSong();
  if (!song) return;

  const numStr = formatSongNumber(song.number);
  $('headerSongNum').textContent = numStr;
  $('stageSongNum').textContent = `#${numStr}`;
  $('stageSongTitle').textContent = song.nativeTitle ? `${song.title} — ${song.nativeTitle}` : song.title;
  $('stageLangBadge').textContent = song.language || 'English';
  $('stageSongArtist').textContent = song.artist || 'Christian Worship Chart';
  $('stageKeyVal').textContent = state.activeKey || song.key;
  $('bpmVal').textContent = song.bpm || 120;
  $('timeSigVal').textContent = song.timeSig || '4/4';

  const capoBadge = $('stageCapoBadge');
  if (song.capo && Number(song.capo) > 0) {
    capoBadge.textContent = `Capo ${song.capo}`;
    capoBadge.classList.remove('hidden');
  } else {
    capoBadge.classList.add('hidden');
  }

  // Setlist navigation pills
  const activeSet = getActiveSetlist();
  const prevBtn = $('btnPrevSetSong');
  const nextBtn = $('btnNextSetSong');
  const setBadge = $('stageSetlistBadge');
  if (activeSet && activeSet.items.length > 0) {
    const idx = activeSet.items.findIndex((it) => it.songId === song.id);
    if (idx !== -1) {
      prevBtn.classList.remove('hidden');
      nextBtn.classList.remove('hidden');
      prevBtn.disabled = idx === 0;
      nextBtn.disabled = idx === activeSet.items.length - 1;
      setBadge.textContent = `${activeSet.name} • ${idx + 1}/${activeSet.items.length}`;
      setBadge.classList.remove('hidden');
    } else {
      prevBtn.classList.add('hidden');
      nextBtn.classList.add('hidden');
      setBadge.classList.add('hidden');
    }
  } else {
    prevBtn.classList.add('hidden');
    nextBtn.classList.add('hidden');
    setBadge.classList.add('hidden');
  }

  // Section jump pills
  const strip = $('sectionJumpStrip');
  strip.innerHTML = state.parsedSections.map((sec, idx) => `
    <button class="sec-pill ${idx === state.activeSectionIdx ? 'active' : ''}" data-sec-idx="${idx}">
      ${escapeHtml(sec.title)}${sec.bars ? `<span class="bars-mini">${sec.bars}b</span>` : ''}
    </button>
  `).join('');

  strip.querySelectorAll('.sec-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      const idx = parseInt(pill.dataset.secIdx, 10);
      jumpToSection(idx);
    });
  });

  // Render main chord + lyric sheet
  const sheet = $('stageSheet');
  sheet.innerHTML = renderSectionsHTML(state.parsedSections, song.key, state.activeKey, state.settings.notation, true);

  // Wire section click & cue button
  sheet.querySelectorAll('.section-cue-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.secIdx, 10);
      const sec = state.parsedSections[idx];
      if (!sec) return;
      audio.queueManualCue(sec.cueLabel, idx);
      highlightQueuedPad(sec.cueLabel);
    });
  });

  sheet.querySelectorAll('.section-header-row').forEach((row) => {
    row.addEventListener('click', () => {
      const idx = parseInt(row.dataset.secIdx, 10);
      jumpToSection(idx);
    });
  });

  highlightActiveSection(state.activeSectionIdx, false);
}

function renderSectionsHTML(sections, baseKey, activeKey, notationMode, interactive = false) {
  return sections.map((sec, secIdx) => {
    const allChordsOnly = sec.lines.length > 0 && sec.lines.every((l) => l.type !== 'lyric' || l.isChordsOnlyLine);
    const linesHtml = sec.lines.map((line) => {
      if (line.type === 'blank') return `<div class="lyric-blank"></div>`;
      if (line.type === 'comment') return `<div class="song-comment">${escapeHtml(line.text)}</div>`;

      if (line.isChordsOnlyLine) {
        const tokens = [];
        for (const seg of line.segments) {
          if (seg.chord) {
            const fmt = formatChord(seg.chord, baseKey, activeKey, notationMode);
            tokens.push(`<span class="chords-only-token">${escapeHtml(fmt.primary)}${fmt.secondary ? `<span class="sec-num">${escapeHtml(fmt.secondary)}</span>` : ''}</span>`);
          }
          if (seg.lyric && seg.lyric.includes('|')) {
            tokens.push(`<span class="chords-only-sep">|</span>`);
          }
        }
        return `<div class="chords-only-line">${tokens.join('')}</div>`;
      }

      const segsHtml = line.segments.map((seg) => {
        let chordHtml = '';
        if (seg.chord) {
          const fmt = formatChord(seg.chord, baseKey, activeKey, notationMode);
          chordHtml = `<span class="seg-chord">${escapeHtml(fmt.primary)}${fmt.secondary ? `<span class="sec-num">${escapeHtml(fmt.secondary)}</span>` : ''}</span>`;
        } else if (line.hasChords) {
          chordHtml = `<span class="seg-chord"></span>`;
        }
        const lyricHtml = `<span class="seg-lyric">${escapeHtml(seg.lyric)}</span>`;
        return `<span class="seg">${chordHtml}${lyricHtml}</span>`;
      }).join('');

      return `<div class="chord-lyric-line">${segsHtml}</div>`;
    }).join('');

    return `
      <article class="song-section tone-${sec.tone} ${allChordsOnly ? 'chords-only-section' : ''}" data-sec-idx="${secIdx}" id="${interactive ? `stage-sec-${secIdx}` : ''}">
        <div class="section-header-row" data-sec-idx="${secIdx}">
          <span class="section-label">${escapeHtml(sec.title)}</span>
          <div class="section-meta-right">
            ${sec.bars ? `<span class="section-bars-badge">${sec.bars} bars</span>` : ''}
            ${interactive ? `<button type="button" class="section-cue-btn" data-sec-idx="${secIdx}">Cue →</button>` : ''}
          </div>
        </div>
        ${linesHtml}
      </article>
    `;
  }).join('');
}

function jumpToSection(idx) {
  if (idx < 0 || idx >= state.parsedSections.length) return;
  state.activeSectionIdx = idx;
  if (audio.isPlaying) {
    audio.setActiveSection(idx);
  }
  highlightActiveSection(idx, true);
}

function highlightActiveSection(idx, scrollIntoView = false) {
  document.querySelectorAll('#stageSheet .song-section').forEach((el) => {
    el.classList.toggle('active-section', parseInt(el.dataset.secIdx, 10) === idx);
  });
  document.querySelectorAll('#sectionJumpStrip .sec-pill').forEach((el) => {
    el.classList.toggle('active', parseInt(el.dataset.secIdx, 10) === idx);
  });
  if (scrollIntoView) {
    const target = document.getElementById(`stage-sec-${idx}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
}

function highlightQueuedPad(label) {
  document.querySelectorAll('.cue-pad').forEach((pad) => {
    pad.classList.toggle('queued', label && (pad.dataset.cue || '').toLowerCase() === label.toLowerCase());
  });
}

// ==================== METRONOME VISUAL CALLBACKS ====================
function renderBeatDots(timeSig, activeBeat = 0) {
  const num = parseInt(String(timeSig || '4/4').split('/')[0], 10) || 4;
  const container = $('beatDots');
  container.innerHTML = Array.from({ length: num }, (_, i) => {
    const beatNum = i + 1;
    const active = beatNum === activeBeat;
    const downbeat = beatNum === 1;
    return `<span class="beat-dot ${active ? 'active' : ''} ${downbeat ? 'downbeat' : ''}">${beatNum}</span>`;
  }).join('');
}

function handleBeat({ beat, beatsPerBar, bar, sectionBars, inCountIn }) {
  const container = $('beatDots');
  if (container.children.length !== beatsPerBar) {
    renderBeatDots(`${beatsPerBar}/4`, beat);
  } else {
    Array.from(container.children).forEach((dot, i) => {
      const isActive = i + 1 === beat;
      dot.classList.toggle('active', isActive);
      dot.classList.toggle('downbeat', isActive && i === 0);
    });
  }

  if (inCountIn) {
    $('barCounter').textContent = 'COUNT IN';
  } else {
    $('barCounter').textContent = sectionBars > 0 ? `BAR ${bar}/${sectionBars}` : `BAR ${bar}`;
  }
}

function handleCueBanner({ type, text }) {
  const el = $('cueBanner');
  el.textContent = text || 'READY';
  el.className = 'cue-banner';
  if (type === 'queued') el.classList.add('queued');
  if (type === 'active') el.classList.add('active');
}

function handleSectionChange(idx) {
  state.activeSectionIdx = idx;
  highlightActiveSection(idx, true);
  highlightQueuedPad('');
}

function handleAudioState({ isPlaying }) {
  const btn = $('btnPlayToggle');
  btn.classList.toggle('playing', isPlaying);
  $('playIcon').textContent = isPlaying ? '■' : '▶';
  $('playLabel').textContent = isPlaying ? 'STOP' : 'START';
  if (!isPlaying) {
    highlightQueuedPad('');
    renderBeatDots(getActiveSong()?.timeSig || '4/4', 0);
  }
}

// ==================== AUTO-SCROLL ====================
function toggleAutoScroll(force) {
  const next = typeof force === 'boolean' ? force : !state.settings.autoScroll;
  state.settings.autoScroll = next;
  $('btnAutoScroll').classList.toggle('on', next);
  $('scrollSpeedRange').classList.toggle('hidden', !next);

  clearInterval(state.autoScrollTimer);
  state.autoScrollTimer = null;

  if (next) {
    const area = $('stageScrollArea');
    state.autoScrollTimer = setInterval(() => {
      if (state.activeView !== 'stage') return;
      area.scrollTop += (state.settings.autoScrollSpeed || 28) / 20;
    }, 50);
  }
}

// ==================== LIBRARY VIEW ====================
function renderLibrary() {
  const query = ($('librarySearch').value || '').trim().toLowerCase();
  const sortBy = $('librarySort').value || 'number';
  const langFilter = state.activeLangFilter || 'All';

  document.querySelectorAll('#languageFilterBar .lang-pill-btn').forEach((btn) => {
    const isAll = btn.dataset.lang === 'All';
    const count = isAll
      ? state.songs.length
      : state.songs.filter((s) => (s.language || 'English') === btn.dataset.lang).length;
    btn.textContent = `${btn.dataset.lang} (${count})`;
    btn.classList.toggle('active', btn.dataset.lang === langFilter);
  });

  let list = state.songs.filter((s) => {
    if (langFilter !== 'All' && (s.language || 'English') !== langFilter) return false;
    if (!query) return true;
    const numStr = formatSongNumber(s.number);
    return (
      String(s.number).includes(query) ||
      numStr.includes(query) ||
      (s.title || '').toLowerCase().includes(query) ||
      (s.nativeTitle || '').toLowerCase().includes(query) ||
      (s.language || '').toLowerCase().includes(query) ||
      (s.artist || '').toLowerCase().includes(query) ||
      (s.key || '').toLowerCase().includes(query) ||
      (s.tags || []).some((t) => t.toLowerCase().includes(query))
    );
  });

  list.sort((a, b) => {
    if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '');
    if (sortBy === 'language') {
      const cmp = (a.language || '').localeCompare(b.language || '');
      return cmp !== 0 ? cmp : (a.number || 0) - (b.number || 0);
    }
    if (sortBy === 'key') return (a.key || '').localeCompare(b.key || '');
    if (sortBy === 'bpm') return (a.bpm || 0) - (b.bpm || 0);
    return (a.number || 0) - (b.number || 0);
  });

  const container = $('libraryList');
  if (list.length === 0) {
    container.innerHTML = `<div class="muted">No songs match "${escapeHtml(query)}" in ${escapeHtml(langFilter)}.</div>`;
    return;
  }

  const totalMatches = list.length;
  const visibleList = list.slice(0, state.libraryVisibleLimit || 60);

  container.innerHTML = visibleList.map((s) => {
    const sections = parseSongContent(s.content);
    const totalBars = getSongTotalBars(sections);
    return `
      <div class="song-card ${s.id === state.activeSongId ? 'active' : ''}" data-song-id="${s.id}">
        <div class="song-card-top">
          <div>
            <div class="song-card-title"><span class="song-badge">#${formatSongNumber(s.number)}</span> ${escapeHtml(s.title)}</div>
            ${s.nativeTitle ? `<div class="song-card-artist" style="color:var(--text); opacity:0.86; margin-top:2px;">${escapeHtml(s.nativeTitle)}</div>` : ''}
            <div class="song-card-artist">${escapeHtml(s.artist || 'Christian Worship Chart')}</div>
          </div>
        </div>
        <div class="song-card-meta">
          <span class="tag-pill lang">${escapeHtml(s.language || 'English')}</span>
          <span class="tag-pill key">Key ${escapeHtml(s.key)}</span>
          <span class="tag-pill bpm">${s.bpm} BPM • ${escapeHtml(s.timeSig || '4/4')}</span>
          ${totalBars ? `<span class="tag-pill">${totalBars} bars</span>` : ''}
        </div>
      </div>
    `;
  }).join('') + (totalMatches > visibleList.length
    ? `<button id="btnLoadMoreSongs" class="secondary-btn" style="grid-column:1/-1; height:44px;">Show more songs (${visibleList.length} of ${totalMatches})</button>`
    : '');

  const loadMoreBtn = $('btnLoadMoreSongs');
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', () => {
      state.libraryVisibleLimit += 60;
      renderLibrary();
    });
  }

  container.querySelectorAll('.song-card').forEach((card) => {
    card.addEventListener('click', () => {
      selectSong(card.dataset.songId);
      switchView('stage');
    });
  });
}

// ==================== SETLISTS VIEW ====================
function renderSetlists() {
  const sidebar = $('setlistsSidebar');
  const detail = $('setlistDetail');

  if (state.setlists.length === 0) {
    sidebar.innerHTML = `<p class="muted">No setlists yet. Tap "+ New Setlist".</p>`;
    detail.innerHTML = '';
    return;
  }

  if (!state.selectedSetlistId || !state.setlists.some((s) => s.id === state.selectedSetlistId)) {
    state.selectedSetlistId = state.setlists[0].id;
  }

  sidebar.innerHTML = state.setlists.map((sl) => `
    <div class="setlist-item-card ${sl.id === state.selectedSetlistId ? 'active' : ''}" data-id="${sl.id}">
      <strong>${escapeHtml(sl.name)}</strong>
      <div class="muted small">${sl.items.length} song${sl.items.length === 1 ? '' : 's'}</div>
    </div>
  `).join('');

  sidebar.querySelectorAll('.setlist-item-card').forEach((card) => {
    card.addEventListener('click', () => {
      state.selectedSetlistId = card.dataset.id;
      renderSetlists();
    });
  });

  const sl = state.setlists.find((x) => x.id === state.selectedSetlistId);
  if (!sl) return;

  const songOptions = state.songs
    .slice()
    .sort((a, b) => (a.number || 0) - (b.number || 0))
    .map((s) => `<option value="${s.id}">#${formatSongNumber(s.number)} — ${escapeHtml(s.title)} (${escapeHtml(s.key)})</option>`)
    .join('');

  detail.innerHTML = `
    <div class="panel-header" style="padding:0 0 12px;">
      <div>
        <h3 style="margin:0;">${escapeHtml(sl.name)}</h3>
        <p class="muted small">${sl.items.length} songs ready for stage</p>
      </div>
      <div class="panel-actions">
        <button id="btnLaunchSetlist" class="primary-btn">▶ Launch Stage</button>
        <button id="btnRenameSetlist" class="secondary-btn">Rename</button>
        <button id="btnDeleteSetlist" class="danger-btn">Delete</button>
      </div>
    </div>

    <div id="setlistRows">
      ${sl.items.map((item, idx) => {
        const song = state.songs.find((s) => s.id === item.songId);
        if (!song) return '';
        const effKey = item.keyOverride || song.key;
        return `
          <div class="setlist-row">
            <div class="setlist-row-left" data-launch-idx="${idx}">
              <span class="setlist-order">${idx + 1}.</span>
              <div>
                <strong>#${formatSongNumber(song.number)} ${escapeHtml(song.title)}</strong>
                <div class="muted small">${song.bpm} BPM • ${escapeHtml(song.timeSig)}</div>
              </div>
            </div>
            <div class="setlist-row-actions">
              <select class="select-input set-key-select" data-idx="${idx}" title="Key override for this gig">
                <option value="">Key: ${escapeHtml(song.key)} (Default)</option>
                ${KEYS_LIST.map((k) => `<option value="${k}" ${item.keyOverride === k ? 'selected' : ''}>Override: ${k}</option>`).join('')}
              </select>
              <button class="mini-btn" data-move="up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
              <button class="mini-btn" data-move="down" data-idx="${idx}" ${idx === sl.items.length - 1 ? 'disabled' : ''}>↓</button>
              <button class="mini-btn" data-remove="${idx}">✕</button>
            </div>
          </div>
        `;
      }).join('') || '<p class="muted">No songs in this setlist yet. Add one below.</p>'}
    </div>

    <div style="display:flex; gap:8px; margin-top:12px;">
      <select id="addSongToSetSelect" class="select-input" style="flex:1;">${songOptions}</select>
      <button id="btnAddSongToSet" class="secondary-btn">+ Add Song</button>
    </div>
  `;

  $('btnLaunchSetlist').addEventListener('click', () => {
    if (sl.items.length === 0) return showToast('Add a song first');
    launchSetlistSong(sl, 0);
  });

  $('btnRenameSetlist').addEventListener('click', () => {
    const name = prompt('Setlist name:', sl.name);
    if (!name || !name.trim()) return;
    sl.name = name.trim();
    saveSetlists(state.setlists);
    renderSetlists();
  });

  $('btnDeleteSetlist').addEventListener('click', () => {
    if (!confirm(`Delete setlist "${sl.name}"?`)) return;
    state.setlists = state.setlists.filter((x) => x.id !== sl.id);
    if (state.activeSetlistId === sl.id) {
      state.activeSetlistId = null;
      saveActiveSetlistId(null);
    }
    state.selectedSetlistId = state.setlists[0]?.id || null;
    saveSetlists(state.setlists);
    renderSetlists();
  });

  $('btnAddSongToSet').addEventListener('click', () => {
    const songId = $('addSongToSetSelect').value;
    if (!songId) return;
    sl.items.push({ songId, keyOverride: '' });
    saveSetlists(state.setlists);
    renderSetlists();
  });

  detail.querySelectorAll('.setlist-row-left').forEach((el) => {
    el.addEventListener('click', () => launchSetlistSong(sl, parseInt(el.dataset.launchIdx, 10)));
  });

  detail.querySelectorAll('.set-key-select').forEach((sel) => {
    sel.addEventListener('change', () => {
      sl.items[parseInt(sel.dataset.idx, 10)].keyOverride = sel.value;
      saveSetlists(state.setlists);
    });
  });

  detail.querySelectorAll('[data-move]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.idx, 10);
      const dir = btn.dataset.move === 'up' ? -1 : 1;
      const target = idx + dir;
      if (target < 0 || target >= sl.items.length) return;
      [sl.items[idx], sl.items[target]] = [sl.items[target], sl.items[idx]];
      saveSetlists(state.setlists);
      renderSetlists();
    });
  });

  detail.querySelectorAll('[data-remove]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sl.items.splice(parseInt(btn.dataset.remove, 10), 1);
      saveSetlists(state.setlists);
      renderSetlists();
    });
  });
}

function launchSetlistSong(setlist, index) {
  const item = setlist.items[index];
  if (!item) return;
  state.activeSetlistId = setlist.id;
  saveActiveSetlistId(setlist.id);
  selectSong(item.songId, { keyOverride: item.keyOverride || '', preserveSetlist: true });
  switchView('stage');
}

// ==================== EDITOR VIEW ====================
let editingSongId = null;

function loadSongIntoEditor(song, isNew = false) {
  if (!song) return;
  editingSongId = isNew ? null : song.id;
  $('editorHeading').textContent = isNew ? 'New Song' : `Edit Song #${formatSongNumber(song.number)}`;
  $('edNumber').value = song.number ?? nextSongNumber();
  $('edTitle').value = song.title || '';
  $('edLanguage').value = song.language || 'English';
  $('edNativeTitle').value = song.nativeTitle || '';
  $('edArtist').value = song.artist || '';
  $('edKey').value = song.key || 'C';
  $('edCapo').value = song.capo || 0;
  $('edBpm').value = song.bpm || 120;
  $('edTimeSig').value = song.timeSig || '4/4';
  $('edTags').value = (song.tags || []).join(', ');
  $('edContent').value = song.content || '';
  updateEditorPreview();
}

function nextSongNumber() {
  return state.songs.reduce((max, s) => Math.max(max, Number(s.number) || 0), 0) + 1;
}

function updateEditorPreview() {
  const key = $('edKey').value || 'C';
  const sections = parseSongContent($('edContent').value);
  $('edPreview').innerHTML = renderSectionsHTML(sections, key, key, 'both', false);
}

function saveEditorSong() {
  const title = $('edTitle').value.trim() || 'Untitled Song';
  const payload = {
    id: editingSongId || `song-${Date.now()}`,
    number: Math.max(1, parseInt($('edNumber').value, 10) || nextSongNumber()),
    title,
    language: $('edLanguage').value || 'English',
    nativeTitle: $('edNativeTitle').value.trim(),
    artist: $('edArtist').value.trim(),
    key: $('edKey').value || 'C',
    capo: Math.max(0, parseInt($('edCapo').value, 10) || 0),
    bpm: Math.max(40, Math.min(240, parseInt($('edBpm').value, 10) || 120)),
    timeSig: $('edTimeSig').value || '4/4',
    tags: $('edTags').value.split(',').map((t) => t.trim()).filter(Boolean),
    content: $('edContent').value
  };

  if (editingSongId) {
    const idx = state.songs.findIndex((s) => s.id === editingSongId);
    if (idx !== -1) state.songs[idx] = payload;
  } else {
    state.songs.push(payload);
  }

  saveSongs(state.songs);
  selectSong(payload.id, { preserveSetlist: true });
  switchView('stage');
  showToast(`Saved #${formatSongNumber(payload.number)} ${title}`);
}

// ==================== SETTINGS & CUSTOM AUDIO CUE RECORDER ====================
function populateVoices() {
  const sel = $('setCueVoice');
  if (!('speechSynthesis' in window)) {
    sel.innerHTML = `<option value="">Browser speech unavailable</option>`;
    return;
  }
  const voices = window.speechSynthesis.getVoices();
  sel.innerHTML = `<option value="">Default Device Voice</option>` +
    voices.map((v) => `<option value="${escapeHtml(v.name)}" ${state.settings.cueVoice === v.name ? 'selected' : ''}>${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`).join('');
}

if ('speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = populateVoices;
}

function openSettingsModal() {
  $('setChordColor').value = state.settings.chordColor;
  $('setOledBlack').checked = Boolean(state.settings.oledBlack);
  $('setKeepAwake').checked = Boolean(state.settings.keepAwake);
  $('setClickSound').value = state.settings.clickSound;
  $('setClickVol').value = state.settings.clickVolume;
  $('setPan').value = String(state.settings.pan ?? 0);
  $('setCuePattern').value = state.settings.cuePattern || 'count-first';
  $('setCueRate').value = state.settings.cueRate ?? 1.25;
  $('setCueVol').value = state.settings.cueVolume ?? 1.0;
  populateVoices();
  renderCueRecorderList();
  $('settingsModal').classList.remove('hidden');
}

function renderCueRecorderList() {
  const container = $('cueRecorderList');
  if (!container) return;
  const quickWords = ['3', '2', '1', 'Intro', 'Verse', 'Pre-Chorus', 'Chorus', 'Bridge', 'Tag', 'Repeat', 'Hold', 'Outro', 'All Out'];
  container.innerHTML = quickWords.map((word) => {
    const has = audio.hasCustomClip(word);
    const isRec = state.recordingWord === word;
    return `
      <div class="cue-rec-item">
        <div>
          <span class="cue-rec-label">${escapeHtml(word)}</span>
          ${has ? `<span class="cue-rec-status">● Custom clip saved</span>` : `<span class="muted small">Speech fallback</span>`}
        </div>
        <div class="cue-rec-btns">
          <button class="mini-btn ${isRec ? 'recording' : ''}" data-rec="${escapeHtml(word)}">${isRec ? 'Stop' : 'Rec'}</button>
          <button class="mini-btn" data-upload="${escapeHtml(word)}">↑</button>
          ${has ? `<button class="mini-btn" data-delclip="${escapeHtml(word)}">✕</button>` : ''}
        </div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('[data-rec]').forEach((btn) => {
    btn.addEventListener('click', () => toggleRecordCueClip(btn.dataset.rec));
  });
  container.querySelectorAll('[data-upload]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.pendingUploadCueWord = btn.dataset.upload;
      $('cueClipFileInput').click();
    });
  });
  container.querySelectorAll('[data-delclip]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const w = btn.dataset.delclip;
      audio.removeCustomClip(w);
      await deleteCueClip(w).catch(() => {});
      renderCueRecorderList();
      showToast(`Removed custom clip for "${w}"`);
    });
  });
}

async function toggleRecordCueClip(word) {
  if (state.mediaRecorder && state.mediaRecorder.state === 'recording') {
    state.mediaRecorder.stop();
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    return showToast('Microphone recording unavailable on this browser');
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const chunks = [];
    const mr = new MediaRecorder(stream);
    state.mediaRecorder = mr;
    state.recordingWord = word;
    renderCueRecorderList();

    mr.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    mr.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
      const buf = await blob.arrayBuffer();
      try {
        await audio.setCustomClip(word, buf);
        await saveCueClip(word, buf);
        showToast(`Saved custom clip: "${word}"`);
      } catch {
        showToast('Could not decode audio clip');
      }
      state.mediaRecorder = null;
      state.recordingWord = null;
      renderCueRecorderList();
    };
    mr.start();
    showToast(`Recording "${word}" — tap Stop when done`);
  } catch {
    showToast('Microphone permission denied');
  }
}

// ==================== NUMERIC SONG # QUICK-JUMP ====================
function openJumpModal() {
  state.jumpInput = '';
  updateJumpDisplay();
  $('jumpModal').classList.remove('hidden');
}

function updateJumpDisplay() {
  $('jumpDisplay').textContent = state.jumpInput || '_';
  if (!state.jumpInput) {
    $('jumpMatchHint').textContent = 'Enter song number';
    return;
  }
  const n = parseInt(state.jumpInput, 10);
  const found = state.songs.find((s) => Number(s.number) === n);
  $('jumpMatchHint').textContent = found ? `#${formatSongNumber(found.number)} — ${found.title}` : `No song #${n}`;
}

function executeJump() {
  const n = parseInt(state.jumpInput, 10);
  const found = state.songs.find((s) => Number(s.number) === n);
  if (!found) {
    showToast(`Song #${state.jumpInput} not found`);
    return;
  }
  $('jumpModal').classList.add('hidden');
  selectSong(found.id);
  switchView('stage');
  showToast(`Loaded #${formatSongNumber(found.number)} ${found.title}`);
}

// ==================== FILE IMPORT / EXPORT ====================
function downloadTextFile(filename, content, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function handleImportFiles(fileList) {
  let added = 0;
  const fallbackLang = state.activeLangFilter && state.activeLangFilter !== 'All' ? state.activeLangFilter : 'English';
  for (const file of fileList) {
    const text = await file.text();
    const lowerName = file.name.toLowerCase();
    if (lowerName.endsWith('.json')) {
      try {
        const data = JSON.parse(text);
        const importedSongs = Array.isArray(data) ? data : (data.songs || []);
        if (Array.isArray(importedSongs)) {
          for (const s of importedSongs) {
            if (s && s.title && s.content) {
              state.songs.push({
                ...s,
                language: s.language || fallbackLang,
                id: `song-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
              });
              added++;
            }
          }
        }
        if (data.setlists && Array.isArray(data.setlists)) {
          state.setlists.push(...data.setlists);
          saveSetlists(state.setlists);
        }
      } catch {
        showToast(`Invalid JSON: ${file.name}`);
      }
    } else if (lowerName.endsWith('.xml') || /<song[\s>]/i.test(text)) {
      const song = parseOpenSongXml(text, nextSongNumber(), fallbackLang);
      if (song.title === 'Imported OpenSong') {
        song.title = file.name.replace(/\.xml$/i, '');
      }
      state.songs.push(song);
      added++;
    } else if (lowerName.endsWith('.cho') || lowerName.endsWith('.pro') || lowerName.endsWith('.chordpro')) {
      const song = parseChordProImport(text, nextSongNumber());
      song.language = song.language || fallbackLang;
      if (!song.title || song.title === 'Imported Song') {
        song.title = file.name.replace(/\.(cho|pro|chordpro)$/i, '');
      }
      state.songs.push(song);
      added++;
    } else {
      // Plain .txt — supports chords-above-lyrics auto-conversion!
      const song = parseSmartPastedSong(text, {
        fallbackNumber: nextSongNumber(),
        defaultLanguage: fallbackLang,
        defaultTitle: file.name.replace(/\.txt$/i, '')
      });
      state.songs.push(song);
      added++;
    }
  }
  if (added > 0) {
    saveSongs(state.songs);
    renderLibrary();
    showToast(`Imported ${added} song${added === 1 ? '' : 's'}`);
  }
}

// ==================== EVENT WIRING ====================
function wireEvents() {
  // Navigation tabs
  document.querySelectorAll('.nav-tab').forEach((tab) => {
    tab.addEventListener('click', () => switchView(tab.dataset.view));
  });

  $('btnBrand').addEventListener('click', () => switchView('stage'));
  $('btnQuickJump').addEventListener('click', openJumpModal);
  $('btnSettings').addEventListener('click', openSettingsModal);

  // Fullscreen
  $('btnFullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  // Role presets
  document.querySelectorAll('.role-btn').forEach((btn) => {
    btn.addEventListener('click', () => applyRolePreset(btn.dataset.role, true));
  });

  // Individual collapsible toggles
  $('togChords').addEventListener('click', () => {
    state.panelShow.chords = !state.panelShow.chords;
    syncPanelVisibility();
  });
  $('togLyrics').addEventListener('click', () => {
    state.panelShow.lyrics = !state.panelShow.lyrics;
    syncPanelVisibility();
  });
  $('togBeatBar').addEventListener('click', () => {
    state.panelShow.beatBar = !state.panelShow.beatBar;
    syncPanelVisibility();
  });
  $('togMdDock').addEventListener('click', () => {
    state.panelShow.mdDock = !state.panelShow.mdDock;
    syncPanelVisibility();
  });
  $('togHeader').addEventListener('click', () => toggleZenMode());
  $('btnRestoreChrome').addEventListener('click', () => toggleZenMode(false));

  // Setlist Prev / Next
  $('btnPrevSetSong').addEventListener('click', () => {
    const sl = getActiveSetlist();
    if (!sl) return;
    const idx = sl.items.findIndex((it) => it.songId === state.activeSongId);
    if (idx > 0) launchSetlistSong(sl, idx - 1);
  });
  $('btnNextSetSong').addEventListener('click', () => {
    const sl = getActiveSetlist();
    if (!sl) return;
    const idx = sl.items.findIndex((it) => it.songId === state.activeSongId);
    if (idx !== -1 && idx + 1 < sl.items.length) launchSetlistSong(sl, idx + 1);
  });

  // Key transpose
  $('btnKeyDown').addEventListener('click', () => {
    const song = getActiveSong();
    if (!song) return;
    state.activeKey = getTransposedKey(state.activeKey || song.key, -1);
    renderStage();
  });
  $('btnKeyUp').addEventListener('click', () => {
    const song = getActiveSong();
    if (!song) return;
    state.activeKey = getTransposedKey(state.activeKey || song.key, 1);
    renderStage();
  });
  $('btnKeyDisplay').addEventListener('click', () => {
    const song = getActiveSong();
    if (!song) return;
    state.activeKey = song.key;
    renderStage();
    showToast(`Reset to original key ${song.key}`);
  });

  // Notation mode (ABC / 123 / Both)
  document.querySelectorAll('#notationControl .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.settings.notation = btn.dataset.notation;
      saveSettings(state.settings);
      applyVisualSettings();
      renderStage();
    });
  });

  // Font size
  $('btnFontDown').addEventListener('click', () => {
    state.settings.fontSize = Math.max(14, state.settings.fontSize - 2);
    saveSettings(state.settings);
    applyVisualSettings();
  });
  $('btnFontUp').addEventListener('click', () => {
    state.settings.fontSize = Math.min(44, state.settings.fontSize + 2);
    saveSettings(state.settings);
    applyVisualSettings();
  });

  // Auto-scroll
  $('btnAutoScroll').addEventListener('click', () => toggleAutoScroll());
  $('scrollSpeedRange').addEventListener('input', (e) => {
    state.settings.autoScrollSpeed = Number(e.target.value);
    saveSettings(state.settings);
  });

  // Metronome & MD Dock
  $('btnPlayToggle').addEventListener('click', () => {
    audio.toggle({ startSectionIdx: state.activeSectionIdx });
  });

  $('btnBpmDown').addEventListener('click', () => updateSongBpm(-2));
  $('btnBpmUp').addEventListener('click', () => updateSongBpm(2));

  $('btnTapTempo').addEventListener('click', () => {
    const now = performance.now();
    if (state.tapTimes.length > 0 && now - state.tapTimes[state.tapTimes.length - 1] > 2000) {
      state.tapTimes = [];
    }
    state.tapTimes.push(now);
    if (state.tapTimes.length >= 2) {
      const diffs = [];
      for (let i = 1; i < state.tapTimes.length; i++) {
        diffs.push(state.tapTimes[i] - state.tapTimes[i - 1]);
      }
      const avg = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      const newBpm = Math.max(40, Math.min(240, Math.round(60000 / avg)));
      setSongBpm(newBpm);
    }
    if (state.tapTimes.length > 6) state.tapTimes.shift();
  });

  $('btnToggleCountIn').addEventListener('click', () => {
    state.settings.countIn = !state.settings.countIn;
    saveSettings(state.settings);
    audio.updateSettings(state.settings);
    applyVisualSettings();
  });

  $('btnToggleAutoCue').addEventListener('click', () => {
    state.settings.autoCues = !state.settings.autoCues;
    saveSettings(state.settings);
    audio.updateSettings(state.settings);
    applyVisualSettings();
  });

  $('btnToggleVoice').addEventListener('click', () => {
    state.settings.cueEnabled = !state.settings.cueEnabled;
    saveSettings(state.settings);
    audio.updateSettings(state.settings);
    applyVisualSettings();
  });

  $('btnToggleCuePads').addEventListener('click', () => {
    state.panelShow.cuePads = !state.panelShow.cuePads;
    syncPanelVisibility();
  });

  // Manual MD Cue Pads
  document.querySelectorAll('.cue-pad[data-cue]').forEach((pad) => {
    pad.addEventListener('click', () => {
      const cueLabel = pad.dataset.cue;
      audio.queueManualCue(cueLabel);
      highlightQueuedPad(cueLabel);
    });
  });

  $('btnCancelCue').addEventListener('click', () => {
    audio.clearQueuedCue();
    highlightQueuedPad('');
  });

  // Library actions
  $('librarySearch').addEventListener('input', () => {
    state.libraryVisibleLimit = 60;
    renderLibrary();
  });
  $('librarySort').addEventListener('change', renderLibrary);
  document.querySelectorAll('#languageFilterBar .lang-pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeLangFilter = btn.dataset.lang;
      state.libraryVisibleLimit = 60;
      renderLibrary();
    });
  });

  $('btnPasteImport').addEventListener('click', () => {
    const preLang = state.activeLangFilter && state.activeLangFilter !== 'All' ? state.activeLangFilter : 'English';
    $('bulkLanguage').value = preLang;
    $('bulkImportModal').classList.remove('hidden');
  });

  $('btnRunBulkImport').addEventListener('click', () => {
    const raw = $('bulkPasteText').value.trim();
    if (!raw) return showToast('Paste one or more songs first');
    const defaultLang = $('bulkLanguage').value || 'English';
    const defaultKey = $('bulkDefaultKey').value.trim();
    const blocks = raw.split(/\n\s*={3,}\s*\n/).map((b) => b.trim()).filter(Boolean);

    let added = 0;
    for (const block of blocks) {
      const song = parseSmartPastedSong(block, {
        fallbackNumber: nextSongNumber(),
        defaultLanguage: defaultLang,
        defaultKey
      });
      state.songs.push(song);
      added++;
    }
    if (added > 0) {
      saveSongs(state.songs);
      $('bulkPasteText').value = '';
      $('bulkImportModal').classList.add('hidden');
      renderLibrary();
      showToast(`Converted & added ${added} song${added === 1 ? '' : 's'}`);
    }
  });

  $('btnNewSong').addEventListener('click', () => {
    const defaultLang = state.activeLangFilter && state.activeLangFilter !== 'All' ? state.activeLangFilter : 'English';
    loadSongIntoEditor({
      number: nextSongNumber(),
      title: '',
      language: defaultLang,
      nativeTitle: '',
      artist: '',
      key: 'G',
      capo: 0,
      bpm: 88,
      timeSig: '4/4',
      tags: [defaultLang.toLowerCase(), 'worship'],
      content: `{section: Intro | bars: 4}\n[G] . . . | [C] . . . | [Em] . . . | [D] . . .\n\n{section: Verse 1 | bars: 8}\n[G]Add your first verse [C]lyrics right here\n\n{section: Chorus | bars: 8}\n[C]Add your chorus [G]with chords [D]above\n\n{section: Bridge | bars: 8}\n[Em]Bridge enters [C]after three two [G]one\n`
    }, true);
    switchView('editor');
  });

  $('btnImportFiles').addEventListener('click', () => $('fileImportInput').click());
  $('fileImportInput').addEventListener('change', async (e) => {
    if (e.target.files?.length) await handleImportFiles(e.target.files);
    e.target.value = '';
  });

  $('btnExportLibrary').addEventListener('click', () => {
    const payload = JSON.stringify({ songs: state.songs, setlists: state.setlists }, null, 2);
    downloadTextFile('stagemd-backup.json', payload, 'application/json');
    showToast('Exported stagemd-backup.json');
  });

  // Setlists
  $('btnNewSetlist').addEventListener('click', () => {
    const name = prompt('New setlist name:', 'Weekend Live Set');
    if (!name || !name.trim()) return;
    const sl = { id: `set-${Date.now()}`, name: name.trim(), items: [] };
    state.setlists.push(sl);
    state.selectedSetlistId = sl.id;
    saveSetlists(state.setlists);
    renderSetlists();
  });

  // Editor
  $('edContent').addEventListener('input', updateEditorPreview);
  $('edKey').addEventListener('change', updateEditorPreview);
  $('btnSaveSong').addEventListener('click', saveEditorSong);

  $('btnDuplicateSong').addEventListener('click', () => {
    const song = getActiveSong();
    if (!song) return;
    const copy = {
      ...song,
      id: `song-${Date.now()}`,
      number: nextSongNumber(),
      title: `${song.title} (Copy)`
    };
    state.songs.push(copy);
    saveSongs(state.songs);
    selectSong(copy.id);
    loadSongIntoEditor(copy);
    showToast('Song duplicated');
  });

  $('btnDeleteSong').addEventListener('click', () => {
    if (state.songs.length <= 1) return showToast('Keep at least one song');
    const song = getActiveSong();
    if (!song || !confirm(`Delete "#${formatSongNumber(song.number)} ${song.title}"?`)) return;
    state.songs = state.songs.filter((s) => s.id !== song.id);
    saveSongs(state.songs);
    selectSong(state.songs[0].id);
    switchView('library');
    showToast('Song deleted');
  });

  $('btnExportSongCho').addEventListener('click', () => {
    const song = getActiveSong();
    if (!song) return;
    const safeName = song.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'song';
    downloadTextFile(`${safeName}.cho`, exportSongAsChordPro(song), 'text/plain');
    showToast(`Exported ${safeName}.cho`);
  });

  document.querySelectorAll('.insert-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ta = $('edContent');
      const ins = btn.dataset.insert;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      ta.value = ta.value.slice(0, start) + ins + ta.value.slice(end);
      ta.focus();
      const cursor = ins === '[ ]' ? start + 1 : start + ins.length;
      ta.setSelectionRange(cursor, cursor);
      updateEditorPreview();
    });
  });

  // Modals close
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => $(btn.dataset.close).classList.add('hidden'));
  });
  document.querySelectorAll('.modal').forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  });

  // Numeric quick-jump keypad
  document.querySelectorAll('#jumpModal .num-key').forEach((key) => {
    key.addEventListener('click', () => {
      if (key.dataset.digit !== undefined) {
        if (state.jumpInput.length < 4) state.jumpInput += key.dataset.digit;
        updateJumpDisplay();
      } else if (key.dataset.action === 'clear') {
        state.jumpInput = '';
        updateJumpDisplay();
      } else if (key.dataset.action === 'go') {
        executeJump();
      }
    });
  });

  // Settings controls
  const bindSetting = (id, key, parseFn = (v) => v) => {
    $(id).addEventListener('change', (e) => {
      state.settings[key] = parseFn(e.target.type === 'checkbox' ? e.target.checked : e.target.value);
      saveSettings(state.settings);
      audio.updateSettings(state.settings);
      applyVisualSettings();
    });
  };
  bindSetting('setChordColor', 'chordColor');
  bindSetting('setOledBlack', 'oledBlack', Boolean);
  bindSetting('setKeepAwake', 'keepAwake', Boolean);
  bindSetting('setClickSound', 'clickSound');
  bindSetting('setClickVol', 'clickVolume', Number);
  bindSetting('setPan', 'pan', Number);
  bindSetting('setCuePattern', 'cuePattern');
  bindSetting('setCueVoice', 'cueVoice');
  bindSetting('setCueRate', 'cueRate', Number);
  bindSetting('setCueVol', 'cueVolume', Number);

  $('btnTestCue').addEventListener('click', () => {
    audio.speakImmediatePreview('Bridge');
  });

  $('cueClipFileInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    const word = state.pendingUploadCueWord;
    if (file && word) {
      try {
        const buf = await file.arrayBuffer();
        await audio.setCustomClip(word, buf);
        await saveCueClip(word, buf);
        renderCueRecorderList();
        showToast(`Uploaded clip for "${word}"`);
      } catch {
        showToast('Could not decode audio file');
      }
    }
    e.target.value = '';
    state.pendingUploadCueWord = null;
  });

  // Bluetooth pedal / keyboard support in Stage view
  window.addEventListener('keydown', (e) => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    if (!$('jumpModal').classList.contains('hidden')) {
      if (/^[0-9]$/.test(e.key) && state.jumpInput.length < 4) {
        state.jumpInput += e.key;
        updateJumpDisplay();
      } else if (e.key === 'Backspace') {
        state.jumpInput = state.jumpInput.slice(0, -1);
        updateJumpDisplay();
      } else if (e.key === 'Enter') {
        executeJump();
      } else if (e.key === 'Escape') {
        $('jumpModal').classList.add('hidden');
      }
      return;
    }

    if (state.activeView !== 'stage') return;
    const area = $('stageScrollArea');
    if (e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault();
      area.scrollTop += area.clientHeight * 0.65;
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      area.scrollTop -= area.clientHeight * 0.65;
    } else if (e.key === ' ') {
      e.preventDefault();
      audio.toggle({ startSectionIdx: state.activeSectionIdx });
    } else if (e.key === 'ArrowRight') {
      jumpToSection(Math.min(state.parsedSections.length - 1, state.activeSectionIdx + 1));
    } else if (e.key === 'ArrowLeft') {
      jumpToSection(Math.max(0, state.activeSectionIdx - 1));
    }
  });
}

function updateSongBpm(delta) {
  const song = getActiveSong();
  if (!song) return;
  setSongBpm(Math.max(40, Math.min(240, (Number(song.bpm) || 120) + delta)));
}

function setSongBpm(bpm) {
  const song = getActiveSong();
  if (!song) return;
  song.bpm = bpm;
  saveSongs(state.songs);
  $('bpmVal').textContent = bpm;
  audio.setSongParams({ bpm });
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

init();
