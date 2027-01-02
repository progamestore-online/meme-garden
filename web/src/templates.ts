// CapCut-style post templates: versioned animated scenes with cast slots.
// Cast is substituted from the celebrity fan-art library, pet/topic art, or
// the user's own designed characters (#5). Dialogue is curated fictional
// fan-POV lines only — no free typing and no real-person quotes.
import registry from '../../content/kpop-registry.v1.json';
import { mascotPresets, validateCharacterSnapshot } from './characters';
import type { CharacterSnapshot } from './characters';
import { getLibraryRecord } from './kpopLibrary';
import type { ExportPayload } from './exporter';

export type SlotKind = 'celebrity' | 'pet' | 'own' | 'any';
export type CastSnapshot =
  | { kind: 'celebrity' | 'pet'; artId: string }
  | { kind: 'own'; character: CharacterSnapshot };
export type TemplateSlot = { id: string; role: string; kind: SlotKind; defaultArtId: string };
export type TemplateLine = { id: string; text: string };
export type TemplateStep = {
  id: string; slotId: string | null; layout: 'left' | 'right' | 'center' | 'duo' | 'chat';
  effect: string; beats: number; lines: TemplateLine[]; quizChoices?: string[];
};
export type Template = {
  id: string; version: 1; title: string; category: string; subcategory: string; theme: string; beatMs: number; featured?: boolean; isNew?: boolean;
  slots: TemplateSlot[]; steps: TemplateStep[];
};
export type TemplateRecipe = {
  version: '1'; topicId: 'kpop'; templateId: string; templateVersion: 1;
  cast: Record<string, CastSnapshot>; lines: Record<string, string>; artId: string;
};

// Pets & pals plus the original Meme Garden mascots (distinct designs/names).
export const petArt = [
  { id: 'cat', name: 'Cat' }, { id: 'dog', name: 'Dog' },
  { id: 'pizza', name: 'Pizza pal' }, { id: 'pancake', name: 'Pancake pal' },
  { id: 'pencil', name: 'Pencil pal' }, { id: 'book', name: 'Book pal' },
  ...mascotPresets.map(m => ({ id: m.id, name: m.title })),
];
export const celebrityArt = registry.artworks.map(a => ({ id: a.artId, name: a.depicts, group: a.group }));
const celebrityIds = new Set(celebrityArt.map(a => a.id));
const petIds = new Set<string>(petArt.map(a => a.id));

const L = (...texts: string[]): TemplateLine[] => texts.map((text, i) => ({ id: `l${i + 1}`, text }));
const S = (id: string, slotId: string | null, layout: TemplateStep['layout'], effect: string, lines: TemplateLine[], beats = 2): TemplateStep =>
  ({ id, slotId, layout, effect, beats, lines });

type SlotTuple = [string, string, SlotKind, string];
type StepTuple = [string | null, TemplateStep['layout'], string, string[]];
const mk = (id: string, title: string, category: string, subcategory: string, theme: string, beatMs: number,
  slots: SlotTuple[], steps: StepTuple[]): Template => ({
  id, version: 1, title, category, subcategory, theme, beatMs, isNew: true,
  slots: slots.map(([sid, role, kind, defaultArtId]) => ({ id: sid, role, kind, defaultArtId })),
  steps: steps.map(([slotId, layout, effect, lines], i) =>
    S(`s${i + 1}`, slotId, layout, effect, L(...lines), i === steps.length - 1 ? 3 : 2)),
});

