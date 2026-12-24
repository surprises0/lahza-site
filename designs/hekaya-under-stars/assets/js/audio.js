/* ============================================================
   LAHZA — original ambient score (Web Audio, no external files)
   الموسيقى والأصوات مولّدة داخل المتصفح — مفيش أي ملف صوتي
   ولا حقوق ملكية، وبتحتاج لمسة من المستخدم عشان تبدأ.
   ============================================================ */

const SCALE = [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25]; // A minor pentatonic-ish
const CHORDS = [
  [110.0, 164.81, 220.0, 329.63],   // Am
  [87.31, 130.81, 174.61, 261.63],  // F
  [130.81, 196.0, 261.63, 392.0],   // C
  [98.0, 146.83, 196.0, 293.66]     // G
];


/* ---------- جَوّ لكل فصل: مفتاح مختلف، فلتر مختلف، كثافة نغمات مختلفة ---------- */
const MOODS = [
  { shift: 1.000, filter: 640,  pad: 0.16, chime: [3200, 6200], air: 0.30 }, // 01 البداية
  { shift: 1.122, filter: 900,  pad: 0.18, chime: [2400, 4600], air: 0.40 }, // 02 أجمل اللحظات
  { shift: 1.260, filter: 1500, pad: 0.19, chime: [1600, 3200], air: 0.55 }, // 03 ضحكات
  { shift: 0.891, filter: 700,  pad: 0.17, chime: [3400, 6400], air: 0.34 }, // 04 ذكريات
  { shift: 0.749, filter: 430,  pad: 0.21, chime: [4200, 8000], air: 0.22 }, // 05 ليل المدينة
  { shift: 0.841, filter: 380,  pad: 0.14, chime: [5200, 9000], air: 0.16 }, // 06 أول رسالة
  { shift: 1.335, filter: 1180, pad: 0.18, chime: [2600, 5000], air: 0.62 }, // 07 الوعد
  { shift: 1.000, filter: 980,  pad: 0.20, chime: [2200, 4200], air: 0.48 }  // 08 الحكاية مستمرة
];

export class AmbientAudio {
  constructor() {
    this.ctx = null;
    this.ready = false;
    this.playing = false;
    this.volume = 0.55;
    this._timer = null;
    this._chordTimer = null;
    this._chordIndex = 0;
    this._voices = [];
    this._shift = 1;
    this._chimeRange = [2600, 6800];
  }

