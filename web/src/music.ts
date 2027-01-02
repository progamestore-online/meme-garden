// PGS Music Library — seed catalogue (preview).
// Platform design: catalogue served from https://mcp.progamestore.online/v1/music/clips
// with clips hosted by the platform; games attach clips by ID and never bundle audio.
// Until that endpoint exists, Meme Garden ships the same catalogue shape locally with
// original synthesized loops (no audio files, no third-party music). Swapping the
// catalogue source to the platform endpoint requires no recipe changes: posts store
// only { version: 1, clipId }.
export interface MusicClip {
  id: string;
  title: string;
  moods: string[];
  bpm: number;
  bars: number;
  wave: OscillatorType;
  /** MIDI notes, one per 8th note; 0 = rest. Length = bars * 8. */
  melody: number[];
  bass: number[];
  /** Drum pattern per 8th note: k=kick s=snare h=hat .=none */
  drums: string;
  licence: string;
  credit: string;
  source: string;
}
const clip = (c: Omit<MusicClip, 'licence' | 'credit' | 'source'>): MusicClip => ({
  ...c,
  licence: 'Original work for ProGameStore — free for all PGS games',
  credit: 'Original loop composed for the PGS Music Library',
  source: 'pgs-music-library-seed-v1',
});
export const musicCatalogue: MusicClip[] = [
  clip({ id: 'kpop-sparkle-beat', title: 'Sparkle Beat', moods: ['k-pop', 'upbeat', 'dance'], bpm: 128, bars: 2, wave: 'square',
    melody: [72,0,76,79, 81,79,76,74, 72,0,76,79, 84,81,79,76], bass: [48,0,48,0,45,0,45,0,41,0,41,0,43,0,43,0], drums: 'khshkhshkhshkhsh' }),
  clip({ id: 'cute-bubble-pop', title: 'Bubble Pop', moods: ['cute', 'happy', 'pet'], bpm: 112, bars: 2, wave: 'sine',
    melody: [76,79,81,79, 76,74,72,74, 76,79,81,84, 81,79,76,0], bass: [48,0,55,0,53,0,55,0,48,0,55,0,53,0,55,0], drums: 'k.h.k.h.k.h.k.h.' }),
  clip({ id: 'chill-garden-rain', title: 'Garden Rain', moods: ['chill', 'calm', 'lofi'], bpm: 76, bars: 2, wave: 'triangle',
    melody: [69,0,0,72, 0,0,71,0, 67,0,0,69, 0,0,64,0], bass: [45,0,0,0,41,0,0,0,43,0,0,0,40,0,0,0], drums: 'k...h...k...h...' }),
  clip({ id: 'dramatic-reveal', title: 'The Reveal', moods: ['dramatic', 'comeback', 'epic'], bpm: 92, bars: 2, wave: 'sawtooth',
    melody: [57,0,60,64, 69,0,68,64, 57,0,60,64, 72,0,71,68], bass: [33,0,33,0,33,0,33,0,29,0,29,0,31,0,31,0], drums: 'k...k..sk...k..s' }),
  clip({ id: 'quiz-show-buzz', title: 'Quiz Buzz', moods: ['quiz', 'game-show', 'funny'], bpm: 132, bars: 2, wave: 'square',
    melody: [72,72,0,72, 76,0,74,72, 69,69,0,69, 72,74,76,0], bass: [48,0,43,0,48,0,43,0,45,0,40,0,43,0,47,0], drums: 'khshkhshkhshkhss' }),
  clip({ id: 'romantic-fan-meet', title: 'Fan Meet', moods: ['romantic', 'sweet', 'slow'], bpm: 84, bars: 2, wave: 'sine',
    melody: [72,0,76,0, 79,0,76,0, 74,0,71,0, 72,0,0,0], bass: [48,0,0,52, 45,0,0,48, 43,0,0,47, 48,0,0,0], drums: 'k.......k.......' }),
  clip({ id: 'funny-sneaky-steps', title: 'Sneaky Steps', moods: ['funny', 'sneaky', 'pet'], bpm: 104, bars: 2, wave: 'triangle',
    melody: [64,0,63,0, 64,0,67,0, 66,0,64,0, 62,0,59,0], bass: [40,0,0,40, 0,0,43,0, 38,0,0,38, 0,0,35,0], drums: 'h.h.h.h.h.h.h.h.' }),
  clip({ id: 'epic-stage-lights', title: 'Stage Lights', moods: ['epic', 'stage', 'dance'], bpm: 140, bars: 2, wave: 'sawtooth',
    melody: [69,69,72,69, 76,74,72,69, 67,67,71,67, 74,72,71,67], bass: [45,45,0,45, 41,41,0,41, 43,43,0,43, 40,40,0,40], drums: 'khskhskhskhskhsk' }),
];
export const getMusicClip = (id: unknown): MusicClip | null =>
  typeof id === 'string' ? musicCatalogue.find(c => c.id === id) ?? null : null;
