// Animated story conversations: original funny anecdote scripts, curated
// lines only, fictional and labelled. CapCut-style presentation (beat-synced
// bubbles, stickers, transitions) with original designs — no CapCut assets.
import { validateCharacterSnapshot } from './characters';
import { celebrityArt, petArt } from './templates';
import type { CastSnapshot } from './templates';

export type StoryBeat = {
  role: string; text: string;
  reaction?: string; // sticker emoji pop
  transition: 'slide' | 'zoom' | 'flash' | 'pop';
};
export type StoryScript = {
  id: string; title: string; topic: string; topicLabel: string;
  roles: { id: string; label: string; defaultArtId: string }[];
  beats: StoryBeat[];
};
const b = (role: string, text: string, reaction?: string, transition: StoryBeat['transition'] = 'pop'): StoryBeat =>
  ({ role, text, reaction, transition });

export const storyScripts: StoryScript[] = [
  { id: 'lightstick-battery', title: 'The Lightstick Battery Panic', topic: 'kpop', topicLabel: 'K-pop fan life',
    roles: [{ id: 'a', label: 'Fan', defaultArtId: 'bp-jennie' }, { id: 'b', label: 'Bestie', defaultArtId: 'bp-lisa' }],
    beats: [
      b('a', 'Concert in 10 minutes and my lightstick is DEAD 😱', '😱', 'flash'),
      b('b', 'You charged it all night!', '🤔'),
      b('a', 'I charged… the TV remote. They look the same in the dark.', '🙈', 'slide'),
      b('b', 'So the remote is at 100% and ready to fan-chant.', '😂'),
      b('a', 'New plan: I wave the remote. If it changes the stage lights, we run.', '📺', 'zoom'),
      b('b', 'Iconic. Security will think you are the lighting director.', '✨'),
    ] },
  { id: 'photocard-trade', title: 'The Great Photocard Trade', topic: 'kpop', topicLabel: 'K-pop fan life',
    roles: [{ id: 'a', label: 'Collector', defaultArtId: 'illit-moka' }, { id: 'b', label: 'Trader', defaultArtId: 'illit-wonhee' }],
    beats: [
      b('a', 'I will trade you two photocards and my lunch for that one.', '🃏'),
      b('b', 'Your lunch is a single grape.', '🍇'),
      b('a', 'It is a LUCKY grape. It survived my whole bag.', '🍀', 'zoom'),
      b('b', 'Deal. But if the grape wins a fan sign, I keep the prize.', '😂'),
      b('a', 'Pleasure doing business. The grape says thank you.', '🤝', 'flash'),
    ] },
  { id: 'boss-fight-cat', title: 'Boss Fight vs The Cat', topic: 'gaming', topicLabel: 'Gaming',
    roles: [{ id: 'a', label: 'Player', defaultArtId: 'gamepad' }, { id: 'b', label: 'Cat', defaultArtId: 'cat' }],
    beats: [
      b('a', 'Final boss. One HP left. No pressure.', '🎮'),
      b('b', 'Mrrp. (sits on keyboard)', '🐱', 'slide'),
      b('a', 'You just pressed every potion button at once!', '😱', 'flash'),
      b('b', 'Mrrp mrrp. (full health, somehow)', '✨'),
      b('a', 'We won?? You are officially player two now.', '🏆', 'zoom'),
      b('b', 'Mrrp. (demands treats as loot)', '🐟'),
    ] },
  { id: 'lag-excuse', title: 'It Was The Lag', topic: 'gaming', topicLabel: 'Gaming',
    roles: [{ id: 'a', label: 'Teammate', defaultArtId: 'gamepad' }, { id: 'b', label: 'You', defaultArtId: 'trophy' }],
    beats: [
      b('a', 'You walked straight off the map. Twice.', '🗺️'),
      b('b', 'Lag. Terrible, tragic lag.', '📶'),
      b('a', 'We are playing a turn-based board game.', '🎲', 'zoom'),
      b('b', 'The lag is… emotional. I needed time to process the dice.', '😌'),
      b('a', 'You rolled a six and celebrated off the cliff.', '😂', 'flash'),
    ] },
  { id: 'homework-dog', title: 'The Dog Ate It (Really)', topic: 'school', topicLabel: 'School',
    roles: [{ id: 'a', label: 'Student', defaultArtId: 'pencil' }, { id: 'b', label: 'Teacher', defaultArtId: 'book' }, { id: 'c', label: 'Dog', defaultArtId: 'dog' }],
    beats: [
      b('b', 'Where is your homework?', '📚'),
      b('a', 'The dog ate it. I know how that sounds.', '🙈'),
      b('c', 'Woof. (burps a corner of page 3)', '🐶', 'pop'),
      b('b', '…That is my red pen correction on his chin.', '😳', 'zoom'),
      b('a', 'He only eats A-grade work. He has standards.', '🏅'),
      b('b', 'Full marks for honesty. The dog gets a detention biscuit.', '🍪', 'flash'),
    ] },
  { id: 'group-project', title: 'Group Project Energy', topic: 'school', topicLabel: 'School',
    roles: [{ id: 'a', label: 'Leader', defaultArtId: 'book' }, { id: 'b', label: 'Teammate', defaultArtId: 'pencil' }],
    beats: [
      b('a', 'Slides due tomorrow. Who did the research?', '📊'),
      b('b', 'I made the title slide. It has animations.', '✨'),
      b('a', 'The title is “Untitled Presentation 7”.', '😑', 'slide'),
      b('b', 'But it spins. Twice. In 3D.', '🌀', 'zoom'),
      b('a', 'Fine, you are Head of Wow. I will do the other 40 slides.', '😂'),
    ] },
  { id: 'meeting-mute', title: 'You Are On Mute', topic: 'work', topicLabel: 'Work',
    roles: [{ id: 'a', label: 'Manager', defaultArtId: 'laptop' }, { id: 'b', label: 'You', defaultArtId: 'coffee' }],
    beats: [
      b('b', '(passionate 3-minute speech, muted)', '🔇'),
      b('a', 'You are on mute. Also, great dancing.', '💃', 'pop'),
      b('b', 'That was me presenting the quarterly chart. With gestures.', '📈'),
      b('a', 'The chart was upside down but the energy was up 40%.', '😂', 'flash'),
      b('b', 'Putting “energy up 40%” in the official report.', '✅', 'zoom'),
    ] },
  { id: 'coffee-order', title: 'The Coffee Order', topic: 'work', topicLabel: 'Work',
    roles: [{ id: 'a', label: 'Barista', defaultArtId: 'coffee' }, { id: 'b', label: 'Customer', defaultArtId: 'laptop' }],
    beats: [
      b('b', 'One coffee, please. Surprise me.', '☕'),
      b('a', 'Name for the cup?', '✍️'),
      b('b', 'Just write “Monday”. That is who I am today.', '😴', 'slide'),
      b('a', 'Monday, your oat latte with extra courage is ready.', '💪'),
      b('b', 'You remembered my order. And my personality.', '😂', 'zoom'),
    ] },
  { id: 'airport-gate', title: 'Gate Change Marathon', topic: 'travel', topicLabel: 'Travel',
    roles: [{ id: 'a', label: 'Traveller', defaultArtId: 'plane' }, { id: 'b', label: 'Friend', defaultArtId: 'camera' }],
    beats: [
      b('a', 'Gate changed from 4 to 47. We have 6 minutes.', '✈️', 'flash'),
      b('b', 'I trained for this. I chase ice-cream trucks.', '🍦'),
      b('a', 'You are carrying three souvenir snow globes!', '🔮'),
      b('b', 'They are emotional support globes. Shake one for luck.', '❄️', 'zoom'),
      b('a', 'We made it! The globes get window seats.', '🏆'),
    ] },
  { id: 'cat-suitcase', title: 'The Suitcase Inspector', topic: 'pets', topicLabel: 'Pets',
    roles: [{ id: 'a', label: 'Human', defaultArtId: 'camera' }, { id: 'b', label: 'Cat', defaultArtId: 'cat' }],
    beats: [
      b('a', 'I packed everything. Why is the suitcase purring?', '🧳'),
      b('b', 'Mrrp. (inside, on the jumpers)', '🐱', 'pop'),
      b('a', 'You cannot come. It is a work trip.', '💼'),
      b('b', 'Mrrp. (packs one toy mouse)', '🐭', 'slide'),
      b('a', 'Fine. Video calls every night, inspector.', '📱', 'zoom'),
    ] },
  { id: 'pizza-last-slice', title: 'The Last Slice Treaty', topic: 'food', topicLabel: 'Food',
    roles: [{ id: 'a', label: 'Hungry', defaultArtId: 'pizza' }, { id: 'b', label: 'Diplomat', defaultArtId: 'pancake' }],
    beats: [
      b('a', 'One slice left. We both saw it first.', '🍕'),
      b('b', 'I propose a treaty: rock, paper, scissors.', '✂️'),
      b('a', 'You always pick rock. It is your whole personality.', '🪨', 'zoom'),
      b('b', 'Rock is honest. Rock never pretends to be salad.', '😌'),
      b('a', 'Split it. Half each, double the friendship.', '🤝', 'flash'),
      b('b', 'The treaty is signed. In cheese.', '🧀'),
    ] },
  { id: 'penalty-kick', title: 'The Penalty Kick', topic: 'sports', topicLabel: 'Sports',
    roles: [{ id: 'a', label: 'Striker', defaultArtId: 'ball' }, { id: 'b', label: 'Goalie', defaultArtId: 'medal' }],
    beats: [
      b('a', 'Top corner. I have practised this 100 times.', '⚽'),
      b('b', 'And I have watched you practise. You always look left.', '👀', 'slide'),
      b('a', 'Then today… I look left TWICE.', '😏', 'zoom'),
      b('b', 'Wait, that worked?! The ball went right!', '😱', 'flash'),
      b('a', 'Double bluff. Put it in the history books.', '🏆'),
    ] },
  { id: 'fan-sign-queue', title: 'The Fan-Sign Queue', topic: 'kpop', topicLabel: 'K-pop fan life',
    roles: [{ id: 'a', label: 'Fan', defaultArtId: 'illit-wonhee' }, { id: 'b', label: 'Bestie', defaultArtId: 'cat' }],
    beats: [
      b('a', 'We queued since dawn. I practised my one sentence 400 times.', '🌅'),
      b('b', 'Say it. Right now. No pressure.', '🎤'),
      b('a', 'Your music… is music. That was not the sentence.', '🙈', 'flash'),
      b('b', 'Profound. Philosophers are taking notes.', '😂'),
      b('a', 'New sentence: thank you for the songs. Nailed it this time.', '💖', 'zoom'),
    ] },
  { id: 'wifi-boss', title: 'The Wi-Fi Boss Fight', topic: 'gaming', topicLabel: 'Gaming',
    roles: [{ id: 'a', label: 'Player', defaultArtId: 'gamepad' }, { id: 'b', label: 'Router', defaultArtId: 'trophy' }],
    beats: [
      b('a', 'Ranked match. Ping is perfect. Nothing can stop us.', '🎮'),
      b('b', '…rebooting for updates. 🙂', '📶', 'flash'),
      b('a', 'NOW? During the final round?!', '😱'),
      b('b', 'Update complete. Speed increased by 0.001%.', '✨', 'slide'),
      b('a', 'We lost, but we lost at incredible speed.', '🏆', 'zoom'),
    ] },
  { id: 'group-project-ghost', title: 'The Group Project Ghost', topic: 'school', topicLabel: 'School',
    roles: [{ id: 'a', label: 'Leader', defaultArtId: 'pencil' }, { id: 'b', label: 'Ghost', defaultArtId: 'book' }],
    beats: [
      b('a', 'Slides due tomorrow. Who did the research part?', '📊'),
      b('b', 'I was in the doc the whole time. Watching. Learning.', '👻', 'slide'),
      b('a', 'Your cursor has not moved since Tuesday.', '🖱️'),
      b('b', 'I was providing emotional support to the title slide.', '😌'),
      b('a', 'Fine. You present. Emotionally.', '🎤', 'zoom'),
    ] },
  { id: 'meeting-mute-mime', title: 'You Are On Mute', topic: 'work', topicLabel: 'Work',
    roles: [{ id: 'a', label: 'Presenter', defaultArtId: 'camera' }, { id: 'b', label: 'Colleague', defaultArtId: 'dog' }],
    beats: [
      b('a', 'And that is my full plan. Questions?', '💼'),
      b('b', 'You were on mute. For ten minutes. Beautiful gestures though.', '🔇', 'flash'),
      b('a', 'The hand movements WERE the presentation.', '🙌'),
      b('b', 'Honestly? Clearest meeting all year.', '😂'),
      b('a', 'Same time next week. Mime edition.', '✨', 'zoom'),
    ] },
  { id: 'dumpling-order', title: 'The Dumpling Maths', topic: 'food', topicLabel: 'Food',
    roles: [{ id: 'a', label: 'Hungry', defaultArtId: 'pancake' }, { id: 'b', label: 'Friend', defaultArtId: 'pizza' }],
    beats: [
      b('a', 'Six dumplings each. That is the plan. Simple maths.', '🥟'),
      b('b', 'You ordered twelve. For yourself. Plus soup.', '🍜'),
      b('a', 'The menu said "serves two". I am two people emotionally.', '😌', 'zoom'),
      b('b', 'And the extra basket?', '🤨'),
      b('a', 'Dessert dumplings. It is a whole food group now.', '✨', 'flash'),
    ] },
  { id: 'telescope-night', title: 'The Backyard Observatory', topic: 'space', topicLabel: 'Space',
    roles: [{ id: 'a', label: 'Stargazer', defaultArtId: 'camera' }, { id: 'b', label: 'Cat', defaultArtId: 'cat' }],
    beats: [
      b('a', 'Tonight we find a new constellation. History awaits.', '🔭'),
      b('b', 'Mrrp. (sits in the telescope box)', '🐱', 'slide'),
      b('a', 'That bright one is just the neighbour’s porch light.', '💡'),
      b('b', 'Mrrp mrrp. (still counts)', '✨'),
      b('a', 'We name it The Porch. Astronomers, take notes.', '🌟', 'zoom'),
    ] },
  { id: 'comeback-alarm', title: 'The Comeback Alarm', topic: 'kpop', topicLabel: 'K-pop fan life',
    roles: [{ id: 'a', label: 'Fan', defaultArtId: 'bm-rora' }, { id: 'b', label: 'Alarm', defaultArtId: 'coffee' }],
    beats: [
      b('a', 'Comeback drops at midnight. I set twelve alarms.', '⏰', 'flash'),
      b('b', 'Beep. Beep. It is 6pm. Why am I awake?', '😴'),
      b('a', 'Rehearsal. We cannot fumble the big moment.', '🎧', 'slide'),
      b('b', 'You have rehearsed waking up nine times today.', '🙄'),
      b('a', 'And yet, somehow, I am still nervous.', '💗', 'zoom'),
      b('b', 'Midnight. GO GO GO. (this is my whole job)', '🚨', 'flash'),
    ] },
  { id: 'speedrun-snack', title: 'Speedrun Snack Break', topic: 'gaming', topicLabel: 'Gaming',
    roles: [{ id: 'a', label: 'Runner', defaultArtId: 'gamepad' }, { id: 'b', label: 'Snack', defaultArtId: 'pancake' }],
    beats: [
      b('a', 'World record pace. No breaks. No mercy.', '🏃', 'slide'),
      b('b', 'I am a pancake. I have been here since level one.', '🥞'),
      b('a', '…One bite. For morale. Morale is a stat.', '😋', 'zoom'),
      b('b', 'You paused the timer to butter me properly.', '🧈'),
      b('a', 'New category: any percent, pancake percent.', '🏆', 'flash'),
    ] },
  { id: 'library-whisper', title: 'The Library Whisper War', topic: 'school', topicLabel: 'School',
    roles: [{ id: 'a', label: 'Student', defaultArtId: 'book' }, { id: 'b', label: 'Friend', defaultArtId: 'pencil' }],
    beats: [
      b('a', '(whispering) Did you finish the chapter?', '📖'),
      b('b', '(whispering louder) WHICH CHAPTER?', '📣', 'slide'),
      b('a', 'That was not a whisper. That was a broadcast.', '😳', 'zoom'),
      b('b', '(tiny voice) sorry. this one?', '🐭'),
      b('a', 'Perfect. The books forgive you. Probably.', '✨', 'flash'),
    ] },
  { id: 'inbox-zero', title: 'Inbox Zero (For Nine Seconds)', topic: 'work', topicLabel: 'Work',
    roles: [{ id: 'a', label: 'You', defaultArtId: 'laptop' }, { id: 'b', label: 'Inbox', defaultArtId: 'coffee' }],
    beats: [
      b('a', 'Forty-one emails cleared. Inbox zero. I am free.', '🎉', 'flash'),
      b('b', 'Ding. “Quick question…”', '📩', 'slide'),
      b('a', 'Nine seconds. That was my record. Frame it.', '🖼️', 'zoom'),
      b('b', 'Ding ding. “Per my last email…”', '😈'),
      b('a', 'Fine. Coffee first. Heroics after.', '☕', 'flash'),
    ] },
  { id: 'window-seat', title: 'The Window Seat Negotiation', topic: 'travel', topicLabel: 'Travel',
    roles: [{ id: 'a', label: 'Traveller', defaultArtId: 'plane' }, { id: 'b', label: 'Friend', defaultArtId: 'camera' }],
    beats: [
      b('a', 'Window seat is mine. I called it in 2019.', '🪟'),
      b('b', 'You also called the aisle. And the exit row.', '🤨', 'slide'),
      b('a', 'I am a visionary with many seats.', '😎', 'zoom'),
      b('b', 'Trade: you get window, I get your snack.', '🍪'),
      b('a', 'Deal. The clouds and I have history.', '☁️', 'flash'),
    ] },
  { id: 'goldfish-audience', title: 'The Goldfish Audience', topic: 'pets', topicLabel: 'Pets',
    roles: [{ id: 'a', label: 'Singer', defaultArtId: 'cat' }, { id: 'b', label: 'Goldfish', defaultArtId: 'wave' }],
    beats: [
      b('a', 'Tonight I perform my new song. For you. Only you.', '🎤', 'slide'),
      b('b', 'Blub. (swims in a circle)', '🐠'),
      b('a', 'A standing ovation! In fish language!', '😭', 'zoom'),
      b('b', 'Blub blub. (encore, apparently)', '🫧'),
      b('a', 'Sold out arena. One fan. Zero refunds.', '🏟️', 'flash'),
    ] },
  { id: 'ramen-timer', title: 'The Ramen Timer', topic: 'food', topicLabel: 'Food',
    roles: [{ id: 'a', label: 'Chef', defaultArtId: 'pizza' }, { id: 'b', label: 'Timer', defaultArtId: 'coffee' }],
    beats: [
      b('a', 'Three minutes exactly. Noodle science.', '🍜'),
      b('b', 'Beep. That was ninety seconds. I got excited.', '⏱️', 'slide'),
      b('a', 'You had ONE job and a loud voice.', '😤', 'zoom'),
      b('b', 'Beep beep. Sorry. Also: taste test?', '🙏'),
      b('a', '…Perfect noodles. Your chaos works. Annoyingly.', '🏆', 'flash'),
    ] },
  { id: 'marathon-cheer', title: 'The Marathon Cheer Squad', topic: 'sports', topicLabel: 'Sports',
    roles: [{ id: 'a', label: 'Runner', defaultArtId: 'ball' }, { id: 'b', label: 'Cheer squad', defaultArtId: 'medal' }],
    beats: [
      b('a', 'Kilometre thirty. Legs have filed a complaint.', '🏃', 'slide'),
      b('b', 'YOU ARE A GAZELLE. A TIRED, BEAUTIFUL GAZELLE.', '📣', 'flash'),
      b('a', 'That sign says “only 12km to go”. Only?!', '😱', 'zoom'),
      b('b', 'We also brought jelly beans and poor decisions.', '🍬'),
      b('a', 'Fine. For the jelly beans, I fly.', '🏅', 'flash'),
    ] },
  // --- Group-content expansion: fictional fan-POV anecdotes, existing art. ---
  { id: 'bts-playlist-panic', title: 'The BTS Playlist Panic', topic: 'kpop', topicLabel: 'K-pop fan life',
    roles: [{ id: 'a', label: 'Fan', defaultArtId: 'bts-group' }, { id: 'b', label: 'Bestie', defaultArtId: 'cat' }],
    beats: [
      b('a', 'Road trip playlist is ready. It is just Dynamite, Butter, repeat.', '🧨', 'flash'),
      b('b', 'That is two songs for a four-hour drive.', '🤔'),
      b('a', 'Permission to Dance makes three. I planned for traffic.', '💃', 'zoom'),
      b('b', 'The cat has already learned the fan chant.', '🐱'),
      b('a', 'Then the cat drives the encore. I navigate the snacks.', '✨'),
    ] },
  { id: 'skz-energy-check', title: 'The Stray Kids Energy Check', topic: 'kpop', topicLabel: 'K-pop fan life',
    roles: [{ id: 'a', label: 'Fan', defaultArtId: 'skz-group' }, { id: 'b', label: 'Neighbour', defaultArtId: 'dog' }],
    beats: [
      b('a', 'MANIAC came on and my homework started dancing.', '🎧', 'flash'),
      b('b', 'Your pencil just did a spin move.', '✏️'),
      b('a', 'S-Class energy is not compatible with sitting still.', '✦', 'zoom'),
      b('b', 'Fine. Dance break, then maths. In that order.', '😂'),
      b('a', 'Deal. The garden stage is officially open.', '🏆'),
    ] },
  { id: 'ive-counting-game', title: 'The IVE Counting Game', topic: 'kpop', topicLabel: 'K-pop fan life',
    roles: [{ id: 'a', label: 'Fan', defaultArtId: 'ive-group' }, { id: 'b', label: 'Bestie', defaultArtId: 'pancake' }],
    beats: [
      b('a', 'ELEVEN, LOVE DIVE, After LIKE. I can count in IVE now.', '🔢'),
      b('b', 'That is not how counting works, but continue.', '🤨', 'slide'),
      b('a', 'Then I AM. That is the bonus level.', '✨', 'zoom'),
      b('b', 'You have turned a playlist into a maths lesson.', '📚'),
      b('a', 'Full marks. The pancakes are my diploma.', '🥞', 'flash'),
    ] },
  { id: 'solo-spotlight-duet', title: 'The Solo Spotlight Duet', topic: 'kpop', topicLabel: 'K-pop fan life',
    roles: [{ id: 'a', label: 'Solo star', defaultArtId: 'iu-iu' }, { id: 'b', label: 'Solo star', defaultArtId: 'ch-chungha' }],
    beats: [
      b('a', 'One spotlight, two solo stars. This is a fictional duet.', '✦', 'flash'),
      b('b', 'Then we share it. Half sparkle each.', '✿'),
      b('a', 'The garden flowers are doing the backing vocals.', '🌸', 'zoom'),
      b('b', 'And the cat is our very serious choreographer.', '🐱'),
      b('a', 'Encore? The spotlight says yes.', '♥'),
    ] },
];
export const getStory = (id: string) => storyScripts.find(s => s.id === id);
export const storyTopics = [...new Set(storyScripts.map(s => s.topicLabel))];