  get supported() {
    return typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext);
  }

  async init() {
    if (this.ready || !this.supported) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0;

    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0.9;
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0.85;

    this.comp = ctx.createDynamicsCompressor();
    this.comp.threshold.value = -18;
    this.comp.knee.value = 24;
    this.comp.ratio.value = 3;

    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this._impulse(3.4, 2.6);
    this.reverbGain = ctx.createGain();
    this.reverbGain.gain.value = 0.42;

    this.musicBus.connect(this.comp);
    this.sfxBus.connect(this.comp);
    this.musicBus.connect(this.reverbGain);
    this.sfxBus.connect(this.reverbGain);
    this.reverbGain.connect(this.comp);
    this.comp.connect(this.master);
    this.master.connect(ctx.destination);

    this.ready = true;
  }

  _impulse(duration, decay) {
    const ctx = this.ctx;
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * duration);
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
      }
    }
    return buf;
  }

  async start() {
    await this.init();
    if (!this.ready) return;
    if (this.ctx.state === 'suspended') {
      try { await this.ctx.resume(); } catch (e) { /* ignore */ }
    }
    if (!this.playing) {
      this._startPad();
      this._scheduleChords();
      this._scheduleChime();
      this.playing = true;
    }
    this._fade(this.master.gain, this.volume, 2.2);
  }

  pause() {
    if (!this.ready) return;
    this._fade(this.master.gain, 0, 0.8);
    this.playing = false;
    clearTimeout(this._timer);
    clearInterval(this._chordTimer);
  }

  toggle() {
    if (this.playing) { this.pause(); return false; }
    this.start();
    return true;
  }


  /* تغيير جو الموسيقى مع الفصل */
  setMood(i) {
    const m = MOODS[i % MOODS.length] || MOODS[0];
    this._shift = m.shift;
    this._chimeRange = m.chime;
    if (!this.ready) return;
    const now = this.ctx.currentTime;
    if (this.padFilter) {
      this.padFilter.frequency.cancelScheduledValues(now);
      this.padFilter.frequency.setValueAtTime(Math.max(60, this.padFilter.frequency.value), now);
      this.padFilter.frequency.linearRampToValueAtTime(m.filter, now + 2.0);
    }
    if (this.padGain) {
      this.padGain.gain.cancelScheduledValues(now);
      this.padGain.gain.setValueAtTime(Math.max(0.0001, this.padGain.gain.value), now);
      this.padGain.gain.linearRampToValueAtTime(m.pad, now + 1.6);
    }
    if (this.reverbGain) {
      this.reverbGain.gain.cancelScheduledValues(now);
      this.reverbGain.gain.setValueAtTime(Math.max(0.0001, this.reverbGain.gain.value), now);
      this.reverbGain.gain.linearRampToValueAtTime(m.air, now + 1.6);
    }
    if (this.playing) this._setChord(this._chordIndex, 2.6);
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.playing) this._fade(this.master.gain, this.volume, 0.4);
  }

  _fade(param, to, time) {
    const now = this.ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(Math.max(0.0001, param.value), now);
    param.linearRampToValueAtTime(Math.max(0.0001, to), now + time);
  }

  /* ---------- pad ---------- */
  _startPad() {
    const ctx = this.ctx;
    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = MOODS[0].filter;
    this.padFilter.Q.value = 0.6;

    this.padGain = ctx.createGain();
    this.padGain.gain.value = MOODS[0].pad;
    this.padFilter.connect(this.padGain);
    this.padGain.connect(this.musicBus);

    // slow filter breathing
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.045;
    lfoGain.gain.value = 210;
    lfo.connect(lfoGain);
    lfoGain.connect(this.padFilter.frequency);
    lfo.start();
    this._lfo = lfo;

    this._setChord(0, 6);
  }

  _setChord(index, time = 3.2) {
    const ctx = this.ctx;
    const notes = CHORDS[index % CHORDS.length].map((f) => f * this._shift);
    const now = ctx.currentTime;

    this._voices.forEach((v) => {
      v.gain.gain.cancelScheduledValues(now);
      v.gain.gain.setValueAtTime(v.gain.gain.value, now);
      v.gain.gain.linearRampToValueAtTime(0.0001, now + time * 0.9);
      setTimeout(() => { try { v.osc.stop(now + time); } catch (e) {} }, (time + 0.2) * 1000);
    });

    const voices = [];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sine' : (i % 2 ? 'triangle' : 'sine');
      osc.frequency.value = freq;
      osc.detune.value = (Math.random() - 0.5) * 8;

      const g = ctx.createGain();
      g.gain.value = 0.0001;
      g.gain.linearRampToValueAtTime(0.22 / (i + 1.1), now + time);

      osc.connect(g);
      g.connect(this.padFilter);
      osc.start(now);
      voices.push({ osc, gain: g });
    });

    this._voices = voices;
  }

  _scheduleChords() {
    clearInterval(this._chordTimer);
    this._chordTimer = setInterval(() => {
      this._chordIndex = (this._chordIndex + 1) % CHORDS.length;
      this._setChord(this._chordIndex, 4.0);
    }, 11000);
  }

  /* ---------- shimmering notes ---------- */
  _scheduleChime() {
    clearTimeout(this._timer);
    const [lo, hi] = this._chimeRange;
    const next = lo + Math.random() * (hi - lo);
    this._timer = setTimeout(() => {
      if (this.playing) {
        this.chime(0.16 + Math.random() * 0.1);
        this._scheduleChime();
      }
    }, next);
  }

  /* ---------- sfx ---------- */
  _env(gain, attack, hold, release, peak) {
    const now = this.ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + attack);
    gain.gain.setValueAtTime(peak, now + attack + hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + attack + hold + release);
    return now;
  }

  chime(vol = 0.22) {
    if (!this.ready || !this.playing) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const freq = SCALE[Math.floor(Math.random() * SCALE.length)] * (Math.random() < 0.3 ? 2 : 1);
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) pan.pan.value = (Math.random() - 0.5) * 1.2;

    [1, 2.02, 3.01].forEach((mult, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;
      g.gain.value = 0.0001;
      g.gain.exponentialRampToValueAtTime(vol / (i * 2 + 1), now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6 / (i * 0.6 + 1));
      osc.connect(g);
      if (pan) { g.connect(pan); pan.connect(this.musicBus); } else { g.connect(this.musicBus); }
      osc.start(now);
      osc.stop(now + 3);
    });
  }

  sparkle() {
    if (!this.ready || !this.playing) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    for (let i = 0; i < 5; i++) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 1200 + Math.random() * 1800;
      const t = now + i * 0.055;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.09, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.6);
    }
  }

  whoosh(duration = 2.2) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(180, now);
    bp.frequency.exponentialRampToValueAtTime(3200, now + duration * 0.72);
    bp.frequency.exponentialRampToValueAtTime(500, now + duration);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.34, now + duration * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxBus);
    src.start(now);
    src.stop(now + duration + 0.05);
  }

  swell() {
    if (!this.ready) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(70, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 2.4);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.4, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 2.8);
  }

  reveal() {
    if (!this.ready || !this.playing) return;
    this.chime(0.2);
    this.sparkle();
  }
}
