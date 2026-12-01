// All sound is synthesized with WebAudio: short oscillator blips and filtered noise,
// no audio files. The context is created on the first gesture only, so a silent page
// load (or a screenshot run) never touches audio.

export function createAudio() {
  let context = null;
  let master = null;

  function ensure() {
    if (context !== null) return context !== false;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) {
        context = false;
        return false;
      }
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.12;
      master.connect(context.destination);
    } catch {
      context = false;
      return false;
    }
    return true;
  }

  /** Call from any real gesture; safe to call before the context exists. */
  function unlock() {
    if (!ensure()) return;
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  function blip(frequencyFrom, frequencyTo, duration, type, volume) {
    if (!ensure() || context.state !== 'running') return;
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequencyFrom, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, frequencyTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  function noiseBurst(duration, volume, cutoff) {
    if (!ensure() || context.state !== 'running') return;
    const now = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  return {
    unlock,
    shoot() {
      blip(880, 420, 0.07, 'square', 0.25);
    },
    hit() {
      blip(320, 90, 0.16, 'sawtooth', 0.4);
      noiseBurst(0.1, 0.25, 2400);
    },
    split() {
      blip(520, 180, 0.12, 'triangle', 0.35);
    },
    coralHit() {
      blip(160, 55, 0.35, 'sawtooth', 0.6);
      noiseBurst(0.25, 0.4, 900);
    },
    pearl() {
      blip(660, 660, 0.09, 'sine', 0.35);
      window.setTimeout(() => blip(990, 990, 0.12, 'sine', 0.35), 70);
    },
    bomb() {
      noiseBurst(0.5, 0.5, 1400);
      blip(220, 40, 0.5, 'sine', 0.5);
    },
    wave() {
      blip(523, 523, 0.1, 'triangle', 0.3);
      window.setTimeout(() => blip(784, 784, 0.14, 'triangle', 0.3), 90);
    },
    over() {
      blip(392, 392, 0.18, 'triangle', 0.4);
      window.setTimeout(() => blip(311, 311, 0.18, 'triangle', 0.4), 160);
      window.setTimeout(() => blip(233, 180, 0.4, 'triangle', 0.4), 320);
    },
  };
}
