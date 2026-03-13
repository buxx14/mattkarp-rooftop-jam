import { leadMelody, bassLine, subBass, hiHat, snare } from './songs/roundball.js';

let audioCtx = null;
let playing = false;
let muted = false;
let masterGain = null;
let schedulerTimer = null;

// Track state
let tracks = [];
let startTime = 0;

function getCtx() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.5;
    masterGain.connect(audioCtx.destination);
  }
  return audioCtx;
}

function scheduleTrack(ctx, notes, type, volume, startAt, isNoise = false) {
  let time = startAt;

  for (const note of notes) {
    if (isNoise) {
      // Noise-based (hi-hat / snare)
      const [vol, dur] = note;
      if (vol > 0) {
        const bufferSize = Math.floor(ctx.sampleRate * Math.min(dur, 0.05));
        if (bufferSize > 0) {
          const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
          }
          const source = ctx.createBufferSource();
          source.buffer = buffer;

          const filter = ctx.createBiquadFilter();
          filter.type = 'highpass';
          filter.frequency.value = type === 'snare' ? 1000 : 6000;

          const gain = ctx.createGain();
          gain.gain.setValueAtTime(vol * volume, time);
          gain.gain.exponentialRampToValueAtTime(0.001, time + Math.min(dur, 0.05));

          source.connect(filter).connect(gain).connect(masterGain);
          source.start(time);
        }
      }
      time += note[1];
    } else {
      const [freq, dur] = note;
      if (freq > 0) {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = freq;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(volume, time);
        // Quick attack/release for chiptune feel
        gain.gain.setValueAtTime(volume, time + dur * 0.85);
        gain.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.95);

        osc.connect(gain).connect(masterGain);
        osc.start(time);
        osc.stop(time + dur);
      }
      time += dur;
    }
  }

  return time - startAt; // total duration
}

function scheduleLoop() {
  const ctx = getCtx();
  if (ctx.state === 'suspended') ctx.resume();

  const loopStart = startTime;

  // Schedule all tracks
  scheduleTrack(ctx, leadMelody, 'square', 0.12, loopStart);
  scheduleTrack(ctx, bassLine, 'sawtooth', 0.1, loopStart);
  scheduleTrack(ctx, subBass, 'triangle', 0.15, loopStart);
  scheduleTrack(ctx, hiHat, 'hihat', 0.06, loopStart, true);
  const dur = scheduleTrack(ctx, snare, 'snare', 0.08, loopStart, true);

  // Schedule next loop
  startTime += dur;
  schedulerTimer = setTimeout(() => {
    if (playing) scheduleLoop();
  }, (dur - 1) * 1000); // schedule 1 second before end
}

export function startMusic() {
  if (playing) return;
  playing = true;
  const ctx = getCtx();
  if (ctx.state === 'suspended') ctx.resume();
  startTime = ctx.currentTime + 0.1;
  if (!muted) scheduleLoop();
}

export function stopMusic() {
  playing = false;
  if (schedulerTimer) {
    clearTimeout(schedulerTimer);
    schedulerTimer = null;
  }
}

export function toggleMute() {
  muted = !muted;
  if (masterGain) {
    masterGain.gain.value = muted ? 0 : 0.5;
  }
  return muted;
}

export function isMuted() {
  return muted;
}
