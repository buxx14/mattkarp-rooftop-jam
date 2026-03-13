// "Rooftop Rock" — Original chiptune composition
// Uptempo arena anthem in 8-bit style. ~140 BPM, key of C major.
// 100% original melody. Energetic, triumphant, hype.

// Note frequencies
const C4 = 261.63, D4 = 293.66, E4 = 329.63, F4 = 349.23, G4 = 392.00;
const A4 = 440.00, B4 = 493.88;
const C5 = 523.25, D5 = 587.33, E5 = 659.25, F5 = 698.46, G5 = 783.99;
const A5 = 880.00;
const C3 = 130.81, D3 = 146.83, E3 = 164.81, F3 = 174.61, G3 = 196.00;
const A3 = 220.00, B3 = 246.94;
const C2 = 65.41, E2 = 82.41, F2 = 87.31, G2 = 98.00, A2 = 110.00;
const REST = 0;

const BPM = 140;
const BEAT = 60 / BPM; // seconds per beat
const S = BEAT / 2;     // sixteenth-ish (eighth note)
const Q = BEAT;          // quarter note
const E = BEAT / 2;      // eighth note
const H = BEAT * 2;      // half note

// Lead melody (square wave) — triumphant, brass-like, singable hook
// 16-bar loop
export const leadMelody = [
  // Bar 1-2: Opening fanfare
  [C5, E], [E5, E], [G5, E], [E5, E], [C5, E], [G4, E], [A4, E], [G4, E],
  [C5, E], [D5, E], [E5, Q], [D5, E], [C5, E], [G4, Q],
  // Bar 3-4: Rising answer
  [A4, E], [C5, E], [D5, E], [E5, E], [F5, E], [E5, E], [D5, E], [C5, E],
  [D5, E], [E5, E], [G5, Q], [E5, E], [D5, E], [C5, Q],
  // Bar 5-6: Repeat with variation
  [C5, E], [E5, E], [G5, E], [A5, E], [G5, E], [E5, E], [C5, E], [D5, E],
  [E5, Q], [D5, E], [C5, E], [A4, E], [G4, E], [A4, Q],
  // Bar 7-8: Turnaround
  [G4, E], [A4, E], [C5, E], [D5, E], [E5, E], [G5, E], [E5, E], [D5, E],
  [C5, Q], [REST, E], [G4, E], [C5, Q], [REST, Q],
  // Bar 9-10: B section — syncopated energy
  [E5, E], [REST, E], [E5, E], [D5, E], [C5, E], [REST, E], [G4, E], [A4, E],
  [C5, E], [D5, E], [E5, E], [REST, E], [G5, Q], [E5, E], [REST, E],
  // Bar 11-12: Call and response
  [D5, E], [E5, E], [F5, E], [E5, E], [D5, E], [C5, Q], [REST, E],
  [A4, E], [C5, E], [D5, E], [E5, E], [G5, E], [A5, Q], [G5, E],
  // Bar 13-14: Climax
  [E5, Q], [G5, Q], [A5, E], [G5, E], [E5, E], [D5, E],
  [C5, E], [D5, E], [E5, E], [G5, E], [A5, Q], [G5, Q],
  // Bar 15-16: Resolution
  [E5, E], [D5, E], [C5, E], [D5, E], [E5, Q], [G5, E], [E5, E],
  [C5, Q], [REST, E], [G4, E], [C5, H],
];

// Bass line (pulse wave) — driving eighth notes
export const bassLine = [
  // Bar 1-2
  [C3, E], [C3, E], [C3, E], [C3, E], [G3, E], [G3, E], [G3, E], [G3, E],
  [A3, E], [A3, E], [A3, E], [A3, E], [G3, E], [G3, E], [G3, E], [G3, E],
  // Bar 3-4
  [F3, E], [F3, E], [F3, E], [F3, E], [G3, E], [G3, E], [G3, E], [G3, E],
  [A3, E], [A3, E], [G3, E], [G3, E], [C3, E], [C3, E], [C3, E], [C3, E],
  // Bar 5-6
  [C3, E], [C3, E], [C3, E], [C3, E], [G3, E], [G3, E], [G3, E], [G3, E],
  [A3, E], [A3, E], [A3, E], [A3, E], [F3, E], [F3, E], [F3, E], [F3, E],
  // Bar 7-8
  [G3, E], [G3, E], [G3, E], [G3, E], [G3, E], [G3, E], [G3, E], [G3, E],
  [C3, E], [C3, E], [C3, E], [C3, E], [C3, E], [C3, E], [C3, E], [C3, E],
  // Bar 9-10
  [C3, E], [REST, E], [C3, E], [C3, E], [G3, E], [REST, E], [G3, E], [G3, E],
  [A3, E], [A3, E], [A3, E], [REST, E], [E3, E], [E3, E], [E3, E], [REST, E],
  // Bar 11-12
  [F3, E], [F3, E], [F3, E], [F3, E], [G3, E], [G3, E], [G3, E], [G3, E],
  [A3, E], [A3, E], [A3, E], [A3, E], [E3, E], [E3, E], [E3, E], [E3, E],
  // Bar 13-14
  [C3, E], [C3, E], [E3, E], [E3, E], [F3, E], [F3, E], [G3, E], [G3, E],
  [A3, E], [A3, E], [G3, E], [G3, E], [F3, E], [F3, E], [G3, E], [G3, E],
  // Bar 15-16
  [C3, E], [C3, E], [G3, E], [G3, E], [A3, E], [A3, E], [G3, E], [G3, E],
  [C3, E], [C3, E], [C3, E], [C3, E], [C3, Q], [REST, Q],
];

// Sub-bass accents (triangle wave) — downbeats
export const subBass = [
  [C2, Q], [REST, Q], [G2, Q], [REST, Q],
  [A2, Q], [REST, Q], [G2, Q], [REST, Q],
  [F2, Q], [REST, Q], [G2, Q], [REST, Q],
  [A2, Q], [REST, E], [G2, E], [C2, Q], [REST, Q],
  [C2, Q], [REST, Q], [G2, Q], [REST, Q],
  [A2, Q], [REST, Q], [F2, Q], [REST, Q],
  [G2, Q], [REST, Q], [G2, Q], [REST, Q],
  [C2, Q], [REST, Q], [C2, H],
  [C2, Q], [REST, Q], [G2, Q], [REST, Q],
  [A2, Q], [REST, Q], [E2, Q], [REST, Q],
  [F2, Q], [REST, Q], [G2, Q], [REST, Q],
  [A2, Q], [REST, Q], [E2, Q], [REST, Q],
  [C2, Q], [E2, Q], [F2, Q], [G2, Q],
  [A2, Q], [G2, Q], [F2, Q], [G2, Q],
  [C2, Q], [G2, Q], [A2, Q], [G2, Q],
  [C2, Q], [REST, Q], [C2, H],
];

// Hi-hat pattern (noise channel) — simple eighth note pattern with accents
// [volume (0-1), duration]
export const hiHat = [];
for (let bar = 0; bar < 16; bar++) {
  for (let beat = 0; beat < 4; beat++) {
    hiHat.push([0.7, E]); // downbeat accent
    hiHat.push([0.3, E]); // upbeat
  }
}

// Snare hits on 2 and 4
export const snare = [];
for (let bar = 0; bar < 16; bar++) {
  snare.push([0, Q]);     // beat 1 - rest
  snare.push([0.8, Q]);   // beat 2 - snare
  snare.push([0, Q]);     // beat 3 - rest
  snare.push([0.8, Q]);   // beat 4 - snare
}
