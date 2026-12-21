/**
 * Zero-asset procedural WebAudio sound effects for tactile clicks,
 * brass dial ratchets, iron lock clunks, error buzzes, and victory chords.
 */

export function createSoundEngine() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, endFreq, duration, type = 'triangle', gainPeak = 0.14, delay = 0) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  return {
    setMuted(nextMuted) {
      muted = Boolean(nextMuted);
    },
    isMuted() {
      return muted;
    },
    playClick() {
      tone(780, 420, 0.045, 'triangle', 0.09);
    },
    playDialTick() {
      tone(520, 260, 0.055, 'square', 0.06);
      tone(1240, 880, 0.025, 'sine', 0.04);
    },
    playLatchClunk() {
      tone(145, 58, 0.22, 'sawtooth', 0.16);
      tone(440, 660, 0.18, 'triangle', 0.09, 0.06);
    },
    playErrorBuzz() {
      tone(150, 110, 0.18, 'sawtooth', 0.11);
      tone(112, 86, 0.22, 'square', 0.08, 0.07);
    },
    playPickup() {
      tone(523.25, 659.25, 0.12, 'sine', 0.11);
      tone(783.99, 1046.5, 0.18, 'triangle', 0.09, 0.08);
    },
    playHint() {
      tone(660, 660, 0.14, 'sine', 0.08);
      tone(880, 880, 0.22, 'sine', 0.07, 0.08);
    },
    playVictory() {
      const notes = [261.63, 329.63, 392.0, 523.25, 659.25];
      notes.forEach((n, idx) => {
        tone(n, n, 0.45, 'triangle', 0.1, idx * 0.09);
      });
      tone(130.81, 130.81, 0.7, 'sine', 0.12, 0.05);
    },
  };
}
