import { useEffect, useState } from 'react';
import { musicCatalogue, playMusic, stopMusic } from './music';

/** Choose background music from the PGS Music Library seed catalogue.
 * Tapping a clip selects it and previews it, so selection is audible and visible. */
export function MusicPicker({ value, onChange }: { value: string | null; onChange: (clipId: string | null) => void }) {
  const [previewing, setPreviewing] = useState<string | null>(null);
  const [mood, setMood] = useState<string>('all');
  const moods = ['all', 'k-pop', 'aggressive', 'dance', 'cute', 'chill', 'romantic', 'funny', 'epic'];
  const shown = mood === 'all' ? musicCatalogue : musicCatalogue.filter(c => c.moods.includes(mood));
  useEffect(() => () => stopMusic(), []);
  function preview(id: string) {
    if (previewing === id) { stopMusic(); setPreviewing(null); return; }
    if (playMusic(id)) setPreviewing(id);
  }
  function select(id: string) {
    onChange(id);
    if (playMusic(id)) setPreviewing(id);
  }
  function clear() {
    onChange(null);
    stopMusic();
    setPreviewing(null);
  }
  const selected = musicCatalogue.find(c => c.id === value);
  return <div className="music-picker">
    <h3>♪ Background music</h3>
    <p className="music-note">Tap a clip to select and hear it. From the PGS Music Library — original loops, free for every PGS game.</p>
    <div className="music-moods" role="group" aria-label="Music style">
      {moods.map(m => <button key={m} type="button" className={`music-mood${mood === m ? ' selected' : ''}`}
        aria-pressed={mood === m} onClick={() => setMood(m)}>{m === 'all' ? 'All' : m}</button>)}
    </div>
    <div className="music-grid" role="group" aria-label="Background music">
      <button type="button" className="music-none" aria-pressed={value === null} onClick={clear}>
        {value === null ? '✓ ' : ''}No music
      </button>
      {shown.map(clip => <span key={clip.id} className={`music-choice${value === clip.id ? ' selected' : ''}`}>
        <button type="button" className="music-select" aria-pressed={value === clip.id}
          aria-label={`Select ${clip.title} as background music`}
          onClick={() => select(clip.id)}>
          <span>{value === clip.id ? '✓ ' : '♪ '}{clip.title}</span>
          <small>{value === clip.id ? 'Selected · ' : ''}{clip.moods.join(' · ')}</small>
        </button>
        <button type="button" className="music-preview"
          aria-label={`${previewing === clip.id ? 'Stop preview of' : 'Preview'} ${clip.title}`}
          aria-pressed={previewing === clip.id} onClick={() => preview(clip.id)}>
          {previewing === clip.id ? '■' : '▶'}
        </button>
      </span>)}
    </div>
    {selected && <p className="music-credit" role="status">♪ {selected.title} will play with your meme. {selected.credit}</p>}
  </div>;
}
