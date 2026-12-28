// Music theory, ChordPro parser, transposer, and Nashville Number System engine

export const KEYS_LIST = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

const SHARP_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NOTES  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

const NOTE_TO_SEMITONE = {
  'C': 0, 'B#': 0,
  'C#': 1, 'Db': 1,
  'D': 2,
  'D#': 3, 'Eb': 3,
  'E': 4, 'Fb': 4,
  'F': 5, 'E#': 5,
  'F#': 6, 'Gb': 6,
  'G': 7,
  'G#': 8, 'Ab': 8,
  'A': 9,
  'A#': 10, 'Bb': 10,
  'B': 11, 'Cb': 11
};

// Keys that conventionally prefer flats
const FLAT_KEYS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm']);

// Nashville number map for semitone interval above tonic (major scale degrees)
const SEMITONE_TO_DEGREE = {
  0: '1',
  1: 'b2',
  2: '2',
  3: 'b3',
  4: '3',
  5: '4',
  6: '#4',
  7: '5',
  8: 'b6',
  9: '6',
  10: 'b7',
  11: '7'
};

const DEGREE_TO_SEMITONE = {
  '1': 0,
  'b2': 1, '#1': 1,
  '2': 2,
  'b3': 3, '#2': 3,
  '3': 4, 'b4': 4,
  '4': 5, '#3': 5,
  '#4': 6, 'b5': 6,
  '5': 7,
  'b6': 8, '#5': 8,
  '6': 9,
  'b7': 10, '#6': 10,
  '7': 11, 'b1': 11
};

