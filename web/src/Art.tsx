import { artAssets } from './artAssets';
import { CharacterArt } from './CharacterArt';
import { mascotPresets } from './characters';
const label = (id: string) => id.replace(/-/g, ' ');
export function Art({ id }: { id: string }) {
  const mascot = mascotPresets.find(m => m.id === id);
  if (mascot) return <CharacterArt recipe={mascot.recipe} />;
  if (/^(?:(?:bp|illit|bm|bts|skz|ive|lsf|aes|aespa|kat|kse|cor|crt|cortis|iu|ch|cha|chungha)-[a-z0-9-]+|iu|chungha)$/.test(id)) return <div className="art art-kpop" role="img" aria-label={`${label(id)} fan art`}><img className="art-kpop-bg" src={`/art/kpop/${id}.webp`} alt="" aria-hidden="true" /><img className="art-kpop-img" src={`/art/kpop/${id}.webp`} alt="" /></div>;
  return <div className={`art art-${id}`} aria-label={`${artAssets[id] ?? label(id)} illustration`} role="img">
    <svg viewBox="0 0 200 130" aria-hidden="true">
      {(id === 'cat' || id === 'dog') && <g><ellipse cx="100" cy="78" rx="48" ry="39" fill="#f4b67d"/><path d={id === 'cat' ? 'M62 62 L63 21 L89 44 M111 44 L137 21 L138 62' : 'M64 43 Q36 26 47 83 L64 73 M136 43 Q164 26 153 83 L136 73'} fill="#e59369" stroke="#754937" strokeWidth="4" strokeLinejoin="round"/><circle cx="84" cy="72" r="4" fill="#493a35"/><circle cx="116" cy="72" r="4" fill="#493a35"/><path d="M94 85 Q100 94 106 85" fill="none" stroke="#754937" strokeWidth="4" strokeLinecap="round"/></g>}
      {id === 'pizza' && <g><path d="M42 35 Q100 12 158 35 L100 116 Z" fill="#ffd873" stroke="#cb814d" strokeWidth="6" strokeLinejoin="round"/><path d="M42 35 Q100 12 158 35" fill="none" stroke="#eaa36c" strokeWidth="13" strokeLinecap="round"/><circle cx="85" cy="53" r="8" fill="#e77a69"/><circle cx="116" cy="55" r="8" fill="#e77a69"/><circle cx="100" cy="81" r="8" fill="#e77a69"/></g>}
      {id === 'pancake' && <g><ellipse cx="100" cy="101" rx="67" ry="12" fill="#fff"/><path d="M45 75 V91 Q100 115 155 91 V75" fill="#d99159"/><ellipse cx="100" cy="75" rx="55" ry="17" fill="#f4c77d"/><path d="M49 57 V72 Q100 95 151 72 V57" fill="#df9f5e"/><ellipse cx="100" cy="57" rx="51" ry="16" fill="#f8d391"/><rect x="91" y="45" width="20" height="12" rx="3" fill="#ffe88e"/></g>}
      {id === 'pencil' && <g transform="rotate(38 100 65)"><rect x="82" y="20" width="36" height="80" rx="5" fill="#f8c75e"/><path d="M82 100 L100 122 L118 100" fill="#e6ad80"/><path d="M94 115 L100 122 L106 115" fill="#55483e"/><path d="M82 35 H118" stroke="#ed8f80" strokeWidth="12"/></g>}
      {id === 'book' && <g><path d="M100 108 Q72 90 40 98 V30 Q72 22 100 39 Q128 22 160 30 V98 Q128 90 100 108Z" fill="#fff9ed" stroke="#65978a" strokeWidth="5" strokeLinejoin="round"/><path d="M100 39 V108 M53 48 Q70 45 87 53 M113 53 Q130 45 147 48 M53 64 Q70 61 87 69 M113 69 Q130 61 147 64" fill="none" stroke="#a6c8b4" strokeWidth="3"/></g>}
    </svg>
  </div>;
}
