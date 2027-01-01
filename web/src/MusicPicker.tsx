import { useEffect, useState } from 'react';
import { musicCatalogue, playMusic, stopMusic } from './music';

/** Choose background music from the PGS Music Library seed catalogue. */
export function MusicPicker({ value, onChange }: { value: string | null; onChange: (clipId: string | null) => void }) {
  const [previewing, setPreviewing] = useState<string | null>(null);
  useEffect(() => () => stopMusic(), []);
  function preview(id: string) {
    if (previewing === id) { stopMusic(); setPreviewing(null); return; }
    if (playMusic(id)) setPreviewing(id);
  }
  return <div className="music-picker">
    <h3>Background music</h3>
    <p className="music-note">From the PGS Music Library — original loops, free for every PGS game.</p>
    <div className="chips" role="group" aria-label="Background music">
      <button aria-pressed={value === null} onClick={() => onChange(null)}>No music</button>
      {musicCatalogue.map(clip => <span key={clip.id} className="music-choice">
        <button aria-pressed={value === clip.id} onClick={() => onChange(clip.id)}>♪ {clip.title}<small>{clip.moods.join(' · ')}</small></button>
        <button aria-label={`${previewing === clip.id ? 'Stop preview of' : 'Preview'} ${clip.title}`} aria-pressed={previewing === clip.id} onClick={() => preview(clip.id)}>{previewing === clip.id ? '■' : '▶'}</button>
      </span>)}
    </div>
    {value && <p className="music-credit">{musicCatalogue.find(c => c.id === value)?.credit}</p>}
  </div>;
}
