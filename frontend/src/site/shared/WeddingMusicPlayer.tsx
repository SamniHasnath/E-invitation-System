import { useEffect, useRef, useState } from 'react';
import { assetUrl } from '../../services/api/domain';

export type WeddingMusicStyle = 'piano-harp' | 'sufi-strings' | 'mangala-isai';

/**
 * Synthesizes a gentle, warm polyphonic wedding arpeggio using Web Audio API
 * when no custom MP3 URL is provided, so every wedding template has real audio.
 */
function startAmbientWeddingSynth(style: WeddingMusicStyle): () => void {
  const Ctx = typeof window !== 'undefined' ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) : undefined;
  if (!Ctx) return () => undefined;
  if (style === 'mangala-isai') return startMangalaIsai(Ctx);

  const ctx = new Ctx();
  const master = ctx.createGain();
  master.gain.value = 0.14;
  master.connect(ctx.destination);

  // Warm romantic progression (Cmaj9 -> Am9 -> Fmaj7 -> G6) or Sufi D-minor/hijaz drone
  const chords =
    style === 'sufi-strings'
      ? [
          [293.66, 369.99, 440.0, 587.33],
          [261.63, 329.63, 392.0, 523.25],
          [246.94, 293.66, 369.99, 493.88],
          [220.0, 293.66, 349.23, 440.0],
        ]
      : [
          [261.63, 329.63, 392.0, 493.88, 587.33],
          [220.0, 261.63, 329.63, 392.0, 493.88],
          [174.61, 220.0, 261.63, 329.63, 440.0],
          [196.0, 246.94, 293.66, 329.63, 440.0],
        ];

  let step = 0;
  let stopped = false;

  const playNote = (freq: number, delay: number, duration: number) => {
    if (stopped) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = style === 'sufi-strings' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.28, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  };

  const triggerBar = () => {
    if (stopped) return;
    const chord = chords[step % chords.length];
    chord.forEach((freq, idx) => playNote(freq, idx * 0.36, 3.4));
    step++;
  };

  triggerBar();
  const timer = window.setInterval(triggerBar, 3200);

  return () => {
    stopped = true;
    window.clearInterval(timer);
    void ctx.close().catch(() => undefined);
  };
}

/**
 * "Mangala isai" for Tamil weddings: a nadaswaram-like reed melody in Raga Mohanam
 * (S R2 G3 P D2) gliding over a sruti-box drone (Sa-Pa-Sa), with a soft thavil beat
 * in an 8-count cycle. Everything is synthesised, so no audio file is needed.
 */