export const clipDurationSeconds = (c: MusicClip) => (c.bars * 4 * 60) / c.bpm;

// --- Player: synthesized loop playback, started only from a user gesture. ---
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let timer: number | null = null;
let currentId: string | null = null;
export const playingClipId = () => currentId;
const audioCtor = () => typeof AudioContext !== 'undefined' ? AudioContext
  : (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
function noteInto(audio: BaseAudioContext, destination: AudioNode, freq: number, time: number, dur: number, wave: OscillatorType, gainValue: number) {
  const osc = audio.createOscillator(); const gain = audio.createGain();
  osc.type = wave; osc.frequency.value = freq;
  gain.gain.setValueAtTime(gainValue, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
  osc.connect(gain).connect(destination);
  osc.start(time); osc.stop(time + dur + 0.02);
}
function drumInto(audio: BaseAudioContext, destination: AudioNode, kind: string, time: number) {
  if (kind === '.') return;
  if (kind === 'h') { noteInto(audio, destination, 6000, time, 0.03, 'square', 0.015); return; }
  noteInto(audio, destination, kind === 'k' ? 120 : 220, time, kind === 'k' ? 0.16 : 0.09, 'sine', kind === 'k' ? 0.22 : 0.1);
}
/** Schedule a clip loop into any WebAudio destination (speakers or a
 * MediaStreamDestination for video export) for a bounded duration. */
export function scheduleMusicClip(audio: BaseAudioContext, destination: AudioNode, clip: MusicClip, startAt: number, durationSeconds: number): void {
  const step = 60 / clip.bpm / 2;
  const loopSeconds = step * clip.melody.length;
  for (let loopStart = startAt; loopStart < startAt + durationSeconds; loopStart += loopSeconds) {
    clip.melody.forEach((m, i) => { if (m) noteInto(audio, destination, 440 * 2 ** ((m - 69) / 12), loopStart + i * step, step * 0.95, clip.wave, 0.07); });
    clip.bass.forEach((m, i) => { if (m) noteInto(audio, destination, 440 * 2 ** ((m - 69) / 12), loopStart + i * step, step * 0.95, 'triangle', 0.12); });
    [...clip.drums].forEach((d, i) => drumInto(audio, destination, d, loopStart + i * step));
  }
}
/** Render a clip into a MediaStream track for MediaRecorder video export.
 * The stream is silent on the speakers; stop() releases the context. */
export function createMusicStream(clipId: string, durationSeconds: number): { stream: MediaStream; stop: () => void } | null {
  const clip = getMusicClip(clipId);
  const AudioCtor = audioCtor();
  if (!clip || !AudioCtor) return null;
  const audio = new AudioCtor();
  if (typeof audio.createMediaStreamDestination !== 'function') { void audio.close().catch(() => {}); return null; }
  const destination = audio.createMediaStreamDestination();
  const gain = audio.createGain(); gain.gain.value = 0.95; gain.connect(destination);
  if (audio.state === 'suspended') void audio.resume();
  scheduleMusicClip(audio, gain, clip, audio.currentTime + 0.05, durationSeconds + 0.2);
  return {
    stream: destination.stream,
    stop: () => { try { gain.disconnect(); } catch { /* already gone */ } void audio.close().catch(() => {}); },
  };
}
export function playMusic(clipId: string): boolean {
  const found = getMusicClip(clipId);
  const AudioCtor = audioCtor();
  if (!found || !AudioCtor) return false;
  stopMusic();
  ctx ??= new AudioCtor();
  master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
  // iOS Safari starts the context suspended; resume inside the tap gesture.
  if (ctx.state === 'suspended') void ctx.resume();
  currentId = found.id;
  const loopSeconds = clipDurationSeconds(found);
  let next = ctx.currentTime + 0.06;
  scheduleMusicClip(ctx, master, found, next, loopSeconds); next += loopSeconds;
  timer = window.setInterval(() => {
    if (!ctx || !master) return;
    // After backgrounding/sleep, skip missed bars instead of bursting them.
    if (next < ctx.currentTime) next = ctx.currentTime + 0.06;
    while (next < ctx.currentTime + 0.4) { scheduleMusicClip(ctx, master, found, next, loopSeconds); next += loopSeconds; }
  }, 200);
  return true;
}
export function stopMusic(): void {
  if (timer !== null) window.clearInterval(timer);
  timer = null; currentId = null;
  // Disconnecting the master gain silences notes already scheduled ahead,
  // so muting is instant instead of trailing off for a bar.
  if (master) { try { master.disconnect(); } catch { /* already gone */ } master = null; }
}
