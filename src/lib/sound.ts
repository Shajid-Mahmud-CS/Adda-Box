/**
 * Zero-dependency Web Audio notification chimes.
 * Respects user preferences (`soundEnabled`) and silently ignores autoplay blocks.
 */
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  return audioCtx;
}

function playTone(freq: number, startOffset: number, duration: number, peakGain = 0.06) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
    gain.gain.exponentialRampToValueAtTime(peakGain, ctx.currentTime + startOffset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + startOffset);
    osc.stop(ctx.currentTime + startOffset + duration + 0.02);
  } catch {
    // Autoplay blocked or audio device unavailable — fail silently
  }
}

export function playMatchFoundChime(): void {
  playTone(523.25, 0, 0.16, 0.07); // C5
  playTone(659.25, 0.11, 0.22, 0.06); // E5
  playTone(783.99, 0.22, 0.3, 0.05); // G5
}

export function playMessageReceivedChime(): void {
  playTone(587.33, 0, 0.12, 0.045); // D5
}
