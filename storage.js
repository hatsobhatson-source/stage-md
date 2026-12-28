// Storage layer: localStorage for songs/setlists/settings + IndexedDB for custom audio cue clips

const KEYS = {
  songs: 'stagemd_songs_v2',
  setlists: 'stagemd_setlists_v2',
  settings: 'stagemd_settings_v2',
  activeSongId: 'stagemd_active_song_v2',
  activeSetlistId: 'stagemd_active_setlist_v2'
};

export const DEFAULT_SETTINGS = {
  notation: 'both',           // 'abc' | '123' | 'both'
  chordColor: 'amber',        // 'amber' | 'cyan' | 'emerald' | 'rose' | 'white'
  fontSize: 22,               // px
  showLyrics: true,           // false = compact chords-only grid
  oledBlack: true,            // true pure black background
  clickSound: 'woodblock',    // 'woodblock' | 'beep' | 'tick' | 'silent'
  clickVolume: 0.85,
  pan: 0,                     // -1 (Hard Left IEM), 0 (Center), 1 (Hard Right)
  countIn: true,
  autoCues: true,
  cueEnabled: true,
  cuePattern: 'count-first',  // 'count-first' ("3, 2, 1, Bridge") | 'section-first' ("Bridge, 3, 2, 1") | 'section-only' | 'count-only'
  cueVoice: '',               // speechSynthesis voice name
  cueRate: 1.25,
  cueVolume: 1.0,
  autoScroll: false,
  autoScrollSpeed: 28,        // px per second
  keepAwake: true
};

export function loadSongs(fallback) {
  try {
    const raw = localStorage.getItem(KEYS.songs);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function saveSongs(songs) {
  localStorage.setItem(KEYS.songs, JSON.stringify(songs));
}

export function loadSetlists(fallback) {
  try {
    const raw = localStorage.getItem(KEYS.setlists);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function saveSetlists(setlists) {
  localStorage.setItem(KEYS.setlists, JSON.stringify(setlists));
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(KEYS.settings);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  localStorage.setItem(KEYS.settings, JSON.stringify(settings));
}

export function loadActiveSongId() {
  return localStorage.getItem(KEYS.activeSongId) || null;
}

export function saveActiveSongId(id) {
  if (id) localStorage.setItem(KEYS.activeSongId, id);
}

export function loadActiveSetlistId() {
  return localStorage.getItem(KEYS.activeSetlistId) || null;
}

export function saveActiveSetlistId(id) {
  if (id) localStorage.setItem(KEYS.activeSetlistId, id);
  else localStorage.removeItem(KEYS.activeSetlistId);
}

// ---------- IndexedDB for Custom Recorded/Uploaded MD Audio Cue Clips ----------
const DB_NAME = 'stagemd_audio_cues';
const STORE_NAME = 'clips';

function openCueDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveCueClip(cueKey, arrayBuffer) {
  const db = await openCueDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(arrayBuffer, cueKey.toLowerCase());
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteCueClip(cueKey) {
  const db = await openCueDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(cueKey.toLowerCase());
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadAllCueClips() {
  try {
    const db = await openCueDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const keysReq = store.getAllKeys();
      const valsReq = store.getAll();
      tx.oncomplete = () => {
        const result = {};
        keysReq.result.forEach((k, i) => {
          result[k] = valsReq.result[i];
        });
        resolve(result);
      };
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    return {};
  }
}
