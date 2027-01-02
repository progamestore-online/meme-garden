import { describe, it, expect } from 'vitest';
import { musicCatalogue, getMusicClip, clipDurationSeconds } from './music';
describe('PGS Music Library seed catalogue', () => {
  it('has at least 8 clips across moods with unique ids', () => {
    expect(musicCatalogue.length).toBe(31);
    expect(new Set(musicCatalogue.map(c => c.id)).size).toBe(musicCatalogue.length);
    const moods = new Set(musicCatalogue.flatMap(c => c.moods));
    for (const m of ['k-pop','aggressive','cute','chill','dramatic','quiz','romantic','funny','epic','city-pop','synthwave','acoustic','rnb','festival','lofi','trot','cheer','waltz','phonk','afrobeat','night']) expect(moods.has(m)).toBe(true);
  });
  it('every clip is a well-formed loop with licence and credit', () => {
    for (const c of musicCatalogue) {
      expect(c.melody).toHaveLength(c.bars * 8);
      expect(c.bass).toHaveLength(c.bars * 8);
      expect(c.drums).toHaveLength(c.bars * 8);
      expect(c.licence).toBeTruthy(); expect(c.credit).toBeTruthy(); expect(c.source).toBeTruthy();
      expect(clipDurationSeconds(c)).toBeGreaterThan(2);
      expect(clipDurationSeconds(c)).toBeLessThan(20);
    }
  });
  it('includes the twenty-three rendered K-pop tracks streaming from the platform library', () => {
    const streamed = musicCatalogue.filter(c => c.streamUrl);
    expect(streamed.map(c => c.id)).toEqual([
      'kpop-soda-pop-heart', 'kpop-neon-crown', 'kpop-moonlight-drive',
      'kpop-mirrorball-funk', 'kpop-paper-stars', 'kpop-diamond-mode',
      'kpop-venom-heels', 'kpop-blackout-drill', 'kpop-bassline-riot',
      'kpop-midnight-overdrive', 'kpop-chrome-rebellion',
      'kpop-seoul-city-lights', 'kpop-retro-heartbeat', 'kpop-peach-picnic',
      'kpop-velvet-slow-jam', 'kpop-festival-skyline', 'kpop-window-seat-daydream',
      'kpop-trot-pop-parade', 'kpop-midnight-city-drive', 'kpop-cheer-squad',
      'kpop-moon-waltz', 'kpop-phonk-pop-drift', 'kpop-afrobeat-sunshine',
    ]);
    for (const c of streamed) {
      expect(c.streamUrl).toBe(`https://mcp.progamestore.online/v1/music/clips/${c.id}.opus`);
      expect(c.moods).toContain('k-pop');
      expect(['pgs-music-library-kpop-v2','pgs-music-library-kpop-v3','pgs-music-library-kpop-v4','pgs-music-library-kpop-v5']).toContain(c.source);
    }
    // Legacy seed IDs keep working for existing posts.
    expect(getMusicClip('kpop-sparkle-beat')?.streamUrl).toBeUndefined();
  });
  it('looks up clips by id only', () => {
    expect(getMusicClip('kpop-sparkle-beat')?.title).toBe('Sparkle Beat');
    expect(getMusicClip('nope')).toBeNull();
    expect(getMusicClip(42)).toBeNull();
  });
});