export const templates: Template[] = [
  {
    id: 'fan-meet', version: 1, featured: true, title: 'Fan-Meet Hello', category: 'Conversations', subcategory: 'Fan-meet', theme: 'rose', beatMs: 650,
    slots: [
      { id: 'star', role: 'The star', kind: 'celebrity', defaultArtId: 'bp-jisoo' },
      { id: 'fan', role: 'The fan', kind: 'any', defaultArtId: 'cat' },
    ],
    steps: [
      S('s1', 'fan', 'left', '✿', L('I practised this hello all week…', 'Deep breath. Fan-meet mode: on!', 'Today I finally say hello!')),
      S('s2', 'star', 'right', '♥', L('A fictional hello, just for this fan scene!', 'Welcome to our tiny fan-meet!', 'Sparkle hello, garden style!')),
      S('s3', 'fan', 'left', '✦', L('My fan heart just did a cartwheel!', 'Best day in the garden, ever!', 'I am smiling in every timeline!')),
      S('s4', null, 'duo', '✺ ♥ ✦', L('Fan-meet complete. Core memory saved!', 'Two smiles, one tiny stage!', 'And the garden applauds!'), 3),
    ],
  },
  {
    id: 'interview', version: 1, title: 'Tiny Interview', category: 'Conversations', subcategory: 'Interview', theme: 'sky', beatMs: 700,
    slots: [
      { id: 'guest', role: 'The guest', kind: 'celebrity', defaultArtId: 'illit-wonhee' },
      { id: 'host', role: 'The host', kind: 'any', defaultArtId: 'dog' },
    ],
    steps: [
      S('s1', 'host', 'left', '🎤', L('Welcome to the tiniest interview in the garden!', 'One question, maximum sparkle. Ready?', 'Live from the flower studio!')),
      S('s2', 'host', 'left', '✿', L('What is your garden superpower?', 'Describe your perfect fan day!', 'What makes a comeback day special?')),
      S('s3', 'guest', 'right', '✦', L('In this fictional scene: turning nerves into confetti!', 'A playlist, good friends and a tiny dance!', 'The moment the first beat drops!')),
      S('s4', 'host', 'left', '♥', L('Iconic answer. The flowers agree!', 'And that is our headline!', 'Interview complete, applause please!')),
      S('s5', null, 'duo', '✺', L('Tiny interview, big fan energy!', 'Thanks for watching, garden!', 'See you at the next comeback!'), 3),
    ],
  },
  {
    id: 'group-chat', version: 1, featured: true, title: 'Group Chat Chaos', category: 'Conversations', subcategory: 'Group chat', theme: 'mint', beatMs: 600,
    slots: [
      { id: 'a', role: 'Chat friend 1', kind: 'any', defaultArtId: 'bm-ahyeon' },
      { id: 'b', role: 'Chat friend 2', kind: 'any', defaultArtId: 'cat' },
      { id: 'c', role: 'Chat friend 3', kind: 'any', defaultArtId: 'dog' },
    ],
    steps: [
      S('s1', 'a', 'chat', '💬', L('comeback day. nobody panic', 'new teaser just dropped!!', 'who else is awake for this')),
      S('s2', 'b', 'chat', '✿', L('I am already in my fan outfit', 'playlist is READY', 'screaming in lowercase')),
      S('s3', 'c', 'chat', '♥', L('bringing snacks and lightsticks', 'I made a countdown chart', 'garden watch party at mine')),
      S('s4', 'a', 'chat', '✦', L('this fandom is so organised lol', 'see everyone at the drop!', 'best group chat ever')),
      S('s5', null, 'duo', '✺ ♥ ✦', L('Group chat: undefeated.', 'Fan friends make it better.', 'See you in the next era!'), 3),
    ],
  },
  {
    id: 'duet-stage', version: 1, title: 'Duet Stage Moment', category: 'Stage', subcategory: 'Duet', theme: 'violet', beatMs: 550,
    slots: [
      { id: 'left', role: 'Stage left', kind: 'celebrity', defaultArtId: 'bp-lisa' },
      { id: 'right', role: 'Stage right', kind: 'any', defaultArtId: 'iu-iu' },
    ],
    steps: [
      S('s1', 'left', 'left', '✦', L('Spotlight on. Beat one…', 'Garden stage, here we go!', 'Counting in the sparkle…')),
      S('s2', 'right', 'right', '✿', L('Beat two — your turn to shine!', 'Harmony mode: imaginary but mighty!', 'The flowers are waving along!')),
      S('s3', null, 'duo', '✺', L('Together on the tiny stage!', 'Duet energy: maximum!', 'Two stars, one garden!')),
      S('s4', null, 'center', '♥ ✦ ♥', L('Encore! Encore! (fictional, of course)', 'Take a bow, garden stars!', 'That ending pose though!'), 3),
    ],
  },
  {
    id: 'quiz-battle', version: 1, featured: true, title: 'Quiz Battle', category: 'Games', subcategory: 'Quiz battle', theme: 'lemon', beatMs: 750,
    slots: [
      { id: 'quizmaster', role: 'Quiz master', kind: 'any', defaultArtId: 'book' },
      { id: 'player', role: 'The player', kind: 'any', defaultArtId: 'illit-yunah' },
    ],
    steps: [
      S('s1', 'quizmaster', 'left', '🎤', L('Welcome to Quiz Battle, garden edition!', 'One question. Bragging rights on the line!', 'Brains ready? Lightsticks down!')),
      { ...S('s2', 'quizmaster', 'left', '?', L('Here comes the question…'), 3), quizChoices: ['quiz-group-square-one', 'quiz-group-super-real-me', 'quiz-group-babymons7er', 'quiz-lead-the-album'] },
      S('s3', 'player', 'right', '✿', L('I know this one! Fan brain activated!', 'Thinking… thinking… got it!', 'My playlist knowledge pays off!')),
      S('s4', null, 'duo', '✺ ♥', L('Quiz battle complete — check the Library for the answer!', 'Champion energy either way!', 'Rematch in the K-pop library!'), 3),
    ],
  },
  {
    id: 'photocard-pull', version: 1, featured: true, title: 'Photocard Pull', category: 'Moments', subcategory: 'Photocard pull', theme: 'peach', beatMs: 600,
    slots: [
      { id: 'collector', role: 'The collector', kind: 'any', defaultArtId: 'cat' },
      { id: 'pull', role: 'The dream pull', kind: 'celebrity', defaultArtId: 'bp-rose' },
    ],
    steps: [
      S('s1', 'collector', 'left', '✿', L('One pack. One dream. No pressure…', 'Manifesting my bias today!', 'The album is open, heart is racing…')),
      S('s2', 'collector', 'center', '✦', L('Wait. Is that…?', 'Slowly turning the card…', 'The sparkle is suspicious…')),
      S('s3', 'pull', 'center', '✺', L('Dream pull revealed — fictional fan art edition!', 'The garden gasps!', 'Collector luck: activated!')),
      S('s4', null, 'duo', '♥ ✦ ♥', L('Straight into the binder, front page!', 'Best pull in garden history!', 'Trading? Never. This one is mine!'), 3),
    ],
  },
  {
    id: 'comeback-countdown', version: 1, title: 'Comeback Countdown', category: 'Moments', subcategory: 'Comeback', theme: 'berry', beatMs: 500,
    slots: [
      { id: 'star', role: 'The comeback star', kind: 'celebrity', defaultArtId: 'bm-ruka' },
      { id: 'fan', role: 'The counting fan', kind: 'any', defaultArtId: 'dog' },
    ],
    steps: [
      S('s1', 'fan', 'left', '3', L('Three…', 'Countdown started!', 'Teasers everywhere…')),
      S('s2', 'fan', 'left', '2', L('Two…', 'Playlist on standby!', 'Fan outfit: ready!')),
      S('s3', 'fan', 'left', '1', L('One…!', 'Here it comes!', 'Deep breath, garden!')),
      S('s4', 'star', 'center', '✺', L('Comeback day in our fictional garden!', 'New era, same tiny stage!', 'The beat drops — fan mode on!')),
      S('s5', null, 'duo', '♥ ✦ ♥', L('Streaming party starts now!', 'Comeback complete. Replay!', 'Garden charts: number one in our hearts!'), 3),
    ],
  },
  {
    id: 'pet-chat', version: 1, title: 'Pet Reaction Chat', category: 'Pets & pals', subcategory: 'Pet chat', theme: 'mint', beatMs: 620,
    slots: [
      { id: 'pet', role: 'The pet', kind: 'pet', defaultArtId: 'cat' },
      { id: 'human', role: 'The human', kind: 'any', defaultArtId: 'illit-moka' },
    ],
    steps: [
      S('s1', 'human', 'right', '💬', L('Guess what today is… comeback day!', 'I made you a tiny fan scarf!', 'Ready for our watch party?')),
      S('s2', 'pet', 'chat', '🐾', L('mrrp. (translation: obviously yes)', 'purr mode: maximum volume', 'I sat on the playlist. It is mine now.')),
      S('s3', 'human', 'right', '♥', L('Best co-fan in the whole garden!', 'You get the front-row cushion!', 'Officially a bias-wrecker now!')),
      S('s4', null, 'duo', '✿ ♥ ✿', L('Pet-approved fandom.', 'Two fans, one sofa, zero skips.', 'Garden watch party: success!'), 3),
    ],
  },
  // --- Expansion pack: 13 more scenes, same engine, data-driven. ---
  mk('video-call', 'Video Call Surprise', 'Conversations', 'Video call', 'sky', 620,
    [['caller', 'The caller', 'any', 'cat'], ['star', 'On screen', 'celebrity', 'ive-wonyoung']],
    [['caller', 'left', '📱', ['Calling my favourite fan friend…', 'Video call in 3, 2, 1…', 'Hope the wifi is fan-strong today!']],
     ['star', 'right', '✿', ['A fictional surprise appearance!', 'Hello from the tiny screen!', 'Sparkle connection established!']],
     ['caller', 'left', '♥', ['Best call ever, screenshot in my heart!', 'I am waving with both hands!', 'Fan-call dreams do come true here!']],
     [null, 'duo', '✺ ♥', ['Call ended. Core memory saved!', 'Same time next comeback?', 'Garden video call: success!']]]),
  mk('solo-spotlight', 'Solo Spotlight', 'Stage', 'Solo spotlight', 'violet', 580,
    [['solo', 'The soloist', 'celebrity', 'bp-jennie'], ['fan', 'Front row fan', 'any', 'dog']],
    [['fan', 'left', '✦', ['One spotlight. One legend. (fictional)', 'Front row, heart ready!', 'The garden holds its breath…']],
     ['solo', 'center', '✺', ['Solo stage in our tiny garden!', 'Every flower is a lightstick now!', 'This fictional moment is mine!']],
     ['fan', 'left', '♥', ['That stage presence though!', 'Encore already, please!', 'Bias status: confirmed again!']],
     [null, 'duo', '♥ ✦ ♥', ['Solo spotlight complete!', 'Take a bow, garden star!', 'Replay button, where are you?']]]),
  mk('encore', 'Encore! Encore!', 'Stage', 'Encore', 'berry', 560,
    [['star', 'The star', 'celebrity', 'bts-jungkook'], ['crowd', 'The crowd', 'any', 'cat']],
    [['crowd', 'left', '✿', ['Encore! Encore! Encore!', 'One more song, garden!', 'We are not leaving yet!']],
     ['star', 'right', '♥', ['You called? Fictional encore incoming!', 'One more tiny stage moment!', 'The garden asked, the garden receives!']],
     ['crowd', 'left', '✦', ['Best fake concert ever!', 'Lightsticks up!', 'This is our whole personality now!']],
     [null, 'duo', '✺', ['Encore complete. Hearts full.', 'See you at the next fictional show!', 'Garden tour: sold out in our dreams!']]]),
  mk('dance-break', 'Dance Break', 'Stage', 'Dance break', 'lemon', 500,
    [['dancer', 'Dance lead', 'celebrity', 'skz-felix'], ['partner', 'Dance partner', 'any', 'illit-iroha']],
    [['dancer', 'left', '✦', ['Beat drops in three…', 'Dance break loading…', 'Garden floor, clear the way!']],
     ['partner', 'right', '✿', ['Matching your energy!', 'Tiny steps, big sparkle!', 'We practised this in the mirror!']],
     [null, 'duo', '✺', ['Synchronised garden groove!', 'Dance break: nailed it!', 'The flowers are doing the wave!']],
     [null, 'center', '♥ ✦', ['Final pose — hold it!', 'Dance crew forever!', 'Encore dance, anyone?']]]),
  mk('guess-song', 'Guess the Song', 'Games', 'Guess the song', 'mint', 700,
    [['host', 'Game host', 'any', 'book'], ['player', 'The player', 'any', 'bm-asa']],
    [['host', 'left', '🎧', ['Three emoji clues. One famous song!', 'Guess the song, garden edition!', 'No humming allowed… maybe a little.']],
     ['host', 'left', '✿', ['Clue time: check the Library trivia!', 'First clue is the hardest!', 'Fan knowledge, activate!']],
     ['player', 'right', '✦', ['I know that intro anywhere!', 'My playlist brain says yes!', 'Answer locked in my heart!']],
     [null, 'duo', '✺ ♥', ['Check the Library for the reveal!', 'Song-guessing champion energy!', 'Rematch with a harder clue!']]]),
  mk('ranking', 'Bias Ranking Reveal', 'Games', 'Ranking', 'peach', 640,
    [['ranker', 'The ranker', 'any', 'cat'], ['bias', 'Number one', 'celebrity', 'aes-karina']],
    [['ranker', 'left', '✿', ['My ranking is ready. No debates!', 'Top three was impossible…', 'The envelope, please!']],
     ['ranker', 'left', '✦', ['In third place: everyone. Tied.', 'Second place broke my heart a little.', 'And number one is…']],
     ['bias', 'center', '✺', ['Fictional number one, garden approved!', 'Bias wrecker? Bias keeper!', 'The ranking has spoken!']],
     [null, 'duo', '♥', ['Ranking complete. Friendships intact.', 'Ask me again tomorrow, it changes!', 'Everyone is number one really!']]]),
  mk('would-you-rather', 'Would You Rather', 'Games', 'Would-you-rather', 'sky', 680,
    [['asker', 'The asker', 'any', 'dog'], ['chooser', 'The chooser', 'any', 'lsf-chaewon']],
    [['asker', 'left', '?', ['Front row or backstage tour?', 'Photocard pull or concert ticket?', 'Comeback today or comeback tomorrow?']],
     ['chooser', 'right', '✿', ['Impossible choice. Both. Final answer.', 'I choose… the sparkly one!', 'My fan heart says YES to all!']],
     ['asker', 'left', '♥', ['Bold. The garden respects it!', 'That answer deserves confetti!', 'Next impossible question loading…']],
     [null, 'duo', '✺', ['Would-you-rather champion!', 'Same time next week?', 'Garden debates: undefeated!']]]),
  mk('birthday', 'Birthday Surprise', 'Moments', 'Birthday', 'rose', 600,
    [['friend', 'The friend', 'any', 'cat'], ['star', 'Birthday star', 'celebrity', 'illit-minju']],
    [['friend', 'left', '🎂', ['Surprise! Happy fictional birthday!', 'We hid behind the flowers!', 'Cake, confetti and fan love!']],
     ['star', 'right', '♥', ['Best garden surprise ever!', 'Making a tiny wish…', 'You remembered! Sparkle tears!']],
     ['friend', 'left', '✦', ['Blow out the candles!', 'Birthday playlist: on!', 'Group photo in three…']],
     [null, 'duo', '✺ ♥ ✦', ['Birthday complete. Wish saved!', 'Another year of fan joy!', 'Cake for the whole garden!']]]),
  mk('award-win', 'Award Win', 'Moments', 'Award win', 'lemon', 620,
    [['presenter', 'The presenter', 'any', 'book'], ['winner', 'The winner', 'celebrity', 'ive-yujin']],
    [['presenter', 'left', '🏆', ['And the fictional garden award goes to…', 'The envelope is opening…', 'Drumroll from the flowers!']],
     ['winner', 'center', '✺', ['We won?! Garden, we did it!', 'Thank you to every tiny fan!', 'This trophy is going in the binder!']],
     ['presenter', 'left', '♥', ['Speech! Speech!', 'Confetti cannons ready!', 'History made in the garden!']],
     [null, 'duo', '✦ ♥ ✦', ['Award night complete!', 'Encore stage to celebrate!', 'Fans made this moment!']]]),
  mk('pet-talent', 'Pet Talent Show', 'Pets & pals', 'Pet talent show', 'mint', 600,
    [['pet', 'Talent star', 'pet', 'dog'], ['judge', 'The judge', 'any', 'bm-chiquita']],
    [['judge', 'right', '🎤', ['Welcome to the Pet Talent Show!', 'One trick. Maximum cuteness!', 'Judges, scorecards ready!']],
     ['pet', 'chat', '🐾', ['*spins* *bows* *sparkles*', 'woof. (translation: watch this)', 'I practised all morning. Nap included.']],
     ['judge', 'right', '♥', ['Ten out of ten. No notes!', 'The crowd goes mild… then wild!', 'Talent show legend confirmed!']],
     [null, 'duo', '✿ ✺ ✿', ['Pet talent champion!', 'Treats for the winner!', 'See you next season!']]]),
  mk('day-in-life', 'Day in the Life', 'Story', 'Day in the life', 'peach', 660,
    [['star', 'The star', 'any', 'illit-yunah'], ['buddy', 'Day buddy', 'any', 'cat']],
    [['star', 'left', '☀', ['Morning playlist and garden sunshine!', 'Day in my fictional fan life!', 'First mission: breakfast and beats!']],
     ['buddy', 'right', '✿', ['Practice, snacks, repeat!', 'Midday dance break, obviously!', 'Photocard binder check!']],
     ['star', 'left', '♥', ['Evening watch party with my favourite!', 'Today was a tiny adventure!', 'Grateful for this garden day!']],
     [null, 'duo', '✺', ['Day complete. See you tomorrow!', 'Small day, big fan heart!', 'Vlog ended, memories saved!']]]),
  mk('road-trip', 'Fan Road Trip', 'Story', 'Road trip', 'sky', 640,
    [['driver', 'The driver', 'any', 'dog'], ['passenger', 'Co-pilot', 'any', 'skz-han']],
    [['driver', 'left', '🚗', ['Road trip playlist: loaded!', 'Concert city, here we come!', 'Snacks secured. Let us go!']],
     ['passenger', 'right', '✿', ['I am DJ and snack manager!', 'Singalong in three, two…', 'That cloud looks like a lightstick!']],
     ['driver', 'left', '♥', ['Best co-pilot in the garden!', 'Almost there, fan heart racing!', 'This trip is already legendary!']],
     [null, 'duo', '✺ ✦', ['Arrived! Concert mode on!', 'Road trip complete!', 'Same crew next tour!']]]),
  mk('school-day', 'School Day Story', 'Story', 'School day', 'violet', 660,
    [['student', 'The student', 'any', 'crt-keonho'], ['friend', 'School friend', 'any', 'pencil']],
    [['student', 'left', '✿', ['New day, new fan theories at lunch!', 'Notebook full of comeback dates!', 'School garden, best garden!']],
     ['friend', 'right', '✦', ['Trade you a sticker for that photocard!', 'Dance practice after class?', 'Our club poster is finally up!']],
     ['student', 'left', '♥', ['Best school day ever!', 'Friends plus fandom equals perfect!', 'Homework done, playlist on!']],
     [null, 'duo', '✺', ['School day complete!', 'See you at the fan club!', 'Garden class of sparkle!']]]),
  mk('fan-chant', 'Fan Chant Practice', 'Conversations', 'Fan chant', 'rose', 580,
    [['leader', 'Chant leader', 'any', 'cat'], ['fan', 'New fan', 'any', 'illit-moka']],
    [['leader', 'left', '📣', ['Fan chant practice, from the top!', 'Names in order, no mercy!', 'Louder, garden, louder!']],
     ['fan', 'right', '✿', ['I practised in the shower. Twice.', 'My neighbours know the chant now.', 'Ready. Slightly terrified. Ready!']],
     ['leader', 'left', '♥', ['Perfect timing! Concert ready!', 'That was beautiful chaos!', 'The group would be proud. (fictional)']],
     [null, 'duo', '✺ ♥', ['Fan chant mastered!', 'See you in the crowd!', 'Garden chant squad forever!']]]),
  mk('unboxing', 'Album Unboxing', 'Moments', 'Unboxing', 'peach', 620,
    [['fan', 'The fan', 'any', 'dog'], ['pull', 'The pull', 'celebrity', 'bm-ahyeon']],
    [['fan', 'left', '📦', ['Album day. Hands shaking. Totally normal.', 'Sealed copy. Destiny inside.', 'Photocard luck, please activate!']],
     ['fan', 'left', '✿', ['Opening in three, two…', 'The booklet alone is art!', 'I can feel a good pull coming!']],
     ['pull', 'center', '✺', ['Fictional photocard pull of the century!', 'Your bias found you!', 'Binder page one, obviously!']],
     [null, 'duo', '♥ ✦', ['Unboxing complete. Heart full!', 'Trade offers: declined forever!', 'Album shelf upgraded!']]]),
  mk('dance-challenge', 'Dance Challenge', 'Stage', 'Dance challenge', 'lemon', 520,
    [['dancer', 'Challenge star', 'celebrity', 'lsf-chaewon'], ['partner', 'Partner', 'any', 'cat']],
    [['dancer', 'left', '🎵', ['Dance challenge, garden edition!', 'Eight counts. You know the move!', 'Camera rolling in three…']],
     ['partner', 'right', '✿', ['Mirror practice paid off!', 'Matching your energy!', 'Tiny steps, maximum sparkle!']],
     [null, 'duo', '✺', ['Synchronised! Post it!', 'Challenge accepted and completed!', 'The flowers learned the choreo!']],
     [null, 'center', '♥ ✦', ['Final pose — hold!', 'Dance crew forever!', 'Rematch tomorrow?']]]),
  mk('quiz-night', 'Quiz Night Final', 'Games', 'Quiz night', 'violet', 700,
    [['host', 'Quiz host', 'any', 'book'], ['player', 'Finalist', 'any', 'aes-karina']],
    [['host', 'left', '❓', ['Final question. Coins on the line!', 'Quiz night championship point!', 'No pressure. All the pressure.']],
     ['player', 'right', '✦', ['I studied the Library for this!', 'Answer locked. Heart racing!', 'Fan knowledge, do your thing!']],
     ['host', 'left', '♥', ['Correct! Garden champion!', 'That answer deserves confetti!', 'Quiz royalty confirmed!']],
     [null, 'duo', '✺ ♥', ['Quiz night complete!', 'Spend those coins wisely!', 'Rematch next week!']]]),
  mk('lightstick-wave', 'Lightstick Wave', 'Stage', 'Lightstick wave', 'violet', 560,
    [['leader', 'Wave leader', 'any', 'bm-rami'], ['crowd', 'The crowd', 'any', 'cat']],
    [['leader', 'left', '✦', ['Lightsticks up! Wave starts with me!', 'Ocean of light, garden edition!', 'On three, we sparkle!']],
     ['crowd', 'right', '✿', ['Waving! Waving! Slightly off-beat!', 'My arm is tired but my heart is not!', 'This is our concert now!']],
     ['leader', 'left', '♥', ['Second wave, double speed!', 'The garden is glowing!', 'Hold those lightsticks high!']],
     [null, 'duo', '✺ ♥', ['The wave travelled the whole garden!', 'Synchronised sparkle achieved!', 'Encore wave, obviously!']]]),
  mk('bias-wrecker', 'Bias Wrecker Alert', 'Conversations', 'Bias wrecker', 'rose', 620,
    [['fan', 'Loyal fan', 'any', 'dog'], ['wrecker', 'The wrecker', 'celebrity', 'aes-winter']],
    [['fan', 'left', '✿', ['My bias list is FINAL. Sealed. Done.', 'Nobody can wreck this ranking.', 'Loyal since day one, thank you.']],
     ['wrecker', 'center', '✺', ['Fictional wink. Ranking in danger.', 'One stage and the list rewrites itself!', 'Bias wrecker has entered the garden.']],
     ['fan', 'left', '♥', ['…The list has a new chapter.', 'I blame the choreography. And the smile.', 'Loyalty is a journey, apparently.']],
     [null, 'duo', '✦ ♥ ✦', ['Bias list: updated, again.', 'The garden understands.', 'See you at the next comeback!']]]),
  mk('comeback-eve', 'Comeback Eve Countdown', 'Moments', 'Countdown', 'lemon', 540,
    [['fan', 'Countdown fan', 'any', 'illit-yunah'], ['friend', 'Snack officer', 'any', 'pancake']],
    [['fan', 'left', '⏰', ['Ten minutes to the comeback!', 'Countdown playlist: perfected!', 'Heart rate: concert levels!']],
     ['friend', 'right', '✿', ['Snacks deployed. Tissues ready.', 'I made a banner. It says SCREAM.', 'Hydration station open!']],
     ['fan', 'left', '✺', ['IT IS HERE. IT IS ACTUALLY HERE.', 'First listen. No talking. Only feelings.', 'The garden holds its breath…']],
     [null, 'duo', '♥ ✦ ♥', ['Comeback survived. Barely.', 'Replay immediately, obviously.', 'Best ten minutes ever!']]]),
  mk('dance-practice', 'Dance Practice Bloopers', 'Stage', 'Dance practice', 'mint', 580,
    [['dancer', 'Practice star', 'celebrity', 'lsf-kazuha'], ['mirror', 'Mirror buddy', 'any', 'cat']],
    [['dancer', 'left', '🎵', ['Practice take one. Clean and sharp!', 'Mirror mode: activated!', 'Eight counts, no mistakes!']],
     ['mirror', 'right', '✿', ['You turned left. The choreo turned right.', 'That spin had extra… travel.', 'The floor says hello.']],
     ['dancer', 'left', '♥', ['Blooper reel gold. Again, from the top!', 'Mistakes are just freestyle with confidence!', 'Take two will be legendary!']],
     [null, 'duo', '✺ ✿ ✺', ['Practice makes sparkle!', 'Blooper today, stage tomorrow!', 'Mirror buddy approves!']]]),
  mk('lucky-pull', 'Lucky Pull Reaction', 'Moments', 'Photocard pull', 'peach', 600,
    [['fan', 'The fan', 'any', 'dog'], ['card', 'The pull', 'celebrity', 'ive-rei']],
    [['fan', 'left', '📦', ['One album. One dream pull.', 'Photocard gods, I brought snacks.', 'Opening slowly for drama…']],
     ['card', 'center', '✺', ['Fictional pull of the century!', 'Your bias. In your hands. Wow.', 'Binder page one material!']],
     ['fan', 'left', '♥', ['SCREAMING. Quietly. In a library voice.', 'Trade offers will be ignored forever.', 'This card pays rent in my heart now.']],
     [null, 'duo', '✦ ♥', ['Pull complete. Luck: legendary.', 'Album shelf upgraded!', 'Same time next comeback!']]]),
  mk('fan-letter', 'Fan Letter Reading', 'Conversations', 'Fan letter', 'sky', 700,
    [['writer', 'Letter writer', 'any', 'book'], ['reader', 'The reader', 'celebrity', 'bp-jisoo']],
    [['writer', 'left', '✉', ['Dear garden star, thank you for the music…', 'I wrote this letter three times.', 'Page one of my fan heart.']],
     ['reader', 'right', '♥', ['Fictional reading, real gratitude.', 'Every word sparkles. Thank you.', 'The garden is crying happy tears.']],
     ['writer', 'left', '✿', ['They read it. THEY READ IT.', 'Framing this moment forever.', 'Fan letter: mission complete!']],
     [null, 'duo', '✺ ♥ ✺', ['Letters make the garden grow.', 'Write yours today!', 'Fan love, delivered.']]]),
  // --- Group-content expansion: existing groups/solos, fictional lines. ---
  mk('ive-dive-moment', 'IVE Dive Moment', 'Moments', 'Fan moment', 'sky', 580,
    [['star', 'The star', 'celebrity', 'ive-wonyoung'], ['fan', 'The fan', 'any', 'cat']],
    [['fan', 'left', '✦', ['ELEVEN, LOVE DIVE, After LIKE — counting in IVE!', 'My playlist just levelled up!', 'Garden dive, incoming!']],
     ['star', 'center', '✿', ['Fictional IVE moment, just for the garden!', 'Sparkle level: I AM!', 'Every flower is cheering!']],
     ['fan', 'left', '♥', ['That pose lives in my heart now!', 'Photocard binder, make room!', 'Replay button, where are you?']],
     [null, 'duo', '✺ ♥', ['IVE dive moment complete!', 'Best fictional stage ever!', 'See you at the next comeback!']]]),
  mk('skz-energy-check', 'Stray Kids Energy Check', 'Stage', 'Energy check', 'lemon', 520,
    [['star', 'Energy lead', 'celebrity', 'skz-felix'], ['fan', 'Front row fan', 'any', 'dog']],
    [['fan', 'left', '✦', ['Energy check: garden, are you awake?', 'MANIAC energy loading…', 'S-Class sparkle detected!']],
     ['star', 'center', '✺', ['Fictional energy check, full volume!', 'Dance break in the flower beds!', 'The garden floor is ours!']],
     ['fan', 'left', '♥', ['I cannot sit still anymore!', 'Homework can wait. Dancing cannot.', 'Encore already, please!']],
     [null, 'duo', '✿ ♥ ✿', ['Energy check: passed!', 'Stray Kids garden party complete!', 'Same time tomorrow?']]]),
  mk('lsf-fearless-pose', 'Fearless Pose Practice', 'Stage', 'Pose practice', 'berry', 560,
    [['star', 'Pose coach', 'celebrity', 'lsf-chaewon'], ['fan', 'Pose student', 'any', 'cat']],
    [['fan', 'left', '✿', ['Teach me the fearless pose, coach!', 'Mirror ready. Courage loading…', 'I practised in the hallway!']],
     ['star', 'center', '✦', ['Fictional pose lesson: chin up, sparkle on!', 'Fearless is a garden attitude!', 'Hold it… hold it… perfect!']],
     ['fan', 'left', '♥', ['I feel like a comeback teaser!', 'The cat is taking photos already!', 'Pose status: legendary!']],
     [null, 'duo', '✺ ♥', ['Fearless pose practice complete!', 'Garden runway, here we come!', 'Strike it again!']]]),
  mk('solo-spotlight-duet', 'Solo Spotlight Duet', 'Stage', 'Solo spotlight', 'violet', 600,
    [['left', 'Solo star', 'celebrity', 'iu-iu'], ['right', 'Solo star', 'celebrity', 'ch-chungha']],
    [['left', 'left', '✦', ['One spotlight, shared with a friend.', 'Fictional solo moment, garden edition!', 'Every flower is a lightstick!']],
     ['right', 'right', '✿', ['Half the sparkle each, twice the shine!', 'Solo stars, duet hearts!', 'The garden holds its breath…']],
     [null, 'duo', '✺ ♥ ✺', ['Harmony in the flower beds!', 'Two spotlights, one encore!', 'Solo spotlight duet complete!']],
     [null, 'center', '♥', ['Take a bow, garden stars!', 'Replay the fictional duet!', 'See you under the next spotlight!']]]),
];

