const MASTER_VOLUME = 0.24;

function getAudioContextConstructor() {
  if (typeof globalThis === 'undefined') {
    return null;
  }
  return globalThis.AudioContext || globalThis.webkitAudioContext || null;
}

function buildRetroNoiseBuffer(ctx) {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.floor(sampleRate * 0.28);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const channel = buffer.getChannelData(0);

  // Deterministic 15-bit LFSR noise for authentic 8-bit chiptune crunch
  let lfsr = 0x7fff;
  let heldSample = 0;
  const holdStep = Math.max(1, Math.floor(sampleRate / 11000));

  for (let i = 0; i < length; i += 1) {
    if (i % holdStep === 0) {
      const bit = ((lfsr >> 0) ^ (lfsr >> 1)) & 1;
      lfsr = (lfsr >> 1) | (bit << 14);
      heldSample = (lfsr & 1) ? 0.85 : -0.85;
    }
    channel[i] = heldSample;
  }

  return buffer;
}

export function createAudioController({ initialMuted = false } = {}) {
  let muted = Boolean(initialMuted);
  let ctx = null;
  let masterGain = null;
  let noiseBuffer = null;

  function ensureContext() {
    if (ctx) {
      return ctx;
    }
    const AudioCtx = getAudioContextConstructor();
    if (!AudioCtx) {
      return null;
    }
    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(muted ? 0 : MASTER_VOLUME, ctx.currentTime);
      masterGain.connect(ctx.destination);
      noiseBuffer = buildRetroNoiseBuffer(ctx);
      return ctx;
    } catch {
      ctx = null;
      masterGain = null;
      noiseBuffer = null;
      return null;
    }
  }

  function resumeIfNeeded(audioCtx) {
    if (audioCtx && audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
      try {
        const maybePromise = audioCtx.resume();
        if (maybePromise && typeof maybePromise.catch === 'function') {
          maybePromise.catch(() => {});
        }
      } catch {
        // Ignore autoplay policy rejection until next user gesture
      }
    }
  }

  function playTone(audioCtx, {
    freq,
    start,
    duration,
    type = 'square',
    peak = 0.34,
    slideTo = null,
  }) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
    }

    const attack = Math.min(0.008, duration * 0.22);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // Ignore cleanup errors
      }
    };

    osc.start(start);
    osc.stop(start + duration + 0.012);
  }

  function playNoiseBurst(audioCtx, {
    start,
    duration,
    peak = 0.38,
    startCutoff = 1150,
    endCutoff = 230,
  }) {
    if (!noiseBuffer) {
      return;
    }
    const source = audioCtx.createBufferSource();
    source.buffer = noiseBuffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(startCutoff, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, endCutoff), start + duration);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    source.onended = () => {
      try {
        source.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch {
        // Ignore cleanup errors
      }
    };

    source.start(start);
    source.stop(start + duration + 0.012);
  }

  return {
    unlock() {
      const audioCtx = ensureContext();
      resumeIfNeeded(audioCtx);
    },

    setMuted(nextMuted) {
      muted = Boolean(nextMuted);
      if (ctx && masterGain) {
        try {
          const now = ctx.currentTime;
          masterGain.gain.cancelScheduledValues(now);
          masterGain.gain.setTargetAtTime(muted ? 0 : MASTER_VOLUME, now, 0.012);
        } catch {
          masterGain.gain.value = muted ? 0 : MASTER_VOLUME;
        }
      }
    },

    isMuted() {
      return muted;
    },

    play(soundName) {
      if (muted) {
        return;
      }
      const audioCtx = ensureContext();
      if (!audioCtx || !masterGain) {
        return;
      }
      resumeIfNeeded(audioCtx);

      try {
        const t0 = audioCtx.currentTime + 0.002;

        switch (soundName) {
          case 'baDing': {
            // Crisp two-note chime: B5 (987.77 Hz) -> E6 (1318.51 Hz), ~140ms
            playTone(audioCtx, { freq: 987.77, start: t0, duration: 0.052, type: 'square', peak: 0.32 });
            playTone(audioCtx, { freq: 1318.51, start: t0 + 0.052, duration: 0.09, type: 'square', peak: 0.36 });
            break;
          }

          case 'powerUp': {
            // Rising 4-note arpeggio: C5 -> E5 -> G5 -> C6, ~220ms
            const notes = [523.25, 659.25, 783.99, 1046.5];
            const step = 0.05;
            notes.forEach((freq, idx) => {
              const dur = idx === notes.length - 1 ? 0.075 : 0.052;
              playTone(audioCtx, {
                freq,
                start: t0 + idx * step,
                duration: dur,
                type: 'square',
                peak: 0.33,
              });
            });
            break;
          }

          case 'magicWand': {
            // Shimmering high triad: G5 -> B5 -> D6 -> G6, triangle + soft sine harmonic, ~240ms
            const notes = [783.99, 987.77, 1174.66, 1567.98];
            const step = 0.046;
            notes.forEach((freq, idx) => {
              const start = t0 + idx * step;
              const dur = idx === notes.length - 1 ? 0.1 : 0.078;
              playTone(audioCtx, { freq, start, duration: dur, type: 'triangle', peak: 0.44 });
              playTone(audioCtx, { freq: freq * 2, start, duration: dur * 0.85, type: 'sine', peak: 0.14 });
            });
            break;
          }

          case 'smallCrash': {
            // Low buzz / noise burst: 160 Hz -> 65 Hz sawtooth/square + filtered noise, ~220ms
            playTone(audioCtx, {
              freq: 160,
              slideTo: 65,
              start: t0,
              duration: 0.22,
              type: 'sawtooth',
              peak: 0.38,
            });
            playTone(audioCtx, {
              freq: 118,
              slideTo: 48,
              start: t0,
              duration: 0.18,
              type: 'square',
              peak: 0.24,
            });
            playNoiseBurst(audioCtx, {
              start: t0,
              duration: 0.21,
              peak: 0.4,
              startCutoff: 1200,
              endCutoff: 210,
            });
            break;
          }

          case 'miss': {
            // Short descending two-tone: E4 -> C4, ~150ms
            playTone(audioCtx, {
              freq: 329.63,
              start: t0,
              duration: 0.068,
              type: 'triangle',
              peak: 0.42,
            });
            playTone(audioCtx, {
              freq: 261.63,
              slideTo: 238,
              start: t0 + 0.068,
              duration: 0.084,
              type: 'square',
              peak: 0.28,
            });
            break;
          }

          case 'levelUp': {
            // Bright 5-note fanfare: C5 -> E5 -> G5 -> B5 -> C6, ~320ms
            const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
            const step = 0.054;
            notes.forEach((freq, idx) => {
              const isLast = idx === notes.length - 1;
              const start = t0 + idx * step;
              const dur = isLast ? 0.105 : 0.056;
              playTone(audioCtx, {
                freq,
                start,
                duration: dur,
                type: 'square',
                peak: 0.34,
              });
              if (isLast) {
                playTone(audioCtx, {
                  freq: freq * 0.5,
                  start,
                  duration: dur,
                  type: 'triangle',
                  peak: 0.28,
                });
              }
            });
            break;
          }

          default:
            break;
        }
      } catch {
        // Guard cleanly against restricted Web Audio state
      }
    },
  };
}
