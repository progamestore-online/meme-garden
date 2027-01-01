import { characterOutfits, characterPalettes } from './characters';
import type { CharacterRecipe } from './characters';

// Original stylized 2D character rendered from curated presets only.
export function CharacterArt({ recipe, animated = false }: { recipe: CharacterRecipe; animated?: boolean }) {
  const palette = characterPalettes.find(p => p.id === recipe.palette) ?? characterPalettes[0];
  const outfit = characterOutfits.find(o => o.id === recipe.outfit) ?? characterOutfits[0];
  const { skin, hair } = palette;
  const poseTransform = recipe.pose === 'jump' ? 'translate(0 -14)' : recipe.pose === 'dance' ? 'rotate(-6 100 120)' : recipe.pose === 'sit' ? 'translate(0 16)' : '';
  const armLeft = recipe.pose === 'wave' ? 'M64 138 Q40 118 34 92' : recipe.pose === 'dance' ? 'M64 138 Q38 128 30 104' : 'M64 138 Q46 152 44 168';
  const armRight = recipe.pose === 'wave' ? 'M136 138 Q162 112 164 84' : recipe.pose === 'jump' ? 'M136 138 Q164 120 168 96' : recipe.pose === 'dance' ? 'M136 138 Q164 146 172 126' : 'M136 138 Q154 152 156 168';
  const eyes = recipe.expression === 'happy' || recipe.expression === 'sleepy'
    ? <path d="M72 90 Q80 82 88 90 M112 90 Q120 82 128 90" fill="none" stroke="#3a2c28" strokeWidth="4" strokeLinecap="round" />
    : recipe.expression === 'wink'
      ? <g><circle cx="80" cy="88" r="5" fill="#3a2c28" /><path d="M112 88 Q120 82 128 88" fill="none" stroke="#3a2c28" strokeWidth="4" strokeLinecap="round" /></g>
      : recipe.expression === 'starry'
        ? <g fill="#e8a13a"><path d="M80 78 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" /><path d="M120 78 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" /></g>
        : <g fill="#3a2c28"><circle cx="80" cy="88" r={recipe.expression === 'surprised' ? 6 : 5} /><circle cx="120" cy="88" r={recipe.expression === 'surprised' ? 6 : 5} /></g>;
  const mouth = recipe.expression === 'surprised'
    ? <ellipse cx="100" cy="110" rx="7" ry="9" fill="#8a4b3a" />
    : recipe.expression === 'determined'
      ? <path d="M88 112 Q100 106 112 112" fill="none" stroke="#3a2c28" strokeWidth="4" strokeLinecap="round" />
      : recipe.expression === 'sleepy'
        ? <ellipse cx="100" cy="110" rx="5" ry="4" fill="#8a4b3a" />
        : <path d="M86 106 Q100 120 114 106" fill="none" stroke="#3a2c28" strokeWidth="4" strokeLinecap="round" />;
  const ears = recipe.type === 'cat' || recipe.type === 'fox'
    ? <g fill={skin} stroke="#3a2c2833" strokeWidth="2"><path d="M62 62 L56 26 L90 44 Z" /><path d="M138 62 L144 26 L110 44 Z" /></g>
    : recipe.type === 'bunny'
      ? <g fill={skin}><ellipse cx="72" cy="30" rx="12" ry="30" transform="rotate(-10 72 30)" /><ellipse cx="128" cy="30" rx="12" ry="30" transform="rotate(10 128 30)" /><ellipse cx="72" cy="34" rx="5" ry="18" fill="#f4a7b9" transform="rotate(-10 72 34)" /><ellipse cx="128" cy="34" rx="5" ry="18" fill="#f4a7b9" transform="rotate(10 128 34)" /></g>
      : recipe.type === 'bear'
        ? <g fill={skin}><circle cx="60" cy="52" r="16" /><circle cx="140" cy="52" r="16" /><circle cx="60" cy="52" r="7" fill="#f4a7b9" /><circle cx="140" cy="52" r="7" fill="#f4a7b9" /></g>
        : recipe.type === 'robot'
          ? <g stroke="#8a97a5" strokeWidth="5" strokeLinecap="round"><path d="M100 44 V22" fill="none" /><circle cx="100" cy="16" r="7" fill="#f4d35e" stroke="none" /><path d="M52 84 H40 M148 84 H160" /></g>
          : <g><path d="M100 46 Q96 24 78 16 Q98 12 104 32 Q112 12 130 18 Q112 28 106 46 Z" fill="#7fb069" /></g>;
  const hairShape = recipe.hair === 'tuft'
    ? <path d="M58 78 Q62 40 100 38 Q138 40 142 78 Q124 56 100 58 Q76 56 58 78 Z" fill={hair} />
    : recipe.hair === 'bob'
      ? <path d="M52 116 Q44 40 100 36 Q156 40 148 116 L132 116 Q138 66 100 60 Q62 66 68 116 Z" fill={hair} />
      : recipe.hair === 'spiky'
        ? <path d="M56 76 L66 40 L82 58 L94 32 L106 56 L122 36 L132 60 L144 48 L142 78 Q120 58 100 60 Q78 58 56 76 Z" fill={hair} />
        : recipe.hair === 'long'
          ? <path d="M50 150 Q40 38 100 34 Q160 38 150 150 L132 150 Q140 64 100 58 Q60 64 68 150 Z" fill={hair} />
          : recipe.hair === 'bun'
            ? <g fill={hair}><circle cx="100" cy="30" r="16" /><path d="M58 76 Q64 42 100 40 Q136 42 142 76 Q122 56 100 58 Q78 56 58 76 Z" /></g>
            : null;
  const accessory = recipe.accessory === 'bow'
    ? <g fill="#f15bb5"><path d="M126 48 L104 36 Q100 52 104 64 Z" /><path d="M126 48 L148 36 Q152 52 148 64 Z" /><circle cx="126" cy="50" r="6" fill="#d63384" /></g>
    : recipe.accessory === 'glasses'
      ? <g fill="none" stroke="#3a2c28" strokeWidth="4"><circle cx="80" cy="88" r="15" /><circle cx="120" cy="88" r="15" /><path d="M95 88 H105" /></g>
      : recipe.accessory === 'headphones'
        ? <g><path d="M54 92 Q54 40 100 38 Q146 40 146 92" fill="none" stroke="#4361ee" strokeWidth="8" /><rect x="42" y="84" width="18" height="30" rx="8" fill="#4361ee" /><rect x="140" y="84" width="18" height="30" rx="8" fill="#4361ee" /></g>
        : recipe.accessory === 'scarf'
          ? <path d="M66 128 Q100 142 134 128 L138 146 Q100 160 62 146 Z" fill="#e63946" />
          : recipe.accessory === 'flower'
            ? <g fill="#ffb4a2"><circle cx="140" cy="58" r="7" /><circle cx="152" cy="66" r="7" /><circle cx="146" cy="78" r="7" /><circle cx="134" cy="76" r="7" /><circle cx="132" cy="64" r="7" /><circle cx="142" cy="67" r="5" fill="#f4d35e" /></g>
            : null;
  return <div className={`art character-art${animated ? ` char-anim-${recipe.animation}` : ''}`} role="img" aria-label={`${recipe.name}, your character`}>
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="104" r="88" fill={palette.bg} />
      <g transform={poseTransform}>
        <path d={armLeft} fill="none" stroke={skin} strokeWidth="13" strokeLinecap="round" />
        <path d={armRight} fill="none" stroke={skin} strokeWidth="13" strokeLinecap="round" />
        {recipe.outfit === 'dress'
          ? <path d="M72 126 L128 126 L146 184 L54 184 Z" fill={outfit.color} />
          : <path d="M64 184 L68 128 Q100 116 132 128 L136 184 Z" fill={outfit.color} />}
        <path d="M68 146 Q100 156 132 146 L133 162 Q100 172 67 162 Z" fill={outfit.accent} opacity=".85" />
        {ears}
        {recipe.type === 'robot'
          ? <rect x="54" y="44" width="92" height="84" rx="20" fill={skin} />
          : <circle cx="100" cy="88" r="47" fill={skin} />}
        {recipe.type === 'fox' && <path d="M66 104 Q100 140 134 104 Q126 134 100 136 Q74 134 66 104 Z" fill="#fff7ed" />}
        <circle cx="68" cy="104" r="8" fill="#f4a7b9" opacity=".7" />
        <circle cx="132" cy="104" r="8" fill="#f4a7b9" opacity=".7" />
        {eyes}{mouth}{hairShape}{accessory}
      </g>
    </svg>
  </div>;
}