export type StoryRecipe = {
  version: '1'; topicId: string; storyId: string;
  cast: Record<string, CastSnapshot>; artId: string;
};
const celebrityIds = new Set(celebrityArt.map(a => a.id));
const petIds = new Set([...petArt.map(a => a.id), 'gamepad','trophy','laptop','coffee','plane','camera','ball','medal','rocket','planet','wave','shell']);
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
export function defaultStoryCast(script: StoryScript): Record<string, CastSnapshot> {
  return Object.fromEntries(script.roles.map(role => [role.id,
    celebrityIds.has(role.defaultArtId)
      ? { kind: 'celebrity' as const, artId: role.defaultArtId }
      : { kind: 'pet' as const, artId: role.defaultArtId }]));
}
export function makeStoryRecipe(script: StoryScript, cast: Record<string, CastSnapshot>): StoryRecipe {
  const first = script.roles.map(r => cast[r.id]).find(c => c && c.kind !== 'own');
  return { version: '1', topicId: script.topic, storyId: script.id, cast, artId: first ? first.artId : 'cat' };
}
export function validateStoryRecipe(value: unknown): { recipe: StoryRecipe; script: StoryScript; text: string } | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (Object.keys(v).sort().join(',') !== 'artId,cast,storyId,topicId,version') return null;
  if (v.version !== '1' || typeof v.storyId !== 'string' || !v.cast || typeof v.cast !== 'object') return null;
  const script = getStory(v.storyId);
  if (!script || v.topicId !== script.topic) return null;
  const castIn = v.cast as Record<string, unknown>;
  if (Object.keys(castIn).sort().join(',') !== script.roles.map(r => r.id).sort().join(',')) return null;
  const cast: Record<string, CastSnapshot> = {};
  for (const role of script.roles) {
    const member = validCast(castIn[role.id]);
    if (!member) return null;
    cast[role.id] = member;
  }
  const recipe = makeStoryRecipe(script, cast);
  if (v.artId !== recipe.artId) return null;
  return { recipe, script, text: `📖 ${script.title} — fictional story` };
}
/** Beat index at a given elapsed time (typing 500ms + hold per beat). */
export const STORY_BEAT_MS = 1900;
export const storyBeatAt = (elapsedMs: number, beatCount: number) =>
  Math.min(beatCount - 1, Math.max(0, Math.floor(elapsedMs / STORY_BEAT_MS)));