export const templateCategories = [...new Set(templates.map(t => t.category))];
export const subcategoriesFor = (category: string) =>
  [...new Set(templates.filter(t => category === 'all' || t.category === category).map(t => t.subcategory))];
export type TemplateSort = 'featured' | 'newest' | 'az';
export function filterTemplates(category = 'all', subcategory = 'all', query = '', sort: TemplateSort = 'featured'): Template[] {
  const q = query.trim().toLocaleLowerCase();
  const list = templates.filter(t =>
    (category === 'all' || t.category === category)
    && (subcategory === 'all' || t.subcategory === subcategory)
    && (!q || `${t.title} ${t.category} ${t.subcategory}`.toLocaleLowerCase().includes(q)));
  if (sort === 'az') return [...list].sort((a, b) => a.title.localeCompare(b.title));
  if (sort === 'newest') return [...list].reverse();
  return [...list].sort((a, b) => Number(b.featured ?? false) - Number(a.featured ?? false));
}
export function getTemplate(id: string): Template | undefined { return templates.find(t => t.id === id); }

export function castName(cast: CastSnapshot): string {
  if (cast.kind === 'own') return cast.character.recipe.name;
  return celebrityArt.find(a => a.id === cast.artId)?.name ?? petArt.find(a => a.id === cast.artId)?.name ?? cast.artId;
}
export function castArtId(cast: CastSnapshot): string {
  return cast.kind === 'own' ? 'cat' : cast.artId;
}
function slotAccepts(slot: TemplateSlot, cast: CastSnapshot): boolean {
  if (slot.kind === 'any') return true;
  if (slot.kind === 'celebrity') return cast.kind === 'celebrity' || cast.kind === 'own';
  if (slot.kind === 'pet') return cast.kind === 'pet' || cast.kind === 'own';
  return cast.kind === 'own' || cast.kind === 'celebrity' || cast.kind === 'pet';
}
function validCast(value: unknown): CastSnapshot | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  const keys = Object.keys(v).sort().join(',');
  if (keys === 'artId,kind' && v.kind === 'celebrity' && typeof v.artId === 'string' && celebrityIds.has(v.artId))
    return { kind: 'celebrity', artId: v.artId };
  if (keys === 'artId,kind' && v.kind === 'pet' && typeof v.artId === 'string' && petIds.has(v.artId))
    return { kind: 'pet', artId: v.artId };
  if (keys === 'character,kind' && v.kind === 'own') {
    const character = validateCharacterSnapshot(v.character);
    return character ? { kind: 'own', character } : null;
  }
  return null;
}
export function defaultCast(template: Template): Record<string, CastSnapshot> {
  return Object.fromEntries(template.slots.map(slot => [slot.id,
    celebrityIds.has(slot.defaultArtId)
      ? { kind: 'celebrity' as const, artId: slot.defaultArtId }
      : { kind: 'pet' as const, artId: slot.defaultArtId }]));
}
export function defaultLines(template: Template): Record<string, string> {
  return Object.fromEntries(template.steps.map(step => [step.id, step.quizChoices?.[0] ?? step.lines[0].id]));
}
export function makeTemplateRecipe(template: Template, cast: Record<string, CastSnapshot>, lines: Record<string, string>): TemplateRecipe {
  const first = template.slots.map(s => cast[s.id]).find(c => c && c.kind !== 'own');
  return {
    version: '1', topicId: 'kpop', templateId: template.id, templateVersion: 1,
    cast, lines, artId: first ? first.artId : 'cat',
  };
}
export function validateTemplateRecipe(value: unknown): { recipe: TemplateRecipe; template: Template; text: string } | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (Object.keys(v).sort().join(',') !== 'artId,cast,lines,templateId,templateVersion,topicId,version') return null;
  if (v.version !== '1' || v.topicId !== 'kpop' || v.templateVersion !== 1 || typeof v.templateId !== 'string') return null;
  const template = getTemplate(v.templateId);
  if (!template || !v.cast || typeof v.cast !== 'object' || Array.isArray(v.cast)
    || !v.lines || typeof v.lines !== 'object' || Array.isArray(v.lines)) return null;
  const castIn = v.cast as Record<string, unknown>;
  const linesIn = v.lines as Record<string, unknown>;
  if (Object.keys(castIn).sort().join(',') !== template.slots.map(s => s.id).sort().join(',')) return null;
  if (Object.keys(linesIn).sort().join(',') !== template.steps.map(s => s.id).sort().join(',')) return null;
  const cast: Record<string, CastSnapshot> = {};
  for (const slot of template.slots) {
    const member = validCast(castIn[slot.id]);
    if (!member || !slotAccepts(slot, member)) return null;
    cast[slot.id] = member;
  }
  const lines: Record<string, string> = {};
  for (const step of template.steps) {
    const chosen = linesIn[step.id];
    if (typeof chosen !== 'string') return null;
    if (step.quizChoices) {
      if (!step.quizChoices.includes(chosen)) return null;
      const record = getLibraryRecord(chosen);
      if (!record || (record.type !== 'quiz' && record.type !== 'trivia')) return null;
    } else if (!step.lines.some(l => l.id === chosen)) return null;
    lines[step.id] = chosen;
  }
  const recipe = makeTemplateRecipe(template, cast, lines);
  if (v.artId !== recipe.artId) return null;
  const names = template.slots.map(s => castName(cast[s.id])).join(' & ');
  return { recipe, template, text: `${template.title} — starring ${names} (fictional fan scene)` };
}
export function stepText(_template: Template, recipe: TemplateRecipe, step: TemplateStep): string {
  const chosen = recipe.lines[step.id];
  if (step.quizChoices) {
    const record = getLibraryRecord(chosen);
    return record?.question ?? step.lines[0].text;
  }
  const line = step.lines.find(l => l.id === chosen) ?? step.lines[0];
  const speaker = step.slotId ? castName(recipe.cast[step.slotId]) : '';
  return line.text.replaceAll('{name}', speaker);
}

export function templateExportPayload(recipe: TemplateRecipe, musicClipId?: string | null): ExportPayload {
  const template = getTemplate(recipe.templateId)!;
  const slotIndex = new Map(template.slots.map((s, i) => [s.id, i]));
  return {
    title: template.title,
    subtitle: `${template.category} · ${template.subcategory} template`,
    caption: template.steps.map(s => stepText(template, recipe, s)).join(' '),
    actors: template.slots.map(slot => {
      const cast = recipe.cast[slot.id];
      return cast.kind === 'own'
        ? { name: castName(cast), character: cast.character.recipe }
        : { name: castName(cast), artId: cast.artId };
    }),
    steps: template.steps.map(step => ({
      text: stepText(template, recipe, step),
      speaker: step.slotId ? castName(recipe.cast[step.slotId]) : undefined,
      actorIndex: step.slotId ? slotIndex.get(step.slotId) ?? null : null,
      effect: step.effect, durationMs: template.beatMs * step.beats,
    })),
    musicClipId, filename: `meme-garden-${template.id}`, theme: template.theme,
  };
}