export function normalizeKeyRoot(keyStr) {
  if (!keyStr) return 'C';
  const m = keyStr.trim().match(/^([A-G][#b]?)(m|min)?/i);
  if (!m) return 'C';
  const note = m[1][0].toUpperCase() + (m[1][1] || '');
  return note in NOTE_TO_SEMITONE ? note : 'C';
}

export function isMinorKey(keyStr) {
  if (!keyStr) return false;
  return /^[A-G][#b]?(m|min)(?!aj)/i.test(keyStr.trim());
}

export function shouldUseFlats(keyStr) {
  return FLAT_KEYS.has(keyStr.trim()) || keyStr.includes('b');
}

export function semitoneToNote(semitone, useFlats = false) {
  const s = ((semitone % 12) + 12) % 12;
  return useFlats ? FLAT_NOTES[s] : SHARP_NOTES[s];
}

export function getKeySemitone(keyStr) {
  const root = normalizeKeyRoot(keyStr);
  return NOTE_TO_SEMITONE[root] ?? 0;
}

export function getTransposedKey(baseKey, semitones) {
  const minor = isMinorKey(baseKey);
  const baseSemi = getKeySemitone(baseKey);
  const nextSemi = ((baseSemi + semitones) % 12 + 12) % 12;
  const note = KEYS_LIST[nextSemi];
  return minor ? `${note}m` : note;
}

export function getSemitoneDiff(fromKey, toKey) {
  return ((getKeySemitone(toKey) - getKeySemitone(fromKey)) % 12 + 12) % 12;
}

// Parse a single letter chord like "F#m7/A#", "Cadd9", "Bb", "Gsus4"
function parseLetterChord(token) {
  const m = token.trim().match(/^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/);
  if (!m) return null;
  const root = m[1][0].toUpperCase() + (m[1][1] || '');
  if (!(root in NOTE_TO_SEMITONE)) return null;
  const quality = m[2] || '';
  const bass = m[3] ? (m[3][0].toUpperCase() + (m[3][1] || '')) : null;
  if (bass && !(bass in NOTE_TO_SEMITONE)) return null;
  return { kind: 'letter', root, quality, bass };
}

// Parse a single Nashville number chord like "6m", "4add9", "5/7", "b7", "2m7", "1"
function parseNumberChord(token) {
  const m = token.trim().match(/^([b#]?[1-7])([^/]*)(?:\/([b#]?[1-7]))?$/);
  if (!m) return null;
  const degree = m[1];
  if (!(degree in DEGREE_TO_SEMITONE)) return null;
  const quality = m[2] || '';
  const bassDegree = m[3] || null;
  if (bassDegree && !(bassDegree in DEGREE_TO_SEMITONE)) return null;
  return { kind: 'number', degree, quality, bassDegree };
}

// Transpose a letter chord by semitones
export function transposeChordToken(token, semitones, targetKey) {
  const trimmed = token.trim();
  if (!trimmed) return token;

  // Handle Nashville chord -> remains same number (or convert in display function)
  if (parseNumberChord(trimmed)) return trimmed;

  const parsed = parseLetterChord(trimmed);
  if (!parsed) return trimmed;

  const useFlats = shouldUseFlats(targetKey || 'C');
  const nextRoot = semitoneToNote(NOTE_TO_SEMITONE[parsed.root] + semitones, useFlats);
  const nextBass = parsed.bass
    ? '/' + semitoneToNote(NOTE_TO_SEMITONE[parsed.bass] + semitones, useFlats)
    : '';
  return `${nextRoot}${parsed.quality}${nextBass}`;
}

// Convert a letter chord into Nashville Number relative to keyStr
export function chordToNashville(token, keyStr) {
  const trimmed = token.trim();
  if (!trimmed) return token;

  // Already a Nashville number
  if (parseNumberChord(trimmed)) return trimmed;

  const parsed = parseLetterChord(trimmed);
  if (!parsed) return trimmed;

  const keySemi = getKeySemitone(keyStr);
  const rootInterval = ((NOTE_TO_SEMITONE[parsed.root] - keySemi) % 12 + 12) % 12;
  const deg = SEMITONE_TO_DEGREE[rootInterval] || '?';

  let bassDeg = '';
  if (parsed.bass) {
    const bassInterval = ((NOTE_TO_SEMITONE[parsed.bass] - keySemi) % 12 + 12) % 12;
    bassDeg = '/' + (SEMITONE_TO_DEGREE[bassInterval] || '?');
  }
  return `${deg}${parsed.quality}${bassDeg}`;
}

// Convert a Nashville Number chord into letter chord in keyStr
export function nashvilleToChord(token, keyStr) {
  const trimmed = token.trim();
  if (!trimmed) return token;

  const parsed = parseNumberChord(trimmed);
  if (!parsed) return trimmed;

  const keySemi = getKeySemitone(keyStr);
  const useFlats = shouldUseFlats(keyStr || 'C');
  const rootNote = semitoneToNote(keySemi + DEGREE_TO_SEMITONE[parsed.degree], useFlats);
  const bassNote = parsed.bassDegree
    ? '/' + semitoneToNote(keySemi + DEGREE_TO_SEMITONE[parsed.bassDegree], useFlats)
    : '';
  return `${rootNote}${parsed.quality}${bassNote}`;
}

// Format a chord token according to display mode: 'abc' | '123' | 'both'
export function formatChord(token, baseKey, activeKey, mode = 'abc') {
  const semitones = getSemitoneDiff(baseKey, activeKey);
  const isNum = Boolean(parseNumberChord(token));

  const letter = isNum
    ? nashvilleToChord(token, activeKey)
    : transposeChordToken(token, semitones, activeKey);

  const number = isNum
    ? token.trim()
    : chordToNashville(letter, activeKey);

  if (mode === '123') return { primary: number, secondary: '' };
  if (mode === 'both') return { primary: letter, secondary: number };
  return { primary: letter, secondary: '' };
}

// Format a plain chord-bar progression line like "| 1 . . . | 4 . . . |" or "[G] [C]"
export function parseChordProLine(line) {
  const segments = [];
  const regex = /\[([^\]]+)\]/g;
  let lastIndex = 0;
  let match;
  let pendingChord = '';

  while ((match = regex.exec(line)) !== null) {
    const textBefore = line.slice(lastIndex, match.index);
    if (textBefore.length > 0 || pendingChord) {
      segments.push({ chord: pendingChord, lyric: textBefore });
      pendingChord = '';
    }
    pendingChord = match[1].trim();
    lastIndex = regex.lastIndex;
  }

  const remaining = line.slice(lastIndex);
  if (pendingChord || remaining.length > 0) {
    segments.push({ chord: pendingChord, lyric: remaining });
  }

  return segments;
}

// Normalize a section name to a concise MD cue word
export function normalizeCueLabel(rawName) {
  const name = (rawName || '').trim();
  const lower = name.toLowerCase();
  if (lower.startsWith('pre-chorus') || lower.startsWith('pre chorus') || lower === 'pc') return 'Pre-Chorus';
  if (lower.startsWith('post-chorus') || lower.startsWith('post chorus')) return 'Post-Chorus';
  if (lower.startsWith('chorus')) return 'Chorus';
  if (lower.startsWith('bridge')) return 'Bridge';
  if (lower.startsWith('verse')) {
    const num = name.match(/\d+/);
    return num ? `Verse ${num[0]}` : 'Verse';
  }
  if (lower.startsWith('intro')) return 'Intro';
  if (lower.startsWith('outro')) return 'Outro';
  if (lower.startsWith('ending')) return 'Ending';
  if (lower.startsWith('tag')) return 'Tag';
  if (lower.startsWith('interlude')) return 'Interlude';
  if (lower.startsWith('instrumental') || lower.startsWith('solo')) return 'Instrumental';
  if (lower.startsWith('turnaround')) return 'Turnaround';
  if (lower.startsWith('vamp')) return 'Vamp';
  if (lower.startsWith('refrain')) return 'Refrain';
  return name || 'Next';
}

// Pick a color accent class for a section header
export function getSectionTone(name) {
  const lower = (name || '').toLowerCase();
  if (lower.includes('chorus') && !lower.includes('pre')) return 'chorus';
  if (lower.includes('pre-chorus') || lower.includes('pre chorus')) return 'prechorus';
  if (lower.includes('bridge')) return 'bridge';
  if (lower.includes('intro') || lower.includes('outro') || lower.includes('ending')) return 'bookend';
  if (lower.includes('tag') || lower.includes('vamp') || lower.includes('instrumental') || lower.includes('interlude')) return 'tag';
  return 'verse';
}

// Parse full ChordPro song content into structured sections with bar counts for MD auto-cueing
export function parseSongContent(content = '') {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const sections = [];
  let current = null;

  const ensureSection = (title = 'Song', bars = 0) => {
    current = {
      id: `sec-${sections.length}`,
      title: title.trim() || 'Section',
      cueLabel: normalizeCueLabel(title),
      tone: getSectionTone(title),
      bars: Number.isFinite(bars) && bars > 0 ? bars : 0,
      lines: []
    };
    sections.push(current);
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    // Skip metadata directives in body display
    if (/^\{(title|t|artist|subtitle|st|key|k|tempo|bpm|time|number|num|capo):/i.test(trimmed)) {
      continue;
    }

    // Comment directive
    const commentMatch = trimmed.match(/^\{(?:comment|c|ci):\s*(.*?)\}$/i);
    if (commentMatch) {
      if (!current) ensureSection('Intro', 0);
      current.lines.push({ type: 'comment', text: commentMatch[1] });
      continue;
    }

    // Custom section directive: {section: Chorus | bars: 8} or {section: Verse 1}
    const secDirective = trimmed.match(/^\{(?:section|sec):\s*([^}|]+)(?:\|\s*bars?:\s*(\d+))?\s*\}$/i);
    if (secDirective) {
      ensureSection(secDirective[1], secDirective[2] ? parseInt(secDirective[2], 10) : 0);
      continue;
    }

    // Start-of-* directives: {soc}, {sov}, {sob}
    const startMatch = trimmed.match(/^\{(?:start_of_(chorus|verse|bridge)|so(c|v|b))(?::\s*([^}]+))?\}$/i);
    if (startMatch) {
      const kind = (startMatch[1] || (startMatch[2] === 'c' ? 'Chorus' : startMatch[2] === 'b' ? 'Bridge' : 'Verse'));
      const label = startMatch[3] ? startMatch[3].trim() : kind[0].toUpperCase() + kind.slice(1);
      const barsMatch = label.match(/(\d+)\s*bars?/i);
      const cleanLabel = label.replace(/[\(\[-]*\s*\d+\s*bars?\s*[\)\]]*/i, '').trim() || kind;
      ensureSection(cleanLabel, barsMatch ? parseInt(barsMatch[1], 10) : 0);
      continue;
    }

    // End-of-* directives
    if (/^\{(?:end_of_(?:chorus|verse|bridge)|eo(?:c|v|b))\}$/i.test(trimmed)) {
      current = null;
      continue;
    }

    // Plain section headers like "[Chorus]" or "[Bridge | 8 bars]" or "VERSE 1 (8 bars):"
    const bracketHeader = trimmed.match(/^\[(intro|verse(?:\s*\d+)?|pre[- ]?chorus|post[- ]?chorus|chorus(?:\s*\d+)?|bridge(?:\s*\d+)?|tag|outro|ending|interlude|instrumental|solo|vamp|turnaround|refrain)(?:\s*[\|\-–]\s*(\d+)\s*bars?)?\]$/i);
    const colonHeader = trimmed.match(/^(intro|verse(?:\s*\d+)?|pre[- ]?chorus|post[- ]?chorus|chorus(?:\s*\d+)?|bridge(?:\s*\d+)?|tag|outro|ending|interlude|instrumental|solo|vamp|turnaround|refrain)(?:\s*\((\d+)\s*bars?\))?:\s*$/i);

    if (bracketHeader || colonHeader) {
      const m = bracketHeader || colonHeader;
      ensureSection(m[1], m[2] ? parseInt(m[2], 10) : 0);
      continue;
    }

    // Standalone bar count tag inside a section: [bars: 8]
    const barOnly = trimmed.match(/^\[bars?:\s*(\d+)\]$/i);
    if (barOnly) {
      if (!current) ensureSection('Section', parseInt(barOnly[1], 10));
      else current.bars = parseInt(barOnly[1], 10);
      continue;
    }

    if (trimmed === '') {
      if (current && current.lines.length > 0 && current.lines[current.lines.length - 1].type !== 'blank') {
        current.lines.push({ type: 'blank' });
      }
      continue;
    }

    if (!current) ensureSection('Song', 0);

    const hasChords = /\[[^\]]+\]/.test(rawLine);
    const segments = parseChordProLine(rawLine);
    const lyricText = segments.map((s) => s.lyric).join('').trim();
    const isChordsOnlyLine = hasChords && lyricText.replace(/[|.\-\s/]/g, '').length === 0;

    current.lines.push({
      type: 'lyric',
      segments,
      hasChords,
      isChordsOnlyLine
    });
  }

  // Trim trailing blank lines from sections
  for (const sec of sections) {
    while (sec.lines.length > 0 && sec.lines[sec.lines.length - 1].type === 'blank') {
      sec.lines.pop();
    }
  }

  return sections.filter((s) => s.lines.length > 0 || s.bars > 0);
}

// Parse ChordPro import file into a song object
export function parseChordProImport(rawText, fallbackNumber = 1) {
  const getDir = (re) => {
    const m = rawText.match(re);
    return m ? m[1].trim() : '';
  };

  const title = getDir(/^\{(?:title|t):\s*(.+?)\}$/im) || 'Imported Song';
  const artist = getDir(/^\{(?:artist|subtitle|st):\s*(.+?)\}$/im) || '';
  const key = getDir(/^\{(?:key|k):\s*(.+?)\}$/im) || 'C';
  const bpmRaw = getDir(/^\{(?:tempo|bpm):\s*(\d+)\}$/im);
  const bpm = bpmRaw ? Math.max(40, Math.min(240, parseInt(bpmRaw, 10))) : 100;
  const timeSig = getDir(/^\{time:\s*(\d+\/\d+)\}$/im) || '4/4';
  const capoRaw = getDir(/^\{capo:\s*(\d+)\}$/im);
  const capo = capoRaw ? parseInt(capoRaw, 10) : 0;
  const numRaw = getDir(/^\{(?:number|num):\s*(\d+)\}$/im);
  const number = numRaw ? parseInt(numRaw, 10) : fallbackNumber;

  return {
    id: `song-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    number,
    title,
    artist,
    key,
    capo,
    bpm,
    timeSig,
    tags: [],
    content: rawText.trim()
  };
}

// Export a song object as standard ChordPro text
export function exportSongAsChordPro(song) {
  const header = [
    `{title: ${song.title}}`,
    song.artist ? `{artist: ${song.artist}}` : null,
    `{number: ${song.number}}`,
    `{key: ${song.key}}`,
    song.capo ? `{capo: ${song.capo}}` : null,
    `{tempo: ${song.bpm}}`,
    `{time: ${song.timeSig}}`
  ].filter(Boolean).join('\n');

  const body = song.content
    .split('\n')
    .filter((line) => !/^\{(title|t|artist|subtitle|st|key|k|tempo|bpm|time|number|num|capo):/i.test(line.trim()))
    .join('\n')
    .trim();

  return `${header}\n\n${body}\n`;
}

// Calculate total estimated bars for display
export function getSongTotalBars(sections) {
  return sections.reduce((sum, s) => sum + (s.bars || 0), 0);
}

// ==================== MULTI-FORMAT IMPORTERS (FOR 500+ REAL SONG LIBRARIES) ====================

// Check whether a string token looks like a valid musical chord (e.g. G, Am7, F#m/A#, Dsus4, C/E)
export function isLikelyChordToken(token) {
  const clean = token.trim().replace(/^[\(\[]+|[\)\],.;:]+$/g, '');
  if (!clean) return false;
  if (clean === '|' || clean === '/' || clean === '.' || clean === '-') return false;
  if (/^[A-G][#b]?(?:maj|min|m|dim|aug|sus|add|M|°|\+)?(?:[0-9]{0,2})(?:(?:[#b](?:5|9|11|13)|add[0-9]+|sus[24]?|no3|maj7|dim7)*)(?:\/[A-G][#b]?)?$/.test(clean)) {
    return true;
  }
  return false;
}

// Detect whether an entire line is predominantly chords (chords-above-lyrics format)
export function isChordOnlyLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return false;
  if (/^\[/.test(trimmed) && /\]/.test(trimmed)) return false; // already ChordPro
  if (/^(intro|verse|pre[- ]?chorus|chorus|bridge|tag|outro|ending|interlude|instrumental|solo|vamp|pallavi|charanam|anupallavi)\b/i.test(trimmed)) {
    return false;
  }
  const tokens = trimmed.split(/\s+/).filter((t) => t !== '|' && t !== '-' && t !== '–' && t !== '.');
  if (tokens.length === 0) return false;
  const chordCount = tokens.filter((t) => isLikelyChordToken(t)).length;
  return chordCount >= 1 && chordCount / tokens.length >= 0.75;
}

// Merge a chords line sitting directly above a lyrics line into inline ChordPro [G]text
function mergeChordAndLyricLines(chordLine, lyricLine) {
  // Collect chord positions using column indexes
  const chordMatches = [];
  const re = /\S+/g;
  let m;
  while ((m = re.exec(chordLine)) !== null) {
    if (isLikelyChordToken(m[0])) {
      chordMatches.push({
        col: m.index,
        chord: m[0].replace(/^[\(\[]+|[\)\],.;:]+$/g, '')
      });
    }
  }
  if (chordMatches.length === 0) return lyricLine;

  // Pad lyric line if chords extend beyond it
  let out = '';
  let lastCol = 0;
  const maxLen = Math.max(lyricLine.length, chordMatches[chordMatches.length - 1].col);
  const padded = lyricLine.padEnd(maxLen, ' ');

  for (const cm of chordMatches) {
    const pos = Math.min(cm.col, padded.length);
    if (pos > lastCol) {
      out += padded.slice(lastCol, pos);
    }
    out += `[${cm.chord}]`;
    lastCol = pos;
  }
  if (lastCol < padded.length) {
    out += padded.slice(lastCol);
  }
  return out.replace(/\s+$/, '');
}

// Auto-detect Indian/English language from native Unicode script ranges
export function detectLanguageFromText(text, fallback = 'English') {
  if (/[\u0D00-\u0D7F]/.test(text)) return 'Malayalam';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'Tamil';
  if (/[\u0900-\u097F]/.test(text)) {
    // Devanagari can be Hindi or Marathi; check common Marathi words/characters (ळ)
    if (/ळ/.test(text) || /\b(आम्ही|येशूला|माउली|तुझ्या|माझ्या|देऊळ|धन्यवाद येशूला)\b/.test(text)) {
      return 'Marathi';
    }
    return 'Hindi';
  }
  return fallback;
}

// Convert pasted chords-above-lyrics text (e.g. from websites or church Word docs) into ChordPro
export function convertPlainChordsToChordPro(rawText) {
  const lines = rawText.replace(/\r\n/g, '\n').replace(/\t/g, '    ').split('\n');
  const out = [];

  const sectionRe = /^[\[\(]?\s*(intro|verse(?:\s*\d+)?|pre[- ]?chorus(?:\s*\d+)?|post[- ]?chorus|chorus(?:\s*\d+)?|bridge(?:\s*\d+)?|tag|outro|ending|interlude|instrumental|solo|vamp|turnaround|refrain|pallavi|charanam(?:\s*\d+)?|anupallavi)(?:\s*[\|\-–:]\s*(\d+)\s*bars?)?\s*[\]\)]?:?\s*$/i;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      out.push('');
      continue;
    }

    // Already a ChordPro directive
    if (/^\{.+\}$/.test(trimmed)) {
      out.push(trimmed);
      continue;
    }

    // Section heading line
    const secMatch = trimmed.match(sectionRe);
    if (secMatch) {
      const rawName = secMatch[1].trim();
      const lower = rawName.toLowerCase();
      const mapped = lower === 'pallavi' ? 'Chorus'
        : lower.startsWith('charanam') ? rawName.replace(/charanam/i, 'Verse')
        : lower === 'anupallavi' ? 'Pre-Chorus'
        : rawName[0].toUpperCase() + rawName.slice(1);
      const defaultBars = lower.includes('intro') || lower.includes('outro') || lower.includes('pre') || lower.includes('tag') ? 4 : 8;
      const bars = secMatch[2] ? parseInt(secMatch[2], 10) : defaultBars;
      out.push(`{section: ${mapped} | bars: ${bars}}`);
      continue;
    }

    // Check if this is a chord-only line followed by a lyric line
    if (isChordOnlyLine(line)) {
      const nextLine = i + 1 < lines.length ? lines[i + 1] : '';
      const nextTrim = nextLine.trim();
      if (nextTrim && !isChordOnlyLine(nextLine) && !sectionRe.test(nextTrim) && !/^\{.+\}$/.test(nextTrim)) {
        out.push(mergeChordAndLyricLines(line, nextLine));
        i += 1; // consumed lyric line
        continue;
      }
      // Standalone instrumental chord progression line -> wrap chords in [ ]
      const tokens = trimmed.split(/\s+/).map((tok) =>
        isLikelyChordToken(tok) ? `[${tok.replace(/^[\(\[]+|[\)\],.;:]+$/g, '')}]` : tok
      );
      out.push(tokens.join(' '));
      continue;
    }

    out.push(line);
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

// Parse OpenSong XML format (widely used in English/Hindi/Marathi/Malayalam/Tamil church song packs)
export function parseOpenSongXml(xmlText, fallbackNumber = 1, defaultLanguage = 'English') {
  const getTag = (tag) => {
    const m = xmlText.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
    return m ? m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim() : '';
  };

  const title = getTag('title') || 'Imported OpenSong';
  const artist = getTag('author') || getTag('copyright') || '';
  const key = getTag('key') || 'C';
  const tempoRaw = getTag('tempo');
  const bpm = tempoRaw ? Math.max(40, Math.min(240, parseInt(tempoRaw, 10) || 96)) : 96;
  const timeSig = getTag('timesig') || '4/4';
  const capoRaw = getTag('capo');
  const capo = capoRaw ? parseInt(capoRaw, 10) || 0 : 0;
  const rawLyrics = getTag('lyrics');

  // OpenSong lines: [V1]/[C]/[B] headers, "." prefix = chord line, " " prefix = lyric line
  const lines = rawLyrics.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) { out.push(''); continue; }
    if (trimmed.startsWith(';')) {
      out.push(`{comment: ${trimmed.slice(1).trim()}}`);
      continue;
    }
    const secCode = trimmed.match(/^\[([A-Za-z0-9]+)\]$/);
    if (secCode) {
      const code = secCode[1].toUpperCase();
      let label = code;
      if (code === 'C' || code.startsWith('C')) label = code.length > 1 ? `Chorus ${code.slice(1)}` : 'Chorus';
      else if (code.startsWith('V')) label = code.length > 1 ? `Verse ${code.slice(1)}` : 'Verse';
      else if (code.startsWith('B')) label = code.length > 1 ? `Bridge ${code.slice(1)}` : 'Bridge';
      else if (code.startsWith('P')) label = 'Pre-Chorus';
      else if (code.startsWith('T')) label = 'Tag';
      else if (code.startsWith('I')) label = 'Intro';
      else if (code.startsWith('O')) label = 'Outro';
      const bars = /^(Intro|Outro|Pre-Chorus|Tag)/i.test(label) ? 4 : 8;
      out.push(`{section: ${label} | bars: ${bars}}`);
      continue;
    }
    if (line.startsWith('.')) {
      const chordLine = line.slice(1);
      const next = i + 1 < lines.length ? lines[i + 1] : '';
      if (next.startsWith(' ')) {
        out.push(mergeChordAndLyricLines(chordLine, next.slice(1)));
        i += 1;
        continue;
      }
      const tokens = chordLine.trim().split(/\s+/).map((tok) =>
        isLikelyChordToken(tok) ? `[${tok}]` : tok
      );
      out.push(tokens.join(' '));
      continue;
    }
    out.push(line.startsWith(' ') ? line.slice(1) : line);
  }

  const language = detectLanguageFromText(`${title}\n${rawLyrics}`, defaultLanguage);

  return {
    id: `song-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    number: fallbackNumber,
    language,
    title,
    nativeTitle: '',
    artist,
    key,
    capo,
    bpm,
    timeSig,
    tags: [language.toLowerCase(), 'imported'],
    content: out.join('\n').replace(/\n{3,}/g, '\n\n').trim()
  };
}

// Parse a pasted song (automatically handles ChordPro OR plain chords-above-lyrics!)
export function parseSmartPastedSong(rawText, { fallbackNumber = 1, defaultLanguage = 'English', defaultTitle = '', defaultKey = '' } = {}) {
  const trimmed = rawText.trim();
  if (/<song[\s>]/i.test(trimmed)) {
    return parseOpenSongXml(trimmed, fallbackNumber, defaultLanguage);
  }

  // Extract metadata if present
  const dir = (re) => {
    const m = trimmed.match(re);
    return m ? m[1].trim() : '';
  };

  let title = dir(/^\{(?:title|t):\s*(.+?)\}$/im) || dir(/^title\s*:\s*(.+)$/im) || defaultTitle;
  const artist = dir(/^\{(?:artist|subtitle|st):\s*(.+?)\}$/im) || dir(/^artist\s*:\s*(.+)$/im) || '';
  let key = dir(/^\{(?:key|k):\s*(.+?)\}$/im) || dir(/^key\s*:\s*([A-G][#b]?m?)/im) || defaultKey;
  const bpmRaw = dir(/^\{(?:tempo|bpm):\s*(\d+)\}$/im) || dir(/^(?:tempo|bpm)\s*:\s*(\d+)/im);
  const bpm = bpmRaw ? Math.max(40, Math.min(240, parseInt(bpmRaw, 10))) : 92;
  const timeSig = dir(/^\{time:\s*(\d+\/\d+)\}$/im) || dir(/^time\s*:\s*(\d+\/\d+)/im) || '4/4';
  const capoRaw = dir(/^\{capo:\s*(\d+)\}$/im) || dir(/^capo\s*:\s*(\d+)/im);
  const capo = capoRaw ? parseInt(capoRaw, 10) || 0 : 0;
  const numRaw = dir(/^\{(?:number|num):\s*(\d+)\}$/im);
  const number = numRaw ? parseInt(numRaw, 10) : fallbackNumber;

  // Strip plain header metadata lines before converting body
  const bodyLines = trimmed.split('\n').filter((line) =>
    !/^(title|artist|key|tempo|bpm|time|capo)\s*:/i.test(line.trim())
  );
  if (!title && bodyLines.length > 0 && !isChordOnlyLine(bodyLines[0]) && !/^\{/.test(bodyLines[0].trim())) {
    title = bodyLines[0].trim().slice(0, 60);
    bodyLines.shift();
  }
  const hasChordPro = /\[[A-G][#b]?[^\]]*\]/.test(bodyLines.join('\n'));
  const content = hasChordPro ? bodyLines.join('\n').trim() : convertPlainChordsToChordPro(bodyLines.join('\n'));

  // Infer key from first chord if missing
  if (!key) {
    const firstChord = content.match(/\[([A-G][#b]?m?)/);
    key = firstChord ? firstChord[1] : 'G';
  }

  const language = detectLanguageFromText(`${title}\n${content}`, defaultLanguage);

  return {
    id: `song-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    number,
    language,
    title: title || `Song #${fallbackNumber}`,
    nativeTitle: '',
    artist,
    key,
    capo,
    bpm,
    timeSig,
    tags: [language.toLowerCase(), 'imported'],
    content
  };
}