function startMangalaIsai(Ctx: typeof AudioContext): () => void {
  const ctx = new Ctx();
  void ctx.resume?.();
  const timers: number[] = [];
  let stopped = false;

  // master -> gentle compressor -> out, plus a short synthetic hall reverb
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, ctx.currentTime);
  master.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + 2.5);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -20;
  comp.ratio.value = 3;
  master.connect(comp);
  comp.connect(ctx.destination);
  const reverb = ctx.createConvolver();
  const len = Math.floor(ctx.sampleRate * 2.6);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
  }
  reverb.buffer = ir;
  const wet = ctx.createGain();
  wet.gain.value = 0.28;
  reverb.connect(wet);
  wet.connect(master);

  // Sa = D4. Mohanam scale degrees across ~2 octaves.
  const SA = 293.66;
  const ratio: Record<string, number> = {
    'p.': 3 / 4, 'd.': 5 / 6, S: 1, R: 9 / 8, G: 5 / 4, P: 3 / 2, D: 5 / 3, "S'": 2, "R'": 9 / 4, "G'": 5 / 2,
  };
  const hz = (n: string) => SA * (ratio[n] ?? 1);

  // ---- sruti drone (Sa, Pa, upper Sa), softly breathing
  const droneBus = ctx.createGain();
  droneBus.gain.value = 0.05;
  const droneLp = ctx.createBiquadFilter();
  droneLp.type = 'lowpass';
  droneLp.frequency.value = 1100;
  droneBus.connect(droneLp);
  droneLp.connect(master);
  droneLp.connect(reverb);
  const drones = [SA / 2, (SA * 3) / 4, SA].map((f, i) => {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    o.detune.value = (i - 1) * 3;
    const g = ctx.createGain();
    g.gain.value = i === 0 ? 0.7 : 0.45;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.11 + i * 0.05;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.18;
    lfo.connect(lfoGain);
    lfoGain.connect(g.gain);
    o.connect(g);
    g.connect(droneBus);
    o.start();
    lfo.start();
    return [o, lfo];
  });

  // ---- nadaswaram-like reed voice: bright saw through a nasal formant, with vibrato
  const reed = ctx.createOscillator();
  reed.type = 'sawtooth';
  reed.frequency.value = SA;
  const reed2 = ctx.createOscillator();
  reed2.type = 'square';
  reed2.frequency.value = SA;
  reed2.detune.value = 6;
  const reedMix = ctx.createGain();
  reedMix.gain.value = 0.5;
  reed2.connect(reedMix);
  const vib = ctx.createOscillator();
  vib.frequency.value = 5.4;
  const vibDepth = ctx.createGain();
  vibDepth.gain.value = 3.2;
  vib.connect(vibDepth);
  vibDepth.connect(reed.frequency);
  vibDepth.connect(reed2.frequency);
  const formant = ctx.createBiquadFilter();
  formant.type = 'peaking';
  formant.frequency.value = 1350;
  formant.Q.value = 1.6;
  formant.gain.value = 9;
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 2600;
  const voice = ctx.createGain();
  voice.gain.value = 0.0001;
  reed.connect(formant);
  reedMix.connect(formant);
  formant.connect(tone);
  tone.connect(voice);
  voice.connect(master);
  voice.connect(reverb);
  reed.start();
  reed2.start();
  vib.start();

  const BEAT = 0.42;
  // Mohanam phrases: [note, beats]. "-" = breath.
  const phrases: [string, number][][] = [
    [['S', 1], ['R', 1], ['G', 2], ['P', 1], ['G', 1], ['R', 2], ['S', 3], ['-', 1]],
    [['G', 1], ['P', 1], ['D', 2], ["S'", 2], ['D', 1], ['P', 1], ['G', 3], ['-', 1]],
    [['P', 1], ['D', 1], ["S'", 1], ["R'", 1], ["G'", 2], ["R'", 1], ["S'", 1], ['D', 2], ['P', 2], ['-', 1]],
    [["S'", 1], ['D', 1], ['P', 1], ['G', 1], ['R', 1], ['G', 1], ['P', 2], ['G', 1], ['R', 1], ['S', 3], ['-', 1]],
    [['d.', 1], ['S', 1], ['R', 2], ['G', 1], ['R', 1], ['S', 1], ['d.', 1], ['p.', 2], ['d.', 1], ['S', 3], ['-', 2]],
  ];

  const playPhrase = (startAt: number, phrase: [string, number][]) => {
    let t = startAt;
    phrase.forEach(([note, beats], i) => {
      const dur = beats * BEAT;
      if (note === '-') {
        voice.gain.setTargetAtTime(0.0001, t, 0.08);
      } else {
        const f = hz(note);
        // gamaka: glide into the note from slightly below/previous pitch
        reed.frequency.setTargetAtTime(f, t, i === 0 ? 0.01 : 0.045);
        reed2.frequency.setTargetAtTime(f, t, i === 0 ? 0.01 : 0.045);
        voice.gain.setTargetAtTime(0.2, t, 0.05);
        voice.gain.setTargetAtTime(0.15, t + dur * 0.6, 0.15);
        // long notes get an oscillating gamaka towards the next scale step
        if (beats >= 3) {
          reed.frequency.setTargetAtTime(f * 1.03, t + dur * 0.45, 0.08);
          reed.frequency.setTargetAtTime(f, t + dur * 0.62, 0.08);
          reed2.frequency.setTargetAtTime(f * 1.03, t + dur * 0.45, 0.08);
          reed2.frequency.setTargetAtTime(f, t + dur * 0.62, 0.08);
        }
      }
      t += dur;
    });
    voice.gain.setTargetAtTime(0.0001, t - 0.05, 0.12);
    return t - startAt;
  };

  // ---- thavil: deep "thom" and sharp "ta" in an 8-beat cycle
  const noise = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const drumBus = ctx.createGain();
  drumBus.gain.value = 0.55;
  drumBus.connect(master);
  const thom = (t: number, v: number) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(52, t + 0.22);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5 * v, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    o.connect(g);
    g.connect(drumBus);
    o.start(t);
    o.stop(t + 0.4);
  };
  const ta = (t: number, v: number) => {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2400;
    bp.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.32 * v, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    src.connect(bp);
    bp.connect(g);
    g.connect(drumBus);
    src.start(t);
    src.stop(t + 0.12);
  };
  // 1 = thom, 2 = ta, 3 = both, 0 = rest   (adi talam feel, half-beat grid)
  const cycle = [1, 0, 2, 0, 1, 2, 0, 2, 3, 0, 2, 0, 1, 0, 2, 2];

  let next = ctx.currentTime + 0.6;
  let k = 0;
  const schedule = () => {
    if (stopped) return;
    // schedule one phrase + matching drum cycles, then queue the next block
    const phrase = phrases[k % phrases.length];
    const length = playPhrase(next, phrase);
    const halves = Math.round(length / (BEAT / 2));
    for (let i = 0; i < halves; i++) {
      const hit = cycle[i % cycle.length];
      const at = next + (i * BEAT) / 2;
      const accent = i % cycle.length === 0 ? 1 : 0.7;
      if (hit & 1) thom(at, accent);
      if (hit & 2) ta(at, accent);
    }
    next += length;
    k++;
    timers.push(window.setTimeout(schedule, Math.max(200, (next - ctx.currentTime - 1.2) * 1000)));
  };
  schedule();

  return () => {
    stopped = true;
    timers.forEach((t) => window.clearTimeout(t));
    try {
      master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2);
      [reed, reed2, vib, ...drones.flat()].forEach((n) => n.stop(ctx.currentTime + 0.8));
    } catch {
      /* already stopped */
    }
    window.setTimeout(() => void ctx.close().catch(() => undefined), 900);
  };
}

