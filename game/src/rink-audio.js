// Rink audio, synthesised: granite rumble that follows stone speed,
// the clack of a takeout, brush hiss while sweeping, and a low arena hum.

let ctx = null, rumbleGain = null, brushGain = null, muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const makeNoise = (type, freq, q) => {
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer; src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = type; filter.frequency.value = freq; filter.Q.value = q;
      const gain = ctx.createGain(); gain.gain.value = 0;
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
      return gain;
    };
    rumbleGain = makeNoise('lowpass', 220, 0.6);
    brushGain = makeNoise('bandpass', 2600, 0.8);
  } catch (e) { ctx = null; }
}

export function setStoneRumble(speed, sweeping) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  rumbleGain.gain.setTargetAtTime(Math.min(0.16, speed * 0.009), t, 0.08);
  brushGain.gain.setTargetAtTime(sweeping && speed > 0.5 ? 0.05 : 0, t, 0.05);
}

export function stoneClack(force) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1150 + Math.min(900, force * 90), t);
  osc.frequency.exponentialRampToValueAtTime(420, t + 0.09);
  gain.gain.setValueAtTime(Math.min(0.3, 0.05 + force * 0.03), t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.14);
}

export function crowdSwell(big) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(big ? 392 : 330, t);
  osc.frequency.linearRampToValueAtTime(big ? 587 : 440, t + 0.35);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.07, t + 0.12);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.75);
}

export function toggleMute() { muted = !muted; if (muted) setStoneRumble(0, false); return muted; }
export function isMuted() { return muted; }
