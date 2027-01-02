import { characterHairColors, characterOutfits, characterPalettes, characterSkinTones } from './characters';
import type { CharacterRecipe } from './characters';

// Original stylized 2D character rendered from curated presets only.
// Recipe v2 defaults (palette skin/hair, classic eyes/mouth, pink blush,
// auto ears, no tail/shoes/prop, palette scene, no frame/aura) reproduce
// the v1 rendering exactly.
const INK = '#3a2c28';
export function CharacterArt({ recipe, animated = false }: { recipe: CharacterRecipe; animated?: boolean }) {
  const palette = characterPalettes.find(p => p.id === recipe.palette) ?? characterPalettes[0];
  const outfit = characterOutfits.find(o => o.id === recipe.outfit) ?? characterOutfits[0];
  const skinTone = characterSkinTones.find(s => s.id === recipe.skin);
  const hairTone = characterHairColors.find(c => c.id === recipe.hairColor);
  const typeSkin = recipe.type === 'frog' || recipe.type === 'lily-frog' ? '#8fce6e' : recipe.type === 'ghost' ? '#eef2ff'
    : recipe.type === 'panda' ? '#fff8f0' : recipe.type === 'penguin' || recipe.type === 'penguin-idol' ? '#46536e'
    : recipe.type === 'plush-bunny' ? '#a8dcc8' : recipe.type === 'bow-kitty' ? '#fff3e6'
    : recipe.type === 'sea-sponge' ? '#7fd8c9' : recipe.type === 'honey-bear' ? '#d9a05b'
    : recipe.type === 'star-sprite' ? '#ffe89a' : recipe.type === 'dumpling' ? '#fff1dc' : palette.skin;
  const skin = skinTone && skinTone.color ? skinTone.color : typeSkin;
  const hair = hairTone && hairTone.color ? hairTone.color : palette.hair;
  const faceSkin = (recipe.type === 'penguin' || recipe.type === 'penguin-idol') && !(skinTone && skinTone.color) ? '#fff8f0' : skin;
  const poseTransform = recipe.pose === 'jump' ? 'translate(0 -14)' : recipe.pose === 'dance' ? 'rotate(-6 100 120)'
    : recipe.pose === 'twirl' ? 'rotate(6 100 120)' : recipe.pose === 'sit' ? 'translate(0 16)' : '';
  const armLeft = recipe.pose === 'wave' || recipe.pose === 'peace' ? 'M64 138 Q40 118 34 92'
    : recipe.pose === 'dance' || recipe.pose === 'heart' ? 'M64 138 Q38 112 52 84'
    : recipe.pose === 'jump' || recipe.pose === 'twirl' ? 'M64 138 Q40 124 32 100' : 'M64 138 Q46 152 44 168';
  const armRight = recipe.pose === 'wave' ? 'M136 138 Q162 112 164 84'
    : recipe.pose === 'heart' ? 'M136 138 Q162 112 148 84'
    : recipe.pose === 'peace' ? 'M136 138 Q158 116 162 92'
    : recipe.pose === 'jump' || recipe.pose === 'twirl' ? 'M136 138 Q164 120 168 96'
    : recipe.pose === 'dance' ? 'M136 138 Q164 146 172 126' : 'M136 138 Q154 152 156 168';

  const classicEyes = recipe.expression === 'happy' || recipe.expression === 'sleepy' || recipe.expression === 'laughing' || recipe.expression === 'shy'
    ? <path d="M72 90 Q80 82 88 90 M112 90 Q120 82 128 90" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
    : recipe.expression === 'wink'
      ? <g><circle cx="80" cy="88" r="5" fill={INK} /><path d="M112 88 Q120 82 128 88" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" /></g>
      : recipe.expression === 'starry' || recipe.expression === 'love'
        ? <g fill={recipe.expression === 'love' ? '#e75480' : '#e8a13a'}>
            {recipe.expression === 'love'
              ? <><path d="M80 96 C66 84 72 70 80 78 C88 70 94 84 80 96Z" /><path d="M120 96 C106 84 112 70 120 78 C128 70 134 84 120 96Z" /></>
              : <><path d="M80 78 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" /><path d="M120 78 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" /></>}
          </g>
        : <g fill={INK}><circle cx="80" cy="88" r={recipe.expression === 'surprised' ? 6 : 5} /><circle cx="120" cy="88" r={recipe.expression === 'surprised' ? 6 : 5} /></g>;
  const eyes = recipe.eyes === 'classic' ? classicEyes
    : recipe.eyes === 'shine'
      ? <g><circle cx="80" cy="88" r="7" fill={INK} /><circle cx="120" cy="88" r="7" fill={INK} />
          <circle cx="83" cy="85" r="2.4" fill="#fff" /><circle cx="123" cy="85" r="2.4" fill="#fff" /></g>
      : recipe.eyes === 'heart'
        ? <g fill="#e75480"><path d="M80 96 C66 84 72 70 80 78 C88 70 94 84 80 96Z" /><path d="M120 96 C106 84 112 70 120 78 C128 70 134 84 120 96Z" /></g>
        : recipe.eyes === 'star'
          ? <g fill="#e8a13a"><path d="M80 78 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" /><path d="M120 78 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" /></g>
          : recipe.eyes === 'dot'
            ? <g fill={INK}><circle cx="80" cy="88" r="3.4" /><circle cx="120" cy="88" r="3.4" /></g>
            : <g stroke={INK} strokeWidth="3.4" strokeLinecap="round" fill="none">
                <path d="M71 92 Q80 82 89 92 M73 84 L68 78 M87 84 L92 78" />
                <path d="M111 92 Q120 82 129 92 M113 84 L108 78 M127 84 L132 78" /></g>;
  const classicMouth = recipe.expression === 'surprised'
    ? <ellipse cx="100" cy="110" rx="7" ry="9" fill="#8a4b3a" />
    : recipe.expression === 'determined'
      ? <path d="M88 112 Q100 106 112 112" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      : recipe.expression === 'sleepy' || recipe.expression === 'shy'
        ? <ellipse cx="100" cy="110" rx="5" ry="4" fill="#8a4b3a" />
        : recipe.expression === 'laughing'
          ? <path d="M84 104 Q100 126 116 104 Q100 112 84 104Z" fill="#8a4b3a" />
          : <path d="M86 106 Q100 120 114 106" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />;
  const mouth = (recipe.type === 'penguin' || recipe.type === 'penguin-idol') && recipe.mouth === 'classic'
    ? <path d="M90 104 L110 104 L100 116 Z" fill="#f0a13a" />
    : recipe.mouth === 'classic' ? classicMouth
    : recipe.mouth === 'open-smile' ? <path d="M85 103 Q100 124 115 103 Q100 111 85 103Z" fill="#8a4b3a" />
    : recipe.mouth === 'cat' ? <path d="M100 106 Q94 114 86 108 M100 106 Q106 114 114 108" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
    : recipe.mouth === 'grin' ? <g><rect x="86" y="103" width="28" height="11" rx="5" fill="#fff" stroke={INK} strokeWidth="3" /><path d="M93 103 V114 M100 103 V114 M107 103 V114" stroke={INK} strokeWidth="2" /></g>
    : recipe.mouth === 'pout' ? <ellipse cx="100" cy="110" rx="6" ry="4.4" fill="#e75480" />
    : <ellipse cx="100" cy="110" rx="5.4" ry="6.6" fill="#8a4b3a" />;
  const blush = recipe.blush === 'none' ? null
    : recipe.blush === 'freckles'
      ? <g fill="#c98a5e"><circle cx="66" cy="102" r="1.8" /><circle cx="73" cy="106" r="1.8" /><circle cx="61" cy="107" r="1.8" />
          <circle cx="134" cy="102" r="1.8" /><circle cx="127" cy="106" r="1.8" /><circle cx="139" cy="107" r="1.8" /></g>
      : <><circle cx="68" cy="104" r="8" fill={recipe.blush === 'peach' ? '#ffb59e' : '#f4a7b9'} opacity=".7" />
          <circle cx="132" cy="104" r="8" fill={recipe.blush === 'peach' ? '#ffb59e' : '#f4a7b9'} opacity=".7" />
          {recipe.blush === 'sparkle' && <g fill="#f4d35e"><path d="M62 92 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z" /><path d="M138 92 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z" /></g>}</>;

  const earKind = recipe.ears === 'auto'
    ? recipe.type === 'cat' || recipe.type === 'fox' || recipe.type === 'bow-kitty' ? 'cat' : recipe.type === 'bunny' ? 'bunny'
      : recipe.type === 'plush-bunny' ? 'floppy' : recipe.type === 'lily-frog' ? 'lily'
      : recipe.type === 'bear' || recipe.type === 'honey-bear' ? 'bear' : recipe.type === 'panda' ? 'panda'
      : recipe.type === 'robot' ? 'antenna' : recipe.type === 'sprout' ? 'sprout' : 'none'
    : recipe.ears;
  const ears = earKind === 'cat'
    ? <g fill={skin} stroke="#3a2c2833" strokeWidth="2"><path d="M62 62 L56 26 L90 44 Z" /><path d="M138 62 L144 26 L110 44 Z" /></g>
    : earKind === 'bunny'
      ? <g fill={skin}><ellipse cx="72" cy="30" rx="12" ry="30" transform="rotate(-10 72 30)" /><ellipse cx="128" cy="30" rx="12" ry="30" transform="rotate(10 128 30)" /><ellipse cx="72" cy="34" rx="5" ry="18" fill="#f4a7b9" transform="rotate(-10 72 34)" /><ellipse cx="128" cy="34" rx="5" ry="18" fill="#f4a7b9" transform="rotate(10 128 34)" /></g>
      : earKind === 'bear' || earKind === 'panda'
        ? <g fill={earKind === 'panda' ? INK : skin}><circle cx="60" cy="52" r="16" /><circle cx="140" cy="52" r="16" />
            {earKind === 'bear' && <><circle cx="60" cy="52" r="7" fill="#f4a7b9" /><circle cx="140" cy="52" r="7" fill="#f4a7b9" /></>}</g>
        : earKind === 'floppy'
          ? <g fill="#7fc4ab"><path d="M70 52 Q44 40 40 84 Q38 116 56 122 Q70 96 74 62Z" />
              <path d="M130 52 Q158 36 164 66 Q168 92 150 104 Q136 84 128 62Z" />
              <path d="M58 62 Q48 88 54 108" fill="none" stroke="#f4a7b9" strokeWidth="7" strokeLinecap="round" />
              <path d="M142 58 Q152 76 148 94" fill="none" stroke="#f4a7b9" strokeWidth="7" strokeLinecap="round" /></g>
          : earKind === 'lily'
            ? <g><path d="M56 52 Q100 22 146 50 Q118 66 100 58 Q76 68 56 52Z" fill="#57a773" />
                <g fill="#f7a8c4"><circle cx="138" cy="44" r="6" /><circle cx="148" cy="50" r="6" /><circle cx="142" cy="58" r="6" /><circle cx="132" cy="56" r="6" /></g>
                <circle cx="140" cy="51" r="4" fill="#f4d35e" /></g>
        : earKind === 'horns'
          ? <g fill="#f4d35e" stroke="#d9a441" strokeWidth="2"><path d="M64 52 Q52 30 60 14 Q74 28 76 48Z" /><path d="M136 52 Q148 30 140 14 Q126 28 124 48Z" /></g>
          : earKind === 'halo'
            ? <ellipse cx="100" cy="26" rx="26" ry="7" fill="none" stroke="#f4d35e" strokeWidth="5" />
            : earKind === 'antenna'
              ? <g stroke="#8a97a5" strokeWidth="5" strokeLinecap="round"><path d="M100 44 V22" fill="none" /><circle cx="100" cy="16" r="7" fill="#f4d35e" stroke="none" /><path d="M52 84 H40 M148 84 H160" /></g>
              : earKind === 'sprout'
                ? <g><path d="M100 46 Q96 24 78 16 Q98 12 104 32 Q112 12 130 18 Q112 28 106 46 Z" fill="#7fb069" /></g>
                : null;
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
            : recipe.hair === 'twin-tails'
              ? <g fill={hair}><path d="M58 78 Q62 40 100 38 Q138 40 142 78 Q124 56 100 58 Q76 56 58 78 Z" />
                  <path d="M56 62 Q34 96 42 140 Q58 128 60 92Z" /><path d="M144 62 Q166 96 158 140 Q142 128 140 92Z" />
                  <circle cx="57" cy="60" r="6" fill="#f15bb5" /><circle cx="143" cy="60" r="6" fill="#f15bb5" /></g>
              : recipe.hair === 'ponytail'
                ? <g fill={hair}><path d="M58 78 Q62 40 100 38 Q138 40 142 78 Q124 56 100 58 Q76 56 58 78 Z" />
                    <path d="M138 48 Q168 84 156 138 Q140 104 134 66Z" /><circle cx="137" cy="47" r="6" fill="#f15bb5" /></g>
                : recipe.hair === 'curly'
                  ? <g fill={hair}><circle cx="66" cy="58" r="15" /><circle cx="84" cy="44" r="16" /><circle cx="104" cy="42" r="16" />
                      <circle cx="124" cy="46" r="15" /><circle cx="138" cy="62" r="14" /><circle cx="58" cy="78" r="12" /><circle cx="144" cy="80" r="12" /></g>
                  : recipe.hair === 'side-sweep'
                    ? <path d="M56 82 Q58 38 104 36 Q144 40 144 76 Q116 52 84 60 Q64 66 56 82Z" fill={hair} />
                    : null;
  const accessory = recipe.accessory === 'bow'
    ? <g fill="#f15bb5"><path d="M126 48 L104 36 Q100 52 104 64 Z" /><path d="M126 48 L148 36 Q152 52 148 64 Z" /><circle cx="126" cy="50" r="6" fill="#d63384" /></g>
    : recipe.accessory === 'glasses'
      ? <g fill="none" stroke={INK} strokeWidth="4"><circle cx="80" cy="88" r="15" /><circle cx="120" cy="88" r="15" /><path d="M95 88 H105" /></g>
      : recipe.accessory === 'headphones'
        ? <g><path d="M54 92 Q54 40 100 38 Q146 40 146 92" fill="none" stroke="#4361ee" strokeWidth="8" /><rect x="42" y="84" width="18" height="30" rx="8" fill="#4361ee" /><rect x="140" y="84" width="18" height="30" rx="8" fill="#4361ee" /></g>
        : recipe.accessory === 'scarf'
          ? <path d="M66 128 Q100 142 134 128 L138 146 Q100 160 62 146 Z" fill="#e63946" />
          : recipe.accessory === 'flower'
            ? <g fill="#ffb4a2"><circle cx="140" cy="58" r="7" /><circle cx="152" cy="66" r="7" /><circle cx="146" cy="78" r="7" /><circle cx="134" cy="76" r="7" /><circle cx="132" cy="64" r="7" /><circle cx="142" cy="67" r="5" fill="#f4d35e" /></g>
            : recipe.accessory === 'crown'
              ? <g fill="#f4d35e" stroke="#d9a441" strokeWidth="2"><path d="M76 44 L82 24 L94 38 L100 20 L106 38 L118 24 L124 44Z" />
                  <circle cx="100" cy="40" r="3.4" fill="#e75480" stroke="none" /></g>
              : recipe.accessory === 'star-clip'
                ? <path d="M134 52 l3.4 7.4 8 1 -5.8 5.6 1.4 8 -7 -3.8 -7 3.8 1.4 -8 -5.8 -5.6 8 -1z" fill="#f4d35e" stroke="#d9a441" strokeWidth="1.6" />
                : recipe.accessory === 'earmuffs'
                  ? <g><path d="M54 88 Q56 42 100 40 Q144 42 146 88" fill="none" stroke="#e5989b" strokeWidth="7" />
                      <circle cx="50" cy="92" r="14" fill="#ffb4c8" /><circle cx="150" cy="92" r="14" fill="#ffb4c8" /></g>
                  : recipe.accessory === 'beret'
                    ? <g fill="#a03d63"><ellipse cx="104" cy="42" rx="42" ry="14" transform="rotate(-7 104 42)" /><circle cx="104" cy="28" r="4" /></g>
                    : null;
  const tail = recipe.tail === 'none' ? null
    : recipe.tail === 'puff' ? <circle cx="140" cy="168" r="15" fill="#fff7ed" stroke="#e8dcc8" strokeWidth="2" />
    : recipe.tail === 'ribbon' ? <g fill="#f15bb5"><path d="M132 164 L112 152 Q110 168 114 180Z" /><path d="M132 164 L152 152 Q156 168 150 180Z" /><circle cx="132" cy="166" r="5" fill="#d63384" /></g>
    : <path d={recipe.tail === 'devil' ? 'M132 172 Q164 168 168 138' : 'M130 174 Q166 164 162 124'}
        fill="none" stroke={recipe.tail === 'fox' ? '#e8873a' : recipe.tail === 'devil' ? '#c6453c' : skin}
        strokeWidth={recipe.tail === 'fox' ? 17 : 10} strokeLinecap="round" />;
  const shoes = recipe.shoes === 'none' || recipe.type === 'ghost' || recipe.type === 'star-sprite' ? null
    : <g>
        <ellipse cx="80" cy="190" rx="17" ry="7" fill={recipe.shoes === 'boots' ? '#6b4632' : recipe.shoes === 'mary-janes' ? INK : recipe.shoes === 'slippers' ? '#ffb4c8' : '#ffffff'} stroke="#00000022" />
        <ellipse cx="120" cy="190" rx="17" ry="7" fill={recipe.shoes === 'boots' ? '#6b4632' : recipe.shoes === 'mary-janes' ? INK : recipe.shoes === 'slippers' ? '#ffb4c8' : '#ffffff'} stroke="#00000022" />
        {recipe.shoes === 'sneakers' && <g stroke="#ef476f" strokeWidth="3"><path d="M66 188 H94 M106 188 H134" /></g>}
        {recipe.shoes === 'platforms' && <g fill="#b565d8"><rect x="62" y="192" width="36" height="6" rx="3" /><rect x="102" y="192" width="36" height="6" rx="3" /></g>}
      </g>;
  const prop = recipe.prop === 'none' ? null
    : recipe.prop === 'lightstick'
      ? <g transform="rotate(18 158 150)"><rect x="154" y="146" width="8" height="34" rx="4" fill="#4a4a6a" />
          <circle cx="158" cy="132" r="17" fill="#ffd6ec" stroke="#f15bb5" strokeWidth="3" />
          <path d="M158 122 l3 6.4 7 .8 -5.2 4.8 1.4 6.9 -6.2 -3.5 -6.2 3.5 1.4 -6.9 -5.2 -4.8 7 -.8z" fill="#f15bb5" /></g>
      : recipe.prop === 'mic'
        ? <g transform="rotate(24 156 152)"><rect x="152" y="148" width="8" height="32" rx="4" fill={INK} />
            <circle cx="156" cy="136" r="13" fill="#8a97a5" /><path d="M145 132 H167 M145 140 H167" stroke="#5c6a76" strokeWidth="2.4" /></g>
        : recipe.prop === 'camera'
          ? <g><rect x="136" y="140" width="42" height="30" rx="6" fill={INK} /><circle cx="157" cy="155" r="9" fill="#4cc9f0" stroke="#fff" strokeWidth="3" />
              <rect x="146" y="133" width="14" height="8" rx="2" fill={INK} /></g>
          : recipe.prop === 'bubble-tea'
            ? <g><path d="M142 142 L148 180 L170 180 L176 142Z" fill="#f6d7a8" stroke="#d9a441" strokeWidth="2" />
                <path d="M142 142 H176 L174 154 H144Z" fill="#fff3df" /><path d="M162 142 L172 118" stroke="#e75480" strokeWidth="5" strokeLinecap="round" />
                <g fill="#4a3226"><circle cx="152" cy="172" r="4" /><circle cx="163" cy="174" r="4" /><circle cx="158" cy="165" r="4" /></g></g>
            : recipe.prop === 'book'
              ? <g><path d="M138 146 Q152 138 166 146 V176 Q152 168 138 176Z" fill="#fff9ed" stroke="#65978a" strokeWidth="3" />
                  <path d="M152 142 V172" stroke="#65978a" strokeWidth="2.4" /></g>
              : recipe.prop === 'balloon'
                ? <g><path d="M158 150 Q150 128 158 112" fill="none" stroke="#8a97a5" strokeWidth="2" />
                    <ellipse cx="158" cy="92" rx="20" ry="24" fill="#ef476f" /><ellipse cx="150" cy="82" rx="6" ry="9" fill="#ffffff88" /></g>
                : <g transform="rotate(-24 150 158)"><ellipse cx="146" cy="166" rx="20" ry="16" fill="#d98a4a" />
                    <circle cx="146" cy="164" r="7" fill="#6b4632" /><rect x="158" y="128" width="7" height="34" rx="3" fill="#8a5a33" /></g>;
  const sceneBg = recipe.scene === 'palette' ? <circle cx="100" cy="104" r="88" fill={palette.bg} />
    : <g>
        <clipPath id={`scene-${recipe.scene}`}><circle cx="100" cy="104" r="88" /></clipPath>
        <g clipPath={`url(#scene-${recipe.scene})`}>
          <rect x="12" y="16" width="176" height="176" fill={
            recipe.scene === 'stage' ? '#2b2d5c' : recipe.scene === 'garden' ? '#dff2d8' : recipe.scene === 'sky' ? '#cfe9ff'
            : recipe.scene === 'night' ? '#1d2440' : recipe.scene === 'cafe' ? '#f6e3ce' : recipe.scene === 'beach' ? '#ffe9b8' : '#2a1a4a'} />
          {recipe.scene === 'stage' && <g><path d="M40 16 L84 150 L116 150 L160 16 L128 16 L100 96 L72 16Z" fill="#f4d35e" opacity=".28" />
            <g fill="#ffd6ec"><circle cx="34" cy="40" r="3" /><circle cx="166" cy="40" r="3" /><circle cx="50" cy="24" r="2.4" /><circle cx="150" cy="24" r="2.4" /></g>
            <rect x="12" y="168" width="176" height="24" fill="#1c1e42" /></g>}
          {recipe.scene === 'garden' && <g><circle cx="162" cy="42" r="15" fill="#ffd93d" />
            <path d="M12 168 Q60 140 104 164 Q150 186 188 160 L188 192 L12 192Z" fill="#9ed08a" />
            <g fill="#f28bb4"><circle cx="38" cy="164" r="5" /><circle cx="160" cy="172" r="5" /><circle cx="56" cy="178" r="4" /></g></g>}
          {recipe.scene === 'sky' && <g fill="#ffffff"><ellipse cx="52" cy="52" rx="26" ry="12" /><ellipse cx="148" cy="38" rx="22" ry="10" />
            <ellipse cx="160" cy="150" rx="28" ry="12" opacity=".8" /><ellipse cx="40" cy="166" rx="24" ry="11" opacity=".8" /></g>}
          {recipe.scene === 'night' && <g><path d="M158 30 a17 17 0 1 0 12 30 a13.4 13.4 0 1 1 -12 -30Z" fill="#ffe9a8" />
            <g fill="#fff"><circle cx="40" cy="44" r="2.4" /><circle cx="76" cy="28" r="2" /><circle cx="118" cy="52" r="2.2" /><circle cx="30" cy="96" r="2" /><circle cx="172" cy="104" r="2.2" /></g></g>}
          {recipe.scene === 'cafe' && <g><rect x="24" y="34" width="52" height="58" rx="6" fill="#fff3df" stroke="#c98a5e" strokeWidth="4" />
            <path d="M50 34 V92 M24 63 H76" stroke="#c98a5e" strokeWidth="3" /><rect x="12" y="170" width="176" height="22" fill="#c98a5e" /></g>}
          {recipe.scene === 'beach' && <g><circle cx="44" cy="44" r="16" fill="#ffd93d" />
            <path d="M12 150 Q50 134 88 150 Q126 166 164 150 Q180 143 188 150 L188 192 L12 192Z" fill="#7fd1e8" />
            <path d="M12 172 Q60 158 108 172 Q152 184 188 170 L188 192 L12 192Z" fill="#ffe3a3" /></g>}
          {recipe.scene === 'arcade' && <g fill="none" strokeWidth="3">
            <circle cx="42" cy="48" r="14" stroke="#4cc9f0" /><path d="M150 34 l14 24 h-28z" stroke="#f15bb5" />
            <rect x="28" y="140" width="24" height="24" stroke="#f4d35e" /><path d="M156 140 h22 M167 129 v22" stroke="#7bf1a8" /></g>}
        </g>
      </g>;
  const auraPts: [number, number][] = [[36, 60], [164, 56], [28, 118], [172, 122], [58, 26], [144, 24], [44, 162], [158, 166]];
  const aura = recipe.aura === 'none' ? null
    : <g className="char-aura">{auraPts.map(([x, y], i) => recipe.aura === 'hearts'
        ? <path key={i} transform={`translate(${x} ${y}) scale(.62)`} d="M0 7 C-11 -3 -6 -13 0 -6 C6 -13 11 -3 0 7Z" fill="#f28bb4" opacity=".85" />
        : recipe.aura === 'bubbles'
          ? <circle key={i} cx={x} cy={y} r={5 + (i % 3) * 2} fill="#bfe6ff" opacity=".55" stroke="#ffffff" strokeWidth="1.4" />
          : recipe.aura === 'confetti'
            ? <rect key={i} x={x - 4} y={y - 2} width="9" height="4.6" rx="2" transform={`rotate(${i * 37} ${x} ${y})`}
                fill={['#ef476f', '#f4d35e', '#4cc9f0', '#7bf1a8'][i % 4]} opacity=".9" />
            : <path key={i} transform={`translate(${x} ${y})`} fill={recipe.aura === 'stars' ? '#f4d35e' : '#ffd6ec'}
                d="M0 -8 l2 5.4 5.8.6 -4.3 3.9 1.2 5.7 L0 9.6 l-4.7 3 1.2 -5.7 -4.3 -3.9 5.8 -.6z" />)}</g>;
  const body = recipe.type === 'ghost'
    ? <path d="M64 184 L66 128 Q100 114 134 128 L136 184 L124 172 L112 184 L100 172 L88 184 L76 172Z" fill={outfit.color} opacity=".94" />
    : recipe.outfit === 'dress'
      ? <path d="M72 126 L128 126 L146 184 L54 184 Z" fill={outfit.color} />
      : <path d="M64 184 L68 128 Q100 116 132 128 L136 184 Z" fill={outfit.color} />;
  return <div className={`art character-art frame-${recipe.frame}${animated ? ` char-anim-${recipe.animation} char-speed-${recipe.speed ?? 'normal'}` : ''}`} role="img" aria-label={`${recipe.name}, your character`}>
    <svg viewBox="0 0 200 200" aria-hidden="true">
      {sceneBg}
      <g transform={poseTransform}>
        {tail}
        <path d={armLeft} fill="none" stroke={skin} strokeWidth="13" strokeLinecap="round" />
        <path d={armRight} fill="none" stroke={skin} strokeWidth="13" strokeLinecap="round" />
        {recipe.pose === 'peace' && <path d="M162 92 L156 76 M162 92 L170 78" stroke={skin} strokeWidth="6" strokeLinecap="round" fill="none" />}
        {body}
        <path d="M68 146 Q100 156 132 146 L133 162 Q100 172 67 162 Z" fill={outfit.accent} opacity=".85" />
        {(recipe.type === 'penguin' || recipe.type === 'penguin-idol') && <ellipse cx="100" cy="158" rx="24" ry="26" fill="#fff8f0" opacity=".92" />}
        {recipe.type === 'honey-bear' && <ellipse cx="100" cy="162" rx="22" ry="20" fill="#f6ddba" opacity=".9" />}
        {ears}
        {recipe.type === 'star-sprite' && <path d="M100 22 L118 62 L161 66 L128 94 L139 137 L100 113 L61 137 L72 94 L39 66 L82 62Z" fill="#ffd93d" stroke="#e8a13a" strokeWidth="3" strokeLinejoin="round" />}
        {recipe.type === 'robot'
          ? <rect x="54" y="44" width="92" height="84" rx="20" fill={skin} />
          : recipe.type === 'sea-sponge'
            ? <rect x="52" y="42" width="96" height="92" rx="30" fill={faceSkin} />
            : recipe.type === 'dumpling'
              ? <ellipse cx="100" cy="92" rx="54" ry="44" fill={faceSkin} />
              : recipe.type === 'bow-kitty' || recipe.type === 'lily-frog'
                ? <ellipse cx="100" cy="90" rx="52" ry="44" fill={faceSkin} />
                : <circle cx="100" cy="88" r="47" fill={faceSkin} />}
        {recipe.type === 'fox' && <path d="M66 104 Q100 140 134 104 Q126 134 100 136 Q74 134 66 104 Z" fill="#fff7ed" />}
        {recipe.type === 'panda' && <g fill={INK} opacity=".88"><ellipse cx="79" cy="88" rx="11" ry="13" transform="rotate(-16 79 88)" />
          <ellipse cx="121" cy="88" rx="11" ry="13" transform="rotate(16 121 88)" /></g>}
        {(recipe.type === 'frog' || recipe.type === 'lily-frog') && <g fill={skin}><circle cx="72" cy="48" r="13" /><circle cx="128" cy="48" r="13" /></g>}
        {recipe.type === 'sea-sponge' && <g fill="#4fb3a4" opacity=".55"><circle cx="64" cy="62" r="6" /><circle cx="138" cy="58" r="5" />
          <circle cx="60" cy="112" r="5" /><circle cx="142" cy="116" r="7" /><circle cx="100" cy="52" r="4" /></g>}
        {recipe.type === 'honey-bear' && <g><ellipse cx="100" cy="106" rx="21" ry="15" fill="#f6ddba" />
          <ellipse cx="100" cy="99" rx="7" ry="5" fill="#6b4632" /></g>}
        {recipe.type === 'plush-bunny' && <g><ellipse cx="100" cy="108" rx="18" ry="13" fill="#eafaf2" />
          <path d="M100 100 c-3-4-10-1-8 4 c1 4 8 7 8 7 c0 0 7-3 8-7 c2-5-5-8-8-4Z" fill="#e75480" />
          <rect x="62" y="112" width="15" height="13" rx="3" fill="#f7a8c4" transform="rotate(-12 69 118)" />
          <path d="M64 114 l11 9 M75 114 l-11 9" stroke="#fff" strokeWidth="2" /></g>}
        {blush}
        {eyes}{recipe.type === 'panda' && recipe.eyes === 'classic' && <g fill="#fff"><circle cx="82" cy="85" r="1.8" /><circle cx="122" cy="85" r="1.8" /></g>}{mouth}
        {recipe.type === 'plush-bunny' && <rect x="95" y="112" width="10" height="11" rx="3" fill="#fff" stroke="#d8cfc4" strokeWidth="1.6" />}
        {recipe.type === 'bow-kitty' && <g><g stroke="#c9a68a" strokeWidth="2.6" strokeLinecap="round">
            <path d="M52 96 L34 92 M54 106 L37 108 M148 96 L166 92 M146 106 L163 108" /></g>
          <path d="M64 42 L38 26 Q32 46 42 62Z M64 42 L92 28 Q98 48 86 62Z" fill="#3fbfae" />
          <path d="M67 42 l2 4.6 5 .6 -3.7 3.4 1 4.9 -4.3-2.5 -4.3 2.5 1-4.9 -3.7-3.4 5-.6z" fill="#fff3b0" /></g>}
        {recipe.type === 'dumpling' && <g fill="none" stroke="#e8c39a" strokeWidth="4" strokeLinecap="round">
            <path d="M64 62 Q72 46 84 56 Q90 42 100 52 Q110 42 116 56 Q128 46 136 62" /></g>}
        {recipe.type === 'sea-sponge' && <g fill="none" stroke="#bfe9ff" strokeWidth="2.4"><circle cx="156" cy="52" r="7" /><circle cx="168" cy="70" r="5" /><circle cx="44" cy="66" r="5" /></g>}
        {recipe.type === 'lily-frog' && <g fill="#2e6f5e"><path d="M100 132 L82 122 L82 142Z M100 132 L118 122 L118 142Z" /><circle cx="100" cy="132" r="5" fill="#f4d35e" /></g>}
        {hairShape}{accessory}{prop}{shoes}
      </g>
      {aura}
    </svg>
  </div>;
}
