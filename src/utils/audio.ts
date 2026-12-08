let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextCtor) return null;

  if (!audioCtx) {
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function scheduleBellTone(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  gainPeak: number
): void {
  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const gain = ctx.createGain();
  const harmonicGain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, startTime);

  // Warm soft overtone for a pleasant chime timbre
  harmonic.type = 'triangle';
  harmonic.frequency.setValueAtTime(freq * 2, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, gainPeak), startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  harmonicGain.gain.setValueAtTime(0.0001, startTime);
  harmonicGain.gain.exponentialRampToValueAtTime(
    Math.max(0.0001, gainPeak * 0.16),
    startTime + 0.01
  );
  harmonicGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.55);

  osc.connect(gain);
  harmonic.connect(harmonicGain);
  harmonicGain.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  harmonic.start(startTime);
  osc.stop(startTime + duration + 0.04);
  harmonic.stop(startTime + duration + 0.04);
}

/**
 * Plays a gentle synthesized chime.
 * - 'focusComplete': warm ascending major triad (C5 -> E5 -> G5 -> C6)
 * - 'breakComplete': crisp two-note ready chime (G5 -> C6)
 */
export function playChime(
  kind: 'focusComplete' | 'breakComplete',
  volume: number
): void {
  const clampedVol = Math.max(0, Math.min(1, volume));
  if (clampedVol <= 0.001) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + 0.02;
  const baseGain = clampedVol * 0.24;

  if (kind === 'focusComplete') {
    const notes = [
      { freq: 523.25, offset: 0, dur: 0.75 }, // C5
      { freq: 659.25, offset: 0.14, dur: 0.8 }, // E5
      { freq: 783.99, offset: 0.28, dur: 0.9 }, // G5
      { freq: 1046.5, offset: 0.44, dur: 1.2 }, // C6
    ];
    for (const n of notes) {
      scheduleBellTone(ctx, n.freq, now + n.offset, n.dur, baseGain);
    }
  } else {
    const notes = [
      { freq: 783.99, offset: 0, dur: 0.65 }, // G5
      { freq: 1046.5, offset: 0.16, dur: 0.95 }, // C6
    ];
    for (const n of notes) {
      scheduleBellTone(ctx, n.freq, now + n.offset, n.dur, baseGain);
    }
  }
}
