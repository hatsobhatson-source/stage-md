// Lookahead Web Audio Metronome + Music Director Voice Cue Engine
// Supports stereo panning (-1 Left IEM / 0 Center / +1 Right) for click & custom recorded audio clips,
// plus offline Web Speech API fallback and Wake Lock for live Android tablet stage reliability.

export const CUE_WORDS = [
  '1', '2', '3', '4',
  'Intro', 'Verse', 'Verse 1', 'Verse 2', 'Verse 3',
  'Pre-Chorus', 'Chorus', 'Bridge', 'Tag', 'Repeat',
  'Interlude', 'Instrumental', 'Turnaround', 'Vamp',
  'Hold', 'All Out', 'Outro', 'Ending'
];

export class StageAudioEngine {
  constructor(callbacks = {}) {
    this.onBeat = callbacks.onBeat || (() => {});
    this.onCueBanner = callbacks.onCueBanner || (() => {});
    this.onSectionChange = callbacks.onSectionChange || (() => {});
    this.onStateChange = callbacks.onStateChange || (() => {});

    this.ctx = null;
    this.panner = null;
    this.masterGain = null;
    this.wakeLock = null;

    // Decoded custom audio buffers: { [lowercaseWord]: AudioBuffer }
    this.customBuffers = {};

    // Playback state
    this.isPlaying = false;
    this.bpm = 120;
    this.beatsPerBar = 4;
    this.beatUnit = 4;
    this.currentBeat = 0;         // 0-indexed inside bar
    this.currentBar = 0;          // 1-indexed inside current section (0 during count-in)
    this.inCountIn = false;
    this.countInBeat = 0;
    this.nextNoteTime = 0;
    this.timerId = null;

    // Arrangement / Auto-cueing
    this.sections = [];
    this.activeSectionIdx = 0;

    // Manual queued cue: { label, mode: 'manual' | 'section', targetSectionIdx? }
    this.queuedCue = null;

    // Active cue countdown banner state
    this.activeCueLabel = '';

    // Settings snapshot
    this.settings = {
      clickSound: 'woodblock',
      clickVolume: 0.85,
      pan: 0,
      countIn: true,
      autoCues: true,
      cueEnabled: true,
      cuePattern: 'count-first', // 'count-first' | 'section-first' | 'section-only' | 'count-only'
      cueVoice: '',
      cueRate: 1.25,
      cueVolume: 1.0,
      keepAwake: true
    };
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1;

      if (this.ctx.createStereoPanner) {
        this.panner = this.ctx.createStereoPanner();
        this.panner.pan.value = this.settings.pan || 0;
        this.masterGain.connect(this.panner);
        this.panner.connect(this.ctx.destination);
      } else {
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  updateSettings(nextSettings) {
    this.settings = { ...this.settings, ...nextSettings };
    if (this.panner && this.ctx) {
      this.panner.pan.setValueAtTime(this.settings.pan || 0, this.ctx.currentTime);
    }
    if (!this.settings.keepAwake) {
      this.releaseWakeLock();
    } else if (this.isPlaying) {
      this.requestWakeLock();
    }
  }

  setSongParams({ bpm, timeSig, sections }) {
    if (bpm) this.bpm = Math.max(40, Math.min(240, Number(bpm) || 120));
    if (timeSig) {
      const [num, den] = String(timeSig).split('/').map((n) => parseInt(n, 10));
      this.beatsPerBar = Number.isFinite(num) && num > 0 ? num : 4;
      this.beatUnit = Number.isFinite(den) && den > 0 ? den : 4;
    }
    if (Array.isArray(sections)) {
      this.sections = sections;
      if (this.activeSectionIdx >= sections.length) this.activeSectionIdx = 0;
    }
  }

  setActiveSection(idx) {
    if (idx < 0 || idx >= this.sections.length) return;
    this.activeSectionIdx = idx;
    this.currentBar = 1;
    this.onSectionChange(idx);
  }

  queueManualCue(label, targetSectionIdx = null) {
    const clean = (label || '').trim();
    if (!clean) return;
    this.queuedCue = { label: clean, targetSectionIdx };
    this.onCueBanner({ type: 'queued', text: `QUEUED: ${clean.toUpperCase()}`, label: clean });
    // If not playing, immediately speak a preview cue so MD can call without click
    if (!this.isPlaying && this.settings.cueEnabled) {
      this.speakImmediatePreview(clean);
    }
  }

  clearQueuedCue() {
    this.queuedCue = null;
    this.onCueBanner({ type: 'idle', text: '' });
  }

  async loadCustomClipMap(rawMap) {
    if (!rawMap || Object.keys(rawMap).length === 0) return;
    this.ensureContext();
    for (const [key, buf] of Object.entries(rawMap)) {
      try {
        const cloned = buf.slice(0);
        const decoded = await this.ctx.decodeAudioData(cloned);
        this.customBuffers[key.toLowerCase()] = decoded;
      } catch {
        // Skip invalid clip silently
      }
    }
  }

  async setCustomClip(cueKey, arrayBuffer) {
    this.ensureContext();
    const cloned = arrayBuffer.slice(0);
    const decoded = await this.ctx.decodeAudioData(cloned);
    this.customBuffers[cueKey.toLowerCase()] = decoded;
  }

  removeCustomClip(cueKey) {
    delete this.customBuffers[cueKey.toLowerCase()];
  }

  hasCustomClip(cueKey) {
    return Boolean(this.customBuffers[String(cueKey).toLowerCase()]);
  }

  getCustomClipKeys() {
    return Object.keys(this.customBuffers);
  }

  async requestWakeLock() {
    if (!('wakeLock' in navigator) || !this.settings.keepAwake) return;
    try {
      if (!this.wakeLock || this.wakeLock.released) {
        this.wakeLock = await navigator.wakeLock.request('screen');
      }
    } catch {
      // Ignore if device refuses wake lock
    }
  }

  releaseWakeLock() {
    if (this.wakeLock && !this.wakeLock.released) {
      this.wakeLock.release().catch(() => {});
    }
    this.wakeLock = null;
  }

  start({ startSectionIdx = 0 } = {}) {
    this.ensureContext();
    if (this.isPlaying) return;

    // Pre-warm speechSynthesis on user gesture (critical for Android Chrome)
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.resume(); } catch {}
    }

    this.isPlaying = true;
    this.activeSectionIdx = Math.max(0, Math.min(startSectionIdx, Math.max(0, this.sections.length - 1)));
    this.currentBeat = 0;
    this.queuedCue = null;

    if (this.settings.countIn) {
      this.inCountIn = true;
      this.countInBeat = 0;
      this.currentBar = 0;
    } else {
      this.inCountIn = false;
      this.currentBar = 1;
      this.onSectionChange(this.activeSectionIdx);
    }

    this.nextNoteTime = this.ctx.currentTime + 0.08;
    this.requestWakeLock();
    this.timerId = window.setInterval(() => this.scheduler(), 25);
    this.onStateChange({ isPlaying: true });
  }

