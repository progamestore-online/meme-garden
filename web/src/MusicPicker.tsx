import { Icon } from './Icon';
import { useEffect, useState } from 'react';
import { musicCatalogue, playMusic, stopMusic } from './music';

/** Choose background music from the PGS Music Library seed catalogue.
 * Collapsed to a single compact bar by default so the category/mood
 * selectors never obstruct the main content; expanding reveals a
 * single-row mood rail and an internally scrolling clip grid.
 * Tapping a clip selects it and previews it, so selection is audible and visible. */
export function MusicPicker({ value, onChange }: { value: string | null; onChange: (clipId: string | null) => void }) {
  const [previewing, setPreviewing] = useState<string | null>(null);
  const [mood, setMood] = useState<string>('all');
  const [open, setOpen] = useState(false);
  const moods = ['all', 'k-pop', 'aggressive', 'edm', 'dance', 'cute', 'chill', 'romantic', 'funny', 'epic', 'trot', 'cheer', 'waltz', 'phonk', 'afrobeat'];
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
  return <div className={`music-picker${open ? ' open' : ''}`}>
    <button type="button" className="music-toggle" aria-expanded={open}
      aria-label={`Background music: ${selected ? selected.title : 'none selected'}. ${open ? 'Hide' : 'Choose'} music`}
      onClick={() => setOpen(o => !o)}>
      <span><Icon name="music" size={18} /> Background music</span>
      <strong>{selected ? selected.title : 'No music'}</strong>
      <span aria-hidden="true">{open ? '▴' : '▾'}</span>
    </button>
    {open && <div className="music-body">
      <p className="music-note">Tap a clip to select and hear it. From the PGS Music Library — original loops, free for every PGS game.</p>
      <div className="music-moods chip-rail" role="group" aria-label="Music style">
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
            <Icon name={previewing === clip.id ? 'pause' : 'play'} size={18} />
          </button>
        </span>)}
      </div>
      {selected && <p className="music-credit" role="status">♪ {selected.title} will play with your meme. {selected.credit}</p>}
    </div>}
  </div>;
}
