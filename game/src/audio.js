// All sound is synthesised with WebAudio — no audio files, no network.
// Every effect is a short envelope over one or two oscillators, so the whole
// soundtrack fits in this file and costs nothing to load.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  /** One oscillator blip with an exponential decay envelope. */
  function blip({ type = 'sine', from = 440, to = 440, seconds = 0.15, volume = 0.5, delay = 0 }) {
    if (muted) return;
    const audio = ensure();
    if (!audio) return;
    const t0 = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  /** A burst of filtered noise (whoosh / thud). */
  function noise({ seconds = 0.2, volume = 0.4, lowpass = 1200, delay = 0 }) {
    if (muted) return;
    const audio = ensure();
    if (!audio) return;
    const t0 = audio.currentTime + delay;
    const length = Math.max(1, Math.floor(audio.sampleRate * seconds));
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
  }

  return {
    unlock() {
      ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** The turkey's gobble: three quick descending clucks. */
    gobble() {
      blip({ type: 'square', from: 320, to: 180, seconds: 0.09, volume: 0.25 });
      blip({ type: 'square', from: 300, to: 160, seconds: 0.09, volume: 0.25, delay: 0.1 });
      blip({ type: 'square', from: 340, to: 200, seconds: 0.12, volume: 0.3, delay: 0.2 });
    },
    jump() {
      noise({ seconds: 0.18, volume: 0.25, lowpass: 2500 });
      blip({ type: 'sine', from: 300, to: 620, seconds: 0.16, volume: 0.2 });
    },
    /** Landing thud: short low noise, pairs with the squash. */
    land() {
      noise({ seconds: 0.09, volume: 0.3, lowpass: 400 });
    },
    /** Mud squelch: wet low blip down. */
    squelch() {
      blip({ type: 'sine', from: 220, to: 70, seconds: 0.22, volume: 0.35 });
      noise({ seconds: 0.15, volume: 0.2, lowpass: 600 });
    },
    corn() {
      blip({ type: 'sine', from: 880, to: 880, seconds: 0.08, volume: 0.35 });
      blip({ type: 'sine', from: 1318, to: 1318, seconds: 0.14, volume: 0.35, delay: 0.07 });
    },
    goldCorn() {
      blip({ type: 'sine', from: 880, to: 880, seconds: 0.08, volume: 0.35 });
      blip({ type: 'sine', from: 1108, to: 1108, seconds: 0.08, volume: 0.35, delay: 0.07 });
      blip({ type: 'sine', from: 1318, to: 1318, seconds: 0.18, volume: 0.35, delay: 0.14 });
    },
    hit() {
      noise({ seconds: 0.25, volume: 0.5, lowpass: 500 });
      blip({ type: 'sawtooth', from: 160, to: 60, seconds: 0.25, volume: 0.4 });
    },
    spotted() {
      blip({ type: 'sawtooth', from: 220, to: 440, seconds: 0.2, volume: 0.3 });
      blip({ type: 'sawtooth', from: 220, to: 440, seconds: 0.2, volume: 0.3, delay: 0.22 });
    },
    hide() {
      noise({ seconds: 0.3, volume: 0.2, lowpass: 900 });
    },
    search() {
      blip({ type: 'triangle', from: 500, to: 700, seconds: 0.12, volume: 0.25 });
      blip({ type: 'triangle', from: 700, to: 500, seconds: 0.12, volume: 0.25, delay: 0.14 });
    },
    stage() {
      [523, 659, 784].forEach((f, i) => blip({ type: 'triangle', from: f, to: f, seconds: 0.16, volume: 0.3, delay: i * 0.09 }));
    },
    win() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => blip({ type: 'triangle', from: f, to: f, seconds: 0.22, volume: 0.32, delay: i * 0.11 }));
    },
    caught() {
      [392, 370, 349, 311].forEach((f, i) => blip({ type: 'sawtooth', from: f, to: f * 0.94, seconds: 0.3, volume: 0.28, delay: i * 0.22 }));
    },
    click() {
      blip({ type: 'sine', from: 700, to: 700, seconds: 0.05, volume: 0.25 });
    },
  };
}