  stop() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    window.clearInterval(this.timerId);
    this.timerId = null;
    this.inCountIn = false;
    this.queuedCue = null;
    this.activeCueLabel = '';
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    this.releaseWakeLock();
    this.onCueBanner({ type: 'idle', text: '' });
    this.onStateChange({ isPlaying: false });
  }

  toggle(options) {
    if (this.isPlaying) this.stop();
    else this.start(options);
  }

  getBeatDurationSec() {
    // For 6/8 feel at e.g. 138 BPM, treat eighth note as beat; keeps numbers intuitive
    return 60.0 / this.bpm;
  }

  scheduler() {
    const scheduleAheadTime = 0.12;
    while (this.nextNoteTime < this.ctx.currentTime + scheduleAheadTime) {
      this.scheduleBeat(this.nextNoteTime);
      this.advanceBeat();
    }
  }

  scheduleBeat(time) {
    const beatInBar = this.currentBeat; // 0-based
    const isDownbeat = beatInBar === 0;
    const isSecondaryAccent = this.beatsPerBar === 6 && beatInBar === 3;
    const beatsLeftInBar = this.beatsPerBar - beatInBar; // e.g., in 4/4: 4, 3, 2, 1

    // 1. Click sound
    this.playClick(time, isDownbeat, isSecondaryAccent);

    // 2. Determine cue word for this beat (if MD cues enabled)
    let cueWordToSpeak = '';
    let cueBannerText = '';

    if (this.inCountIn) {
      const countNum = beatInBar + 1;
      const firstSection = this.sections[this.activeSectionIdx];
      const targetName = firstSection ? firstSection.cueLabel : 'Start';
      if (this.settings.cueEnabled) {
        if (this.beatsPerBar === 4 && this.settings.cuePattern === 'count-first') {
          const seq = [targetName, '3', '2', '1'];
          cueWordToSpeak = seq[beatInBar] || String(countNum);
          cueBannerText = beatInBar === 0 ? `COUNT IN → ${targetName.toUpperCase()}` : seq[beatInBar];
        } else {
          cueWordToSpeak = String(countNum);
          cueBannerText = `COUNT IN ${countNum}`;
        }
      } else {
        cueBannerText = `COUNT IN ${countNum}`;
      }
    } else {
      // Determine if this bar is leading into a manual cue or auto-arrangement transition
      const leadTarget = this.getLeadInTarget();
      if (leadTarget && this.settings.cueEnabled) {
        const spoken = this.getCueWordForBeat(beatInBar, this.beatsPerBar, leadTarget.label);
        if (spoken) {
          cueWordToSpeak = spoken;
          cueBannerText = `${leadTarget.label.toUpperCase()} • ${spoken.toUpperCase()}`;
        }
      } else if (leadTarget) {
        cueBannerText = `NEXT: ${leadTarget.label.toUpperCase()} (${beatsLeftInBar})`;
      }
    }

    if (cueWordToSpeak) {
      this.playCueWord(cueWordToSpeak, time);
    }

    // 3. Schedule UI visual update close to exact beat time
    const delayMs = Math.max(0, (time - this.ctx.currentTime) * 1000);
    const snapSectionIdx = this.activeSectionIdx;
    const snapBar = this.currentBar;
    const snapSectionBars = this.sections[snapSectionIdx]?.bars || 0;
    const snapInCountIn = this.inCountIn;
    const snapTotalBeats = this.beatsPerBar;

    window.setTimeout(() => {
      if (!this.isPlaying) return;
      this.onBeat({
        beat: beatInBar + 1,
        beatsPerBar: snapTotalBeats,
        bar: snapBar,
        sectionBars: snapSectionBars,
        sectionIdx: snapSectionIdx,
        inCountIn: snapInCountIn,
        isDownbeat
      });
      if (cueBannerText) {
        this.onCueBanner({
          type: cueWordToSpeak ? 'active' : 'next',
          text: cueBannerText
        });
      } else if (isDownbeat) {
        const nextAuto = this.getUpcomingSectionName();
        this.onCueBanner({
          type: 'idle',
          text: nextAuto ? `NEXT: ${nextAuto}` : ''
        });
      }
    }, delayMs);
  }

  getLeadInTarget() {
    // Manual pad always takes priority
    if (this.queuedCue) {
      return { label: this.queuedCue.label, source: 'manual' };
    }
    // Auto-cue fires during the final bar of a section that has a positive bar count
    if (!this.settings.autoCues || this.sections.length < 2) return null;
    const current = this.sections[this.activeSectionIdx];
    const next = this.sections[this.activeSectionIdx + 1];
    if (!current || !next || !current.bars || current.bars <= 0) return null;
    if (this.currentBar === current.bars) {
      return { label: next.cueLabel || next.title, source: 'auto' };
    }
    return null;
  }

  getUpcomingSectionName() {
    if (this.queuedCue) return this.queuedCue.label;
    const next = this.sections[this.activeSectionIdx + 1];
    return next ? (next.cueLabel || next.title) : '';
  }

  getCueWordForBeat(beatInBar, beatsPerBar, sectionLabel) {
    const pattern = this.settings.cuePattern || 'count-first';
    const sec = sectionLabel || 'Next';

    // Handle 4/4 (classic "3, 2, 1, Bridge" or "Bridge, 3, 2, 1")
    if (beatsPerBar === 4) {
      if (pattern === 'count-first') {
        // Call word on beat 1? Wait: user asked "3, 2, 1, Bridge" right before downbeat!
        // In 4/4: beat 1 = "3", beat 2 = "2", beat 3 = "1", beat 4 = "Bridge" -> LANDS ON DOWNBEAT!
        return ['3', '2', '1', sec][beatInBar] || '';
      }
      if (pattern === 'section-first') {
        return [sec, '3', '2', '1'][beatInBar] || '';
      }
      if (pattern === 'section-only') {
        return beatInBar === 0 ? sec : '';
      }
      if (pattern === 'count-only') {
        return ['4', '3', '2', '1'][beatInBar] || '';
      }
    }

    // Handle 3/4 (beats: 1="2", 2="1", 3="Bridge" or "Bridge, 2, 1")
    if (beatsPerBar === 3) {
      if (pattern === 'count-first') return ['2', '1', sec][beatInBar] || '';
      if (pattern === 'section-first') return [sec, '2', '1'][beatInBar] || '';
      if (pattern === 'section-only') return beatInBar === 0 ? sec : '';
      if (pattern === 'count-only') return ['3', '2', '1'][beatInBar] || '';
    }

    // Handle 6/8 or other meters
    if (beatsPerBar >= 5) {
      if (pattern === 'count-first') {
        if (beatInBar === beatsPerBar - 4) return '3';
        if (beatInBar === beatsPerBar - 3) return '2';
        if (beatInBar === beatsPerBar - 2) return '1';
        if (beatInBar === beatsPerBar - 1) return sec;
        return '';
      }
      if (pattern === 'section-first') {
        if (beatInBar === 0) return sec;
        if (beatInBar === beatsPerBar - 3) return '3';
        if (beatInBar === beatsPerBar - 2) return '2';
        if (beatInBar === beatsPerBar - 1) return '1';
        return '';
      }
      if (pattern === 'section-only') return beatInBar === 0 ? sec : '';
      if (pattern === 'count-only') {
        const rem = beatsPerBar - beatInBar;
        return rem <= 4 ? String(rem) : '';
      }
    }

    // 2/4 fallback
    if (pattern === 'count-first') return beatInBar === 0 ? '1' : sec;
    if (pattern === 'section-first') return beatInBar === 0 ? sec : '1';
    if (pattern === 'section-only') return beatInBar === 0 ? sec : '';
    return String(beatsPerBar - beatInBar);
  }

  advanceBeat() {
    this.nextNoteTime += this.getBeatDurationSec();
    this.currentBeat += 1;

    if (this.currentBeat >= this.beatsPerBar) {
      this.currentBeat = 0;

      if (this.inCountIn) {
        this.inCountIn = false;
        this.currentBar = 1;
        const idx = this.activeSectionIdx;
        window.setTimeout(() => {
          if (this.isPlaying) this.onSectionChange(idx);
        }, 0);
        return;
      }

      // Check if a manual cue was queued for this bar transition
      if (this.queuedCue) {
        const targetIdx = this.queuedCue.targetSectionIdx;
        const matchedIdx = Number.isInteger(targetIdx)
          ? targetIdx
          : this.findSectionIndexByLabel(this.queuedCue.label);
        this.queuedCue = null;

        if (matchedIdx !== -1) {
          this.activeSectionIdx = matchedIdx;
          this.currentBar = 1;
          window.setTimeout(() => {
            if (this.isPlaying) this.onSectionChange(matchedIdx);
          }, 0);
          return;
        }
        this.currentBar += 1;
        return;
      }

      // Auto-advance section if bar count reached
      if (this.settings.autoCues) {
        const current = this.sections[this.activeSectionIdx];
        if (current && current.bars > 0 && this.currentBar >= current.bars) {
          if (this.activeSectionIdx + 1 < this.sections.length) {
            this.activeSectionIdx += 1;
            this.currentBar = 1;
            const idx = this.activeSectionIdx;
            window.setTimeout(() => {
              if (this.isPlaying) this.onSectionChange(idx);
            }, 0);
            return;
          }
        }
      }

      this.currentBar += 1;
    }
  }

  findSectionIndexByLabel(label) {
    const target = label.toLowerCase();
    // Exact match first, then partial starting from after current section, then whole list
    const order = [];
    for (let i = this.activeSectionIdx + 1; i < this.sections.length; i++) order.push(i);
    for (let i = 0; i <= this.activeSectionIdx; i++) order.push(i);

    for (const i of order) {
      if ((this.sections[i].cueLabel || '').toLowerCase() === target) return i;
    }
    for (const i of order) {
      if ((this.sections[i].title || '').toLowerCase().includes(target)) return i;
    }
    return -1;
  }

  playClick(time, isDownbeat, isSecondaryAccent) {
    if (this.settings.clickSound === 'silent' || this.settings.clickVolume <= 0) return;

    const vol = this.settings.clickVolume;
    const style = this.settings.clickSound;

    if (style === 'woodblock') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const freq = isDownbeat ? 1280 : isSecondaryAccent ? 980 : 820;
      osc.frequency.setValueAtTime(freq, time);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.55, time + 0.035);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(isDownbeat ? vol * 0.95 : vol * 0.55, time + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + 0.055);
      return;
    }

    if (style === 'beep') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isDownbeat ? 1050 : isSecondaryAccent ? 880 : 720, time);
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(isDownbeat ? vol * 0.75 : vol * 0.45, time + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + 0.07);
      return;
    }

    // Soft tick (filtered short burst)
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.025);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.22));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = isDownbeat ? 2600 : isSecondaryAccent ? 1900 : 1400;
    filter.Q.value = 3.2;

    const gain = this.ctx.createGain();
    gain.gain.value = isDownbeat ? vol * 1.1 : vol * 0.65;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(time);
  }

  playCueWord(word, time) {
    const key = String(word).toLowerCase();
    const baseKey = key.replace(/\s+\d+$/, ''); // e.g., "verse 2" -> fallback "verse"

    // 1. Sample-accurate custom recorded/uploaded AudioBuffer (routes cleanly through StereoPanner L/R!)
    const buf = this.customBuffers[key] || this.customBuffers[baseKey];
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const gain = this.ctx.createGain();
      gain.gain.value = Math.min(1.5, this.settings.cueVolume || 1.0);
      src.connect(gain);
      gain.connect(this.masterGain);
      src.start(time);
      return;
    }

    // 2. Fallback: Offline browser SpeechSynthesis
    const delayMs = Math.max(0, (time - this.ctx.currentTime) * 1000);
    window.setTimeout(() => {
      if (!this.isPlaying && this.settings.cueEnabled === false) return;
      this.speakText(word);
    }, delayMs);
  }

  speakText(text) {
    if (!('speechSynthesis' in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(String(text));
      utter.rate = this.settings.cueRate || 1.25;
      utter.volume = Math.max(0, Math.min(1, this.settings.cueVolume ?? 1.0));
      utter.pitch = 1.0;

      if (this.settings.cueVoice) {
        const voices = window.speechSynthesis.getVoices();
        const found = voices.find((v) => v.name === this.settings.cueVoice);
        if (found) utter.voice = found;
      }
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore synthesis errors
    }
  }

  speakImmediatePreview(label = 'Bridge') {
    this.ensureContext();
    const pattern = this.settings.cuePattern || 'count-first';
    const seq = pattern === 'section-first'
      ? [label, '3', '2', '1']
      : pattern === 'section-only'
      ? [label]
      : pattern === 'count-only'
      ? ['4', '3', '2', '1']
      : ['3', '2', '1', label];

    const stepMs = Math.round(this.getBeatDurationSec() * 1000);
    seq.forEach((word, i) => {
      const start = this.ctx.currentTime + (i * stepMs) / 1000;
      const key = word.toLowerCase();
      if (this.customBuffers[key] || this.customBuffers[key.replace(/\s+\d+$/, '')]) {
        this.playCueWord(word, start);
      } else {
        window.setTimeout(() => this.speakText(word), i * stepMs);
      }
      window.setTimeout(() => {
        this.onCueBanner({ type: 'active', text: `${label.toUpperCase()} • ${word.toUpperCase()}` });
      }, i * stepMs);
    });
    window.setTimeout(() => {
      if (!this.isPlaying) this.onCueBanner({ type: 'idle', text: '' });
    }, seq.length * stepMs + 500);
  }
}
