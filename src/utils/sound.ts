/**
 * sound.ts — tiny Web Audio sound layer. Tones are synthesized in-browser, so
 * no audio asset is loaded (works offline / in the standalone bundle).
 *
 * Browsers block audio until a user gesture; we lazily create the AudioContext
 * and resume it on the first interaction. A module-level `muted` flag lets the
 * UI toggle sound without re-wiring anything.
 */

let ctx: AudioContext | null = null;
let muted = false;
let unlocked = false;

export function setMuted(v: boolean) { muted = v; if (!v) ensureUnlocked(); }
export function isMuted() { return muted; }

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  return ctx;
}

// Resume the context on the first user gesture (autoplay policy).
function ensureUnlocked() {
  if (unlocked || typeof window === 'undefined') return;
  const resume = () => {
    const c = getCtx();
    if (c && c.state === 'suspended') c.resume();
    unlocked = true;
    window.removeEventListener('pointerdown', resume);
    window.removeEventListener('keydown', resume);
  };
  window.addEventListener('pointerdown', resume, { once: true });
  window.addEventListener('keydown', resume, { once: true });
}
// arm the unlock listener at module load
ensureUnlocked();

// Play one note: a soft sine with a quick attack and exponential decay.
function note(freq: number, startOffset: number, dur: number, peak: number) {
  const c = getCtx();
  if (!c) return;
  const t0 = c.currentTime + startOffset;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);   // fast attack
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);   // gentle tail
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/** Soft two-note rising chime for a new notification. */
export function playChime() {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  if (c.state === 'suspended') c.resume();
  note(880, 0, 0.18, 0.10);      // A5
  note(1174.7, 0.10, 0.22, 0.09); // D6
}

/** Brighter three-note flourish for a completed money action (payout/payment). */
export function playSuccess() {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  if (c.state === 'suspended') c.resume();
  note(659.3, 0, 0.16, 0.09);     // E5
  note(880, 0.09, 0.16, 0.09);    // A5
  note(1318.5, 0.18, 0.26, 0.08); // E6
}