export function WeddingMusicPlayer({
  musicUrl,
  style = 'piano-harp',
  autoStartSignal = 0,
  accentColor = '#E5A9B4',
  placement = 'right',
  tone = 'dark',
  contained = false,
}: {
  musicUrl?: string;
  style?: WeddingMusicStyle;
  /** Increment (e.g. when the guest opens the 3D envelope) to auto-start playback. */
  autoStartSignal?: number;
  accentColor?: string;
  /** Which bottom corner the button sits in (use 'left' when the template has its own bottom-right button). */
  placement?: 'left' | 'right';
  /** 'light' suits ivory templates; 'dark' is the original smoky pill. */
  tone?: 'dark' | 'light';
  /** Position inside the nearest positioned ancestor (e.g. an embedded device preview) instead of the viewport. */
  contained?: boolean;
}) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stopSynthRef = useRef<(() => void) | null>(null);
  const resolvedUrl = musicUrl?.trim() ? (assetUrl(musicUrl.trim()) ?? musicUrl.trim()) : '';

  const stopAll = () => {
    audioRef.current?.pause();
    stopSynthRef.current?.();
    stopSynthRef.current = null;
    setPlaying(false);
  };

  const startAll = async () => {
    stopAll();
    if (resolvedUrl) {
      try {
        if (!audioRef.current || audioRef.current.src !== resolvedUrl) {
          audioRef.current = new Audio(resolvedUrl);
          audioRef.current.loop = true;
        }
        await audioRef.current.play();
        setPlaying(true);
        return;
      } catch {
        /* fallback to built-in synth if external MP3 fails/blocked */
      }
    }
    stopSynthRef.current = startAmbientWeddingSynth(style);
    setPlaying(true);
  };

  useEffect(() => () => stopAll(), []);

  useEffect(() => {
    if (autoStartSignal > 0 && !playing) {
      void startAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStartSignal]);

  return (
    <button
      type="button"
      onClick={() => (playing ? stopAll() : void startAll())}
      aria-label={playing ? 'Pause wedding music' : 'Play wedding music'}
      title={playing ? 'Pause wedding music' : 'Play wedding music'}
      className={`${contained ? 'absolute' : 'fixed'} bottom-5 ${placement === 'left' ? 'left-5' : 'right-5'} z-40 flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold shadow-2xl backdrop-blur-md transition hover:scale-105 ${
        tone === 'light' ? 'border-[#c9a45c]/50 bg-[#fffaf0]/90 text-[#7a4a12]' : 'border-white/25 bg-[#161120]/85 text-[#f5e6cc]'
      }`}
      style={{ boxShadow: playing ? `0 0 24px ${accentColor}55` : undefined }}
    >
      <span
        className={`flex h-2.5 w-2.5 rounded-full ${playing ? 'animate-pulse' : ''}`}
        style={{ background: playing ? accentColor : tone === 'light' ? 'rgba(122,74,18,0.35)' : 'rgba(245,230,204,0.45)' }}
      />
      <span>{playing ? 'Music On' : 'Play Music'}</span>
    </button>
  );
}
