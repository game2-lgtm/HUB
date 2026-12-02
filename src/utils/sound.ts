const SOUND_PREF_KEY = 'oddlot_sound_enabled_v1';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundEnabled(): boolean {
  try {
    const saved = localStorage.getItem(SOUND_PREF_KEY);
    return saved === null ? true : saved === 'true';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_PREF_KEY, String(enabled));
  } catch {
    // Ignore storage failures
  }
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak: number = 0.06,
  delaySec: number = 0,
): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Ignore audio errors
  }
}

export const soundFx = {
  tap() {
    playTone(520, 0.05, 'triangle', 0.04);
  },
  error() {
    playTone(190, 0.12, 'sawtooth', 0.04);
    playTone(155, 0.14, 'sawtooth', 0.04, 0.08);
  },
  flip() {
    playTone(420, 0.06, 'sine', 0.035);
  },
  success() {
    playTone(523.25, 0.12, 'triangle', 0.05, 0);
    playTone(659.25, 0.12, 'triangle', 0.05, 0.08);
    playTone(783.99, 0.2, 'triangle', 0.06, 0.16);
  },
  diveDeep(tierIndex: number) {
    const base = 320 + tierIndex * 90;
    playTone(base, 0.14, 'sine', 0.05, 0);
    playTone(base * 1.25, 0.22, 'triangle', 0.055, 0.09);
  },
  craft() {
    playTone(440, 0.1, 'sine', 0.05, 0);
    playTone(660, 0.16, 'triangle', 0.055, 0.06);
  },
  coin() {
    playTone(987.77, 0.07, 'sine', 0.045, 0);
    playTone(1318.51, 0.14, 'sine', 0.045, 0.05);
  },
};
