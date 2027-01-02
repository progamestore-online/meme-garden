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
  /** Platform-hosted rendered track (PGS Music Library). Played when reachable;
   * the synth recipe below is the offline/pre-deploy fallback. */
  streamUrl?: string;
}
const clip = (c: Omit<MusicClip, 'licence' | 'credit' | 'source'> & { source?: string }): MusicClip => ({
  source: c.streamUrl ? 'pgs-music-library-kpop-v2' : 'pgs-music-library-seed-v1',
  ...c,
  licence: 'Original work for ProGameStore — free for all PGS games',
  credit: 'Original track composed for the PGS Music Library',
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
  clip({ id: 'kpop-soda-pop-heart', title: 'Soda Pop Heart', moods: ['k-pop', 'bubblegum', 'cute', 'upbeat'], bpm: 124, bars: 2, wave: 'square',
    melody: [76,0,79,0,81,0,79,76,74,0,79,0,83,0,81,79], bass: [48,0,48,0,43,0,43,0,45,0,45,0,41,0,41,0], drums: 'khshkhshkhshkhsh',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-soda-pop-heart.opus' }),
  clip({ id: 'kpop-neon-crown', title: 'Neon Crown', moods: ['k-pop', 'girl-crush', 'edm', 'comeback', 'dance'], bpm: 128, bars: 2, wave: 'sawtooth',
    melody: [78,0,78,81,80,78,76,0,74,0,78,0,81,83,81,0], bass: [42,42,42,42,38,38,38,38,40,40,40,40,37,37,37,37], drums: 'khskhskhskhskhsk',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-neon-crown.opus' }),
  clip({ id: 'kpop-moonlight-drive', title: 'Moonlight Drive', moods: ['k-pop', 'dreamy', 'synth-pop', 'chill', 'romantic'], bpm: 104, bars: 2, wave: 'triangle',
    melody: [76,0,0,74,72,0,74,0,71,0,72,0,76,0,79,0], bass: [45,0,0,0,41,0,0,0,43,0,0,0,40,0,0,0], drums: 'k.h.k.h.k.h.k.h.',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-moonlight-drive.opus' }),
  clip({ id: 'kpop-mirrorball-funk', title: 'Mirrorball Funk', moods: ['k-pop', 'disco', 'funky', 'dance', 'upbeat'], bpm: 116, bars: 2, wave: 'square',
    melody: [81,80,81,0,76,78,81,0,83,81,78,0,76,74,76,0], bass: [45,0,57,0,45,0,55,57,40,0,52,0,40,0,50,52], drums: 'khshkhshkhshkhsh',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-mirrorball-funk.opus' }),
  clip({ id: 'kpop-paper-stars', title: 'Paper Stars', moods: ['k-pop', 'ballad', 'emotional', 'piano', 'romantic'], bpm: 72, bars: 2, wave: 'sine',
    melody: [79,0,76,0,74,0,72,0,76,0,79,0,81,0,79,0], bass: [48,0,0,0,45,0,0,0,41,0,0,0,43,0,0,0], drums: 'k.......s.......',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-paper-stars.opus' }),
  clip({ id: 'kpop-diamond-mode', title: 'Diamond Mode', moods: ['k-pop', 'trap', 'hip-hop', 'girl-crush', 'dance'], bpm: 140, bars: 2, wave: 'sawtooth',
    melody: [74,74,77,0,76,74,72,0,70,74,77,0,76,0,74,0], bass: [38,0,0,38,0,0,41,0,34,0,0,34,0,0,37,0], drums: 'k.h.s.h.k.h.s.hh',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-diamond-mode.opus' }),
  clip({ id: 'kpop-venom-heels', title: 'Venom Heels', moods: ['k-pop', 'aggressive', 'hard', 'girl-crush', 'edm', 'comeback', 'dance'], bpm: 130, bars: 2, wave: 'sawtooth',
    melody: [78, 78, 81, 80, 78, 76, 74, 0, 74, 78, 81, 0, 83, 81, 80, 0], bass: [42, 0, 42, 0, 38, 0, 38, 0, 40, 0, 40, 0, 37, 0, 37, 0], drums: 'khskhskhskhskhsk', source: 'pgs-music-library-kpop-v3',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-venom-heels.opus' }),
  clip({ id: 'kpop-blackout-drill', title: 'Blackout Drill', moods: ['k-pop', 'aggressive', 'hard', 'trap', 'drill', 'hip-hop', 'girl-crush'], bpm: 142, bars: 2, wave: 'sawtooth',
    melody: [74, 72, 74, 0, 77, 76, 74, 0, 70, 72, 74, 0, 72, 0, 69, 0], bass: [38, 0, 0, 41, 0, 0, 38, 0, 34, 0, 0, 37, 0, 0, 33, 0], drums: 'k.h.h.h.s.h.h.hh', source: 'pgs-music-library-kpop-v3',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-blackout-drill.opus' }),
  clip({ id: 'kpop-bassline-riot', title: 'Bassline Riot', moods: ['k-pop', 'aggressive', 'hard', 'dubstep', 'edm', 'drop', 'dance'], bpm: 140, bars: 2, wave: 'sawtooth',
    melody: [79, 77, 75, 0, 74, 75, 77, 0, 79, 82, 81, 0, 79, 77, 75, 0], bass: [43, 0, 0, 0, 39, 0, 0, 0, 41, 0, 0, 0, 38, 0, 0, 0], drums: 'k.h.h.h.s.h.k.hh', source: 'pgs-music-library-kpop-v3',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-bassline-riot.opus' }),
  clip({ id: 'kpop-midnight-overdrive', title: 'Midnight Overdrive', moods: ['k-pop', 'aggressive', 'hard', 'dnb', 'drum-and-bass', 'dance', 'comeback'], bpm: 174, bars: 2, wave: 'sawtooth',
    melody: [81, 79, 76, 0, 74, 76, 79, 0, 81, 84, 83, 0, 81, 79, 76, 0], bass: [33, 0, 33, 0, 29, 0, 29, 0, 31, 0, 31, 0, 28, 0, 28, 0], drums: 'khshkhshkhshkhsh', source: 'pgs-music-library-kpop-v3',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-midnight-overdrive.opus' }),
  clip({ id: 'kpop-chrome-rebellion', title: 'Chrome Rebellion', moods: ['k-pop', 'aggressive', 'hard', 'rock', 'guitar', 'comeback', 'dance'], bpm: 150, bars: 2, wave: 'sawtooth',
    melody: [76, 79, 83, 0, 81, 79, 76, 0, 74, 76, 79, 0, 78, 76, 74, 0], bass: [40, 40, 40, 40, 36, 36, 36, 36, 38, 38, 38, 38, 35, 35, 35, 35], drums: 'khskhskhskhskhsk', source: 'pgs-music-library-kpop-v3',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-chrome-rebellion.opus' }),
  clip({ id: 'kpop-seoul-city-lights', title: 'Seoul City Lights', moods: ['k-pop', 'city-pop', 'dance', 'upbeat', 'retro', 'romantic'], bpm: 108, bars: 2, wave: 'triangle',
    melody: [78, 0, 81, 0, 83, 0, 81, 78, 76, 0, 74, 0, 78, 0, 81, 0], bass: [50, 0, 62, 0, 50, 0, 57, 0, 47, 0, 59, 0, 47, 0, 54, 0], drums: 'khshkhshkhshkhsh', source: 'pgs-music-library-kpop-v4',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-seoul-city-lights.opus' }),
  clip({ id: 'kpop-retro-heartbeat', title: 'Retro Heartbeat', moods: ['k-pop', 'synthwave', 'retro', 'dance', 'dreamy', 'night'], bpm: 112, bars: 2, wave: 'sawtooth',
    melody: [76, 0, 79, 81, 79, 0, 76, 0, 74, 0, 77, 76, 74, 0, 0, 0], bass: [45, 45, 45, 45, 41, 41, 41, 41, 43, 43, 43, 43, 40, 40, 40, 40], drums: 'khskhskhskhskhsk', source: 'pgs-music-library-kpop-v4',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-retro-heartbeat.opus' }),
  clip({ id: 'kpop-peach-picnic', title: 'Peach Picnic', moods: ['k-pop', 'acoustic', 'cute', 'happy', 'pet', 'upbeat'], bpm: 100, bars: 2, wave: 'sine',
    melody: [79, 76, 72, 0, 74, 76, 79, 0, 81, 79, 76, 0, 74, 0, 72, 0], bass: [48, 0, 55, 0, 43, 0, 50, 0, 45, 0, 52, 0, 41, 0, 48, 0], drums: 'k.h.k.h.k.h.k.h.', source: 'pgs-music-library-kpop-v4',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-peach-picnic.opus' }),
  clip({ id: 'kpop-velvet-slow-jam', title: 'Velvet Slow Jam', moods: ['k-pop', 'rnb', 'slow-jam', 'romantic', 'chill', 'slow'], bpm: 84, bars: 2, wave: 'triangle',
    melody: [74, 0, 0, 72, 69, 0, 0, 0, 71, 0, 0, 0, 74, 0, 0, 0], bass: [38, 0, 0, 0, 50, 0, 45, 0, 43, 0, 0, 0, 55, 0, 50, 0], drums: 'k...h...s...h...', source: 'pgs-music-library-kpop-v4',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-velvet-slow-jam.opus' }),
  clip({ id: 'kpop-festival-skyline', title: 'Festival Skyline', moods: ['k-pop', 'festival', 'edm', 'dance', 'epic', 'upbeat', 'stage'], bpm: 128, bars: 2, wave: 'sawtooth',
    melody: [79, 84, 83, 0, 81, 79, 76, 0, 77, 81, 84, 0, 83, 0, 79, 0], bass: [36, 0, 48, 0, 43, 0, 55, 0, 45, 0, 57, 0, 41, 0, 53, 0], drums: 'khskhskhskhskhsk', source: 'pgs-music-library-kpop-v4',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-festival-skyline.opus' }),
  clip({ id: 'kpop-window-seat-daydream', title: 'Window Seat Daydream', moods: ['k-pop', 'lofi', 'chill', 'calm', 'study', 'dreamy'], bpm: 84, bars: 2, wave: 'triangle',
    melody: [69, 0, 0, 0, 72, 0, 71, 0, 67, 0, 0, 0, 69, 0, 0, 0], bass: [41, 0, 0, 0, 48, 0, 0, 0, 40, 0, 0, 0, 47, 0, 0, 0], drums: 'k...h...s...h...', source: 'pgs-music-library-kpop-v4',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-window-seat-daydream.opus' }),
  clip({ id: 'kpop-trot-pop-parade', title: 'Trot Pop Parade', moods: ['k-pop', 'trot', 'retro', 'happy', 'dance', 'upbeat'], bpm: 132, bars: 2, wave: 'square',
    melody: [74, 0, 78, 0, 81, 0, 78, 76, 74, 0, 71, 0, 74, 0, 78, 0], bass: [38, 0, 45, 0, 38, 0, 45, 0, 35, 0, 42, 0, 35, 0, 42, 0], drums: 'khshkhshkhshkhsh', source: 'pgs-music-library-kpop-v5',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-trot-pop-parade.opus' }),
  clip({ id: 'kpop-midnight-city-drive', title: 'Midnight City Drive', moods: ['k-pop', 'city-pop', 'night', 'drive', 'chill', 'romantic'], bpm: 102, bars: 2, wave: 'triangle',
    melody: [74, 0, 0, 72, 69, 0, 0, 0, 70, 0, 0, 0, 74, 0, 0, 0], bass: [38, 0, 0, 50, 0, 0, 48, 0, 43, 0, 0, 55, 0, 0, 53, 0], drums: 'khshkhshkhshkhsh', source: 'pgs-music-library-kpop-v5',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-midnight-city-drive.opus' }),
  clip({ id: 'kpop-cheer-squad', title: 'Cheer Squad Chant', moods: ['k-pop', 'cheer', 'upbeat', 'happy', 'dance', 'stage'], bpm: 150, bars: 2, wave: 'square',
    melody: [72, 72, 76, 0, 79, 76, 72, 0, 74, 74, 77, 0, 76, 0, 74, 0], bass: [36, 0, 36, 0, 36, 0, 36, 0, 41, 0, 41, 0, 41, 0, 41, 0], drums: 'khskhskhskhskhsk', source: 'pgs-music-library-kpop-v5',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-cheer-squad.opus' }),
  clip({ id: 'kpop-moon-waltz', title: 'Moon Waltz', moods: ['k-pop', 'waltz', 'ballad', 'romantic', 'dreamy', 'slow'], bpm: 96, bars: 2, wave: 'sine',
    melody: [77, 0, 0, 76, 0, 74, 0, 0, 72, 0, 70, 0, 72, 0, 74, 0], bass: [41, 0, 53, 0, 53, 0, 38, 0, 50, 0, 50, 0, 34, 0, 46, 0], drums: 'k..h..h.k..h..h.', source: 'pgs-music-library-kpop-v5',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-moon-waltz.opus' }),
  clip({ id: 'kpop-phonk-pop-drift', title: 'Phonk Pop Drift', moods: ['k-pop', 'phonk', 'drift', 'hard', 'dance', 'night'], bpm: 140, bars: 2, wave: 'sawtooth',
    melody: [86, 86, 89, 0, 86, 84, 82, 0, 86, 86, 91, 0, 89, 0, 86, 0], bass: [38, 0, 0, 38, 0, 0, 38, 0, 38, 0, 0, 38, 0, 0, 41, 0], drums: 'k.h.h.h.s.h.h.hh', source: 'pgs-music-library-kpop-v5',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-phonk-pop-drift.opus' }),
  clip({ id: 'kpop-afrobeat-sunshine', title: 'Afrobeat Sunshine', moods: ['k-pop', 'afrobeat', 'dance', 'happy', 'upbeat', 'summer'], bpm: 104, bars: 2, wave: 'triangle',
    melody: [77, 76, 72, 0, 74, 77, 79, 0, 81, 79, 77, 0, 76, 0, 74, 0], bass: [41, 0, 0, 41, 0, 53, 0, 0, 51, 0, 0, 41, 0, 48, 0, 53], drums: 'k.h.k.h.k.h.k.h.', source: 'pgs-music-library-kpop-v5',
    streamUrl: 'https://mcp.progamestore.online/v1/music/clips/kpop-afrobeat-sunshine.opus' }),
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
// Rendered platform tracks are fetched/decoded once and looped as audio
// buffers; until the platform route is deployed (or offline) playback falls
// back to the clip's synth recipe so selection always makes sound.
const bufferCache = new Map<string, Promise<AudioBuffer | null>>();
let playToken = 0;
let bufferSource: AudioBufferSourceNode | null = null;
function loadBuffer(clip: MusicClip): Promise<AudioBuffer | null> {
  if (!clip.streamUrl || !ctx) return Promise.resolve(null);
  let pending = bufferCache.get(clip.id);
  if (!pending) {
    const audio = ctx;
    pending = fetch(clip.streamUrl)
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
      .then(data => audio.decodeAudioData(data))
      .catch(() => null);
    bufferCache.set(clip.id, pending);
  }
  return pending;
}
export function playMusic(clipId: string): boolean {
  const found = getMusicClip(clipId);
  const AudioCtor = audioCtor();
  if (!found || !AudioCtor) return false;
  stopMusic();
  const token = ++playToken;
  ctx ??= new AudioCtor();
  master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
  if (ctx.state === 'suspended') void ctx.resume();
  currentId = found.id;
  const startSynth = () => {
    if (token !== playToken || !ctx || !master) return;
    const loopSeconds = clipDurationSeconds(found);
    let next = ctx.currentTime + 0.06;
    scheduleMusicClip(ctx, master, found, next, loopSeconds); next += loopSeconds;
    timer = window.setInterval(() => {
      if (!ctx || !master) return;
      if (next < ctx.currentTime) next = ctx.currentTime + 0.06;
      while (next < ctx.currentTime + 0.4) { scheduleMusicClip(ctx, master, found, next, loopSeconds); next += loopSeconds; }
    }, 200);
  };
  if (found.streamUrl) {
    void loadBuffer(found).then(buffer => {
      if (token !== playToken || !ctx || !master) return;
      if (!buffer) { startSynth(); return; }
      bufferSource = ctx.createBufferSource();
      bufferSource.buffer = buffer; bufferSource.loop = true;
      bufferSource.connect(master); bufferSource.start();
    });
  } else startSynth();
  return true;
}
export function stopMusic(): void {
  playToken++;
  if (timer !== null) window.clearInterval(timer);
  timer = null; currentId = null;
  if (bufferSource) { try { bufferSource.stop(); } catch { /* already stopped */ } bufferSource = null; }
  if (master) { try { master.disconnect(); } catch { /* already gone */ } master = null; }
}
