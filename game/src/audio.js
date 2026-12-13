// Small synthesized WebAudio sounds: cast whoosh, splash, bite plip, reel clicks, the
// catch jingle, and the sad snap. Nothing loads from a file; the context wakes on the
// first interaction, and M mutes.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let lastClick = 0;

  function ensure() {
    if (ctx === null) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, gain = 0.1, freq = 900, delay = 0) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(g).connect(c.destination);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    cast() {
      noise(0.28, 0.06, 1600);
      tone(320, 0.22, 'sine', 0.04, 640);
    },
    splash() {
      noise(0.22, 0.13, 700);
      tone(210, 0.14, 'sine', 0.06, 90);
    },
    nibble() {
      tone(520, 0.07, 'sine', 0.05, 380);
    },
    bite() {
      tone(880, 0.1, 'square', 0.07);
      tone(1174, 0.14, 'square', 0.07, null, 0.09);
      noise(0.16, 0.1, 800);
    },
    hooked() {
      tone(440, 0.1, 'triangle', 0.1, 660);
      noise(0.2, 0.1, 900);
    },
    reel() {
      const now = performance.now();
      if (now - lastClick < 90) return;
      lastClick = now;
      tone(1400 + Math.random() * 300, 0.03, 'square', 0.025);
    },
    caught(big = false) {
      const notes = big ? [523, 659, 784, 1046, 1318] : [523, 659, 784, 1046];
      notes.forEach((n, i) => tone(n, 0.16, 'triangle', 0.11, null, i * 0.09));
      noise(0.3, 0.08, 1000, 0.05);
    },
    snapped() {
      tone(1200, 0.08, 'sawtooth', 0.1, 180);
      noise(0.12, 0.1, 2000);
    },
    missed() {
      tone(300, 0.18, 'sine', 0.07, 170);
    },
    bought() {
      tone(784, 0.1, 'triangle', 0.1);
      tone(1046, 0.16, 'triangle', 0.1, null, 0.08);
    },
    dayEnd() {
      [392, 523, 659].forEach((n, i) => tone(n, 0.24, 'triangle', 0.09, null, i * 0.13));
    },
  };
}
