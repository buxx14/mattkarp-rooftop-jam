let audioCtx = null;

function getCtx() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioCtx;
}

export function resumeAudio() {
  const ctx = getCtx();
  if (ctx.state === 'suspended') ctx.resume();
}

// ---- Voice clip system ----
const clipCache = {};
const clipVolume = 0.7;

async function loadClip(name) {
  if (clipCache[name]) return clipCache[name];
  try {
    const resp = await fetch(`/sounds/${name}.mp3`);
    const arrayBuf = await resp.arrayBuffer();
    const ctx = getCtx();
    const audioBuf = await ctx.decodeAudioData(arrayBuf);
    clipCache[name] = audioBuf;
    return audioBuf;
  } catch (e) {
    console.warn(`Failed to load sound: ${name}`, e);
    return null;
  }
}

// Preload all voice clips
const CLIP_NAMES = [
  'boomshakalaka', 'boomshakalaka1', 'fromdowntown', 'itsgood',
  'kaboom', 'monsterjam', 'ohmy', 'onfire1', 'onfire2',
  'overtime', 'rejected', 'slamsit', 'swish', 'yes',
];

let preloaded = false;
export function preloadClips() {
  if (preloaded) return;
  preloaded = true;
  for (const name of CLIP_NAMES) {
    loadClip(name);
  }
}

function playClip(name, volume = clipVolume) {
  const buf = clipCache[name];
  if (!buf) {
    // Try to load and play (first time)
    loadClip(name).then(b => { if (b) _playBuffer(b, volume); });
    return;
  }
  _playBuffer(buf, volume);
}

function _playBuffer(buf, volume) {
  const ctx = getCtx();
  const source = ctx.createBufferSource();
  source.buffer = buf;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(gain).connect(ctx.destination);
  source.start(0);
}

// Pick a random item from an array
function pick(...names) {
  return names[Math.floor(Math.random() * names.length)];
}

// ---- Voice announcer calls ----
export function voiceSwish() {
  playClip('swish');
}

export function voiceFromDowntown() {
  playClip('fromdowntown');
}

export function voiceOnFire() {
  playClip(pick('onfire1', 'onfire2'));
}

export function voiceBoomshakalaka() {
  playClip(pick('boomshakalaka', 'boomshakalaka1'));
}

export function voiceKaboom() {
  playClip('kaboom');
}

export function voiceItsGood() {
  playClip('itsgood');
}

export function voiceYes() {
  playClip('yes');
}

export function voiceMonsterJam() {
  playClip('monsterjam');
}

export function voiceOhMy() {
  playClip('ohmy');
}

export function voiceRejected() {
  playClip('rejected');
}

export function voiceSlamsIt() {
  playClip('slamsit');
}

export function voiceOvertime() {
  playClip('overtime');
}

// ---- Synthesized SFX (kept for layering with voice clips) ----

export function playSwish() {
  const ctx = getCtx();
  const now = ctx.currentTime;

  const bufferSize = ctx.sampleRate * 0.15;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(3000, now);
  filter.frequency.exponentialRampToValueAtTime(500, now + 0.15);
  filter.Q.value = 2;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.3, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(now);
}

export function playRimHit() {
  const ctx = getCtx();
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(800, now);
  osc.frequency.exponentialRampToValueAtTime(400, now + 0.1);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.25, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);

  const bufferSize = ctx.sampleRate * 0.05;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.3;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.15, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);

  osc.connect(gain).connect(ctx.destination);
  noise.connect(noiseGain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
  noise.start(now);
}

export function playBrick() {
  const ctx = getCtx();
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'square';
  osc.frequency.setValueAtTime(300, now);
  osc.frequency.exponentialRampToValueAtTime(100, now + 0.08);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.2, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);

  const bufferSize = ctx.sampleRate * 0.06;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.5;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.2, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.06);

  osc.connect(gain).connect(ctx.destination);
  noise.connect(noiseGain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
  noise.start(now);
}

export function playBackboard() {
  const ctx = getCtx();
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, now);
  osc.frequency.exponentialRampToValueAtTime(80, now + 0.1);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.3, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.15);
}

export function playBuzzer() {
  const ctx = getCtx();
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'square';
  osc.frequency.setValueAtTime(110, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.2, now);
  gain.gain.setValueAtTime(0.2, now + 0.8);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 1.0);

  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 1.0);
}

export function playCrowdCheer() {
  const ctx = getCtx();
  const now = ctx.currentTime;

  const bufferSize = ctx.sampleRate * 0.5;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1);
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1000, now);
  filter.Q.value = 0.5;

  const lfo = ctx.createOscillator();
  lfo.frequency.value = 3;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 300;
  lfo.connect(lfoGain).connect(filter.frequency);
  lfo.start(now);
  lfo.stop(now + 0.5);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.1, now);
  gain.gain.setValueAtTime(0.12, now + 0.1);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(now);
}

export function playFireIgnite() {
  const ctx = getCtx();
  const now = ctx.currentTime;

  const bufferSize = ctx.sampleRate * 0.4;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1);
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(200, now);
  filter.frequency.exponentialRampToValueAtTime(3000, now + 0.3);
  filter.Q.value = 5;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.15, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);

  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(now);
}

export function playMenuSelect() {
  const ctx = getCtx();
  const now = ctx.currentTime;

  const notes = [523, 659, 784];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = freq;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, now + i * 0.06);
    gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.06 + 0.1);

    osc.connect(gain).connect(ctx.destination);
    osc.start(now + i * 0.06);
    osc.stop(now + i * 0.06 + 0.12);
  });
}

export function playNetRipple() {
  const ctx = getCtx();
  const now = ctx.currentTime;

  const bufferSize = ctx.sampleRate * 0.08;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 2000;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(now);
}
