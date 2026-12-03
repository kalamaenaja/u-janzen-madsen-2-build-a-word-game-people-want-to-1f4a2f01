// Small synthesised sounds (WebAudio, no audio files): a click for a tile, a bright
// little arpeggio when a word is forged, a low buzz when the forge refuses. Every
// call is guarded, so a browser without audio simply stays silent.
let audioContext = null;

function context() {
  if (audioContext) return audioContext;
  try {
    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!Audio) return null;
    audioContext = new Audio();
  } catch {
    return null;
  }
  return audioContext;
}

function tone(frequency, startIn, length, type, volume) {
  const ctx = context();
  if (!ctx) return;
  try {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, ctx.currentTime + startIn);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + startIn + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startIn + length);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(ctx.currentTime + startIn);
    oscillator.stop(ctx.currentTime + startIn + length + 0.05);
  } catch {
    // A browser that refuses audio must never break the game.
  }
}

/** A short click when a tile is placed or taken back. */
export function playClick() {
  tone(620, 0, 0.07, 'triangle', 0.12);
}

/** A rising arpeggio when a word is forged. */
export function playForge() {
  [523, 659, 784, 1047].forEach((frequency, index) => {
    tone(frequency, index * 0.09, 0.22, 'triangle', 0.14);
  });
}

/** A low buzz when the forge refuses a word. */
export function playRefuse() {
  tone(140, 0, 0.18, 'sawtooth', 0.08);
  tone(110, 0.1, 0.22, 'sawtooth', 0.07);
}
