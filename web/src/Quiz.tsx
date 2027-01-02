import { Icon } from './Icon';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Art } from './Art';
import { filterLibrary, libraryGroups } from './kpopLibrary';
import type { LibraryRecord } from './kpopLibrary';
import {
  answerQuiz, badges, buyUnlock, equipUnlock, getWallet, levelInfo, quizAnswerFor, unlockables,
} from './rewards';
import type { AnswerResult, Wallet } from './rewards';
import registry from '../../content/kpop-registry.v1.json';

export const groupName = (id: string) =>
  registry.groups.find(g => g.id === id)?.name ?? id.toUpperCase();

const breakdownText = (r: AnswerResult) => [
  r.breakdown.base && `${r.breakdown.base} base`,
  r.breakdown.firstTry && `${r.breakdown.firstTry} first-try`,
  r.breakdown.combo && `${r.breakdown.combo} combo`,
  r.breakdown.daily && `${r.breakdown.daily} daily bonus`,
].filter(Boolean).join(' + ');

/** Full-screen interactive quiz post. Choice taps stop propagation so they
 * never advance the feed; the reveal shows explanation + official source. */
export function QuizScene({ record, paused = false, onAnswered }: {
  record: LibraryRecord; paused?: boolean;
  onAnswered?: (result: AnswerResult) => void;
}) {
  const [result, setResult] = useState<AnswerResult | null>(null);
  const stored = quizAnswerFor(record.id);
  const picked = result?.choice ?? (stored && stored.choice >= 0 ? stored.choice : null);
  const correct = picked !== null && picked === record.answerIndex;
  function answer(choice: number) {
    if (picked !== null) return;
    const next = answerQuiz(record.id, choice);
    setResult(next);
    onAnswered?.(next);
  }
  return <div className={`scene quiz-scene${paused ? ' paused' : ''}`}
    aria-label={`Quiz post: ${record.question ?? ''}`}>
    <div className="scene-bg" />
    <div className="scene-sparkles" aria-hidden="true">✦ ✧ ✺ ✦ ✧</div>
    <div className="scene-art quiz-art"><Art id={record.artId} /></div>
    <p className="quiz-kind"><Icon name="quiz" size={16} /> Quiz · {groupName(record.groupId)} · tap an answer, earn coins</p>
    <h2 className="scene-caption quiz-question">{record.question}</h2>
    {result?.correct && <div className="quiz-confetti" key={result.earned} aria-hidden="true">
      {Array.from({ length: 20 }, (_, i) => <span key={i} style={{
        left: `${(i * 53) % 100}%`, animationDelay: `${(i % 7) * 0.06}s`,
        color: ['#ff9eb2', '#ffe783', '#b6e39e', '#8fd0ff', '#d3a6ff'][i % 5],
      }}>{['✦', '✺', '●', '▲', '♥'][i % 5]}</span>)}
    </div>}
    {/* Touch swipes bubble to the feed (advance); only choice clicks stop
        propagation, so a tap answers and a swipe moves on. */}
    <div className="quiz-panel">
      <div className="quiz-choices" role="group" aria-label="Quiz answers">
        {record.choices?.map((choice, i) => <button key={choice} type="button"
          disabled={picked !== null} aria-pressed={picked === i}
          className={picked === null ? '' : i === record.answerIndex ? 'correct' : i === picked ? 'wrong' : ''}
          onClick={e => { e.stopPropagation(); answer(i); }}>
          <span aria-hidden="true">{'ABCD'[i]}</span> {choice}
          {picked !== null && i === record.answerIndex ? ' ✓' : picked === i ? ' ✗' : ''}
        </button>)}
      </div>
      {picked !== null && <div className={`quiz-reveal ${correct ? 'is-correct' : 'is-wrong'}`} role="status">
        <strong>{correct ? '✿ Correct!' : 'Not quite.'}</strong>
        {result && !result.alreadyAnswered && result.earned > 0 &&
          <span className="quiz-earned"> +{result.earned} 🪙 ({breakdownText(result)})</span>}
        {result?.alreadyAnswered && <span> Already answered — no extra coins.</span>}
        {!result && stored && <span> Answered before{stored.earned ? ` · earned ${stored.earned} 🪙` : ''}.</span>}
        {record.explanation && <p>{record.explanation}</p>}
        {result && result.newBadges.length > 0 &&
          <p className="quiz-badge-toast">🏅 New badge{result.newBadges.length > 1 ? 's' : ''}:{' '}
            {result.newBadges.map(b => `${b.icon} ${b.title}`).join(' · ')}</p>}
        {record.sourceUrl && <p className="quiz-source">Source:{' '}
          <a href={record.sourceUrl} target="_blank" rel="noreferrer"
            onClick={e => e.stopPropagation()}>official page</a>
          {record.reviewedAt ? ` · reviewed ${record.reviewedAt}` : ''}</p>}
      </div>}
    </div>
  </div>;
}

/** Wallet / profile sheet: balance, level, streaks, badges, cosmetic shop. */
export function WalletSheet({ wallet, onClose, onChange }: {
  wallet: Wallet; onClose: () => void; onChange: (wallet: Wallet) => void;
}) {
  const [message, setMessage] = useState('');
  const level = levelInfo(wallet.lifetimeEarned);
  function buy(id: string, title: string) {
    const result = buyUnlock(id);
    onChange(result.wallet);
    setMessage(result.ok
      ? result.alreadyOwned ? `${title} is already yours.` : `Unlocked ${title}! Equipped.`
      : `Not enough coins — need ${result.needed} more 🪙 for ${title}. Answer more quizzes!`);
  }
  return <div className="sheet-backdrop wallet-backdrop" onClick={onClose}>
    <section className="sheet wallet-sheet" role="dialog" aria-modal="true" aria-label="Quiz wallet"
      onClick={e => e.stopPropagation()}>
      <header><h2><Icon name="coin" /> Quiz wallet</h2>
        <button onClick={onClose} aria-label="Close wallet">×</button></header>
      <div className="wallet-stats">
        <div><strong>{wallet.balance}</strong><small>balance</small></div>
        <div><strong>Level {level.level}</strong><small>{level.toNext} to next level</small></div>
        <div><strong><Icon name="flame" size={18} /> {wallet.dayStreak}</strong><small>day streak</small></div>
        <div><strong>{wallet.correctCount}</strong><small>correct · combo ×{wallet.combo}</small></div>
      </div>
      <div className="wallet-level" role="progressbar" aria-label={`Level ${level.level} progress`}
        aria-valuenow={Math.round(level.progress * 100)} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${level.progress * 100}%` }} />
      </div>
      <p className="wallet-note">Local coins only — no real money, accounts or network.
        Correct = 20 + 10 first-try, combo up to +10, first correct each day +25.
        {wallet.migratedLegacyCorrect > 0 &&
          ` Your ${wallet.migratedLegacyCorrect} earlier library answers were credited at migration.`}
      </p>
      {message && <p className="wallet-message" role="status">{message}</p>}
      <h3>Badges</h3>
      <div className="badge-grid">
        {badges.map(badge => {
          const day = wallet.badgeDays[badge.id];
          return <div key={badge.id} className={`badge-card${day ? ' earned' : ''}`}>
            <span aria-hidden="true">{badge.icon}</span>
            <strong>{badge.title}</strong>
            <small>{day ? `Earned ${day}` : badge.criteria}</small>
          </div>;
        })}
      </div>
      <h3>Spend coins · cosmetics</h3>
      <div className="shop-grid">
        {unlockables.map(item => {
          const owned = wallet.unlocks.includes(item.id);
          const equipped = wallet.equipped[item.kind] === item.id;
          const afford = wallet.balance >= item.cost;
          return <div key={item.id} className="shop-card">
            <strong>{item.title}</strong>
            <small>{item.blurb}</small>
            {owned
              ? <button aria-pressed={equipped} onClick={() => {
                  onChange(equipUnlock(item.kind, equipped ? null : item.id));
                  setMessage(equipped ? `${item.title} unequipped.` : `${item.title} equipped.`);
                }}>{equipped ? 'Equipped ✓' : 'Equip'}</button>
              : <button className={afford ? 'primary' : ''} aria-disabled={!afford}
                  onClick={() => buy(item.id, item.title)}>
                  🔒 Unlock · {item.cost} 🪙{afford ? '' : ` (need ${item.cost - wallet.balance} more)`}
                </button>}
          </div>;
        })}
      </div>
    </section>
  </div>;
}

/** Composer: pick a group/topic, get an auto question from the sourced
 * library, attach music, post it as an interactive quiz post. */
export function QuizComposer({ musicPicker, onPost }: {
  musicPicker?: ReactNode;
  onPost: (record: LibraryRecord) => void;
}) {
  const [groupId, setGroupId] = useState('all');
  const [offset, setOffset] = useState(0);
  const wallet = getWallet();
  const pool = [...filterLibrary('quiz', groupId), ...filterLibrary('trivia', groupId)];
  // Prefer questions not answered yet, so the reward is still live.
  const fresh = pool.filter(r => !wallet.answered[r.id]);
  const list = fresh.length ? fresh : pool;
  const record = list.length ? list[offset % list.length] : undefined;
  return <div className="quiz-composer">
    <h2><Icon name="quiz" /> Make a quiz post</h2>
    <p>Pick a group — we auto-pick a sourced question. Friends (you!) tap an
      answer in the feed and earn coins. Balance: {wallet.balance} coins</p>
    <div className="chips chip-rail" aria-label="Quiz group">
      <button aria-pressed={groupId === 'all'} onClick={() => { setGroupId('all'); setOffset(0); }}>All groups</button>
      {libraryGroups.map(id => <button key={id} aria-pressed={groupId === id}
        onClick={() => { setGroupId(id); setOffset(0); }}>{groupName(id)}</button>)}
    </div>
    {record ? <>
      <div className="quiz-composer-preview">
        <div className="quiz-composer-art"><Art id={record.artId} /></div>
        <div><small>{groupName(record.groupId)} · {record.type}</small>
          <strong>{record.question}</strong>
          <small>{record.choices?.join(' · ')}</small></div>
      </div>
      <div className="quiz-composer-actions">
        <button onClick={() => setOffset(o => o + 1)}><Icon name="dice" size={18} /> Another question</button>
        <button className="primary" onClick={() => onPost(record)}>Post quiz to garden</button>
      </div>
    </> : <p>No quiz questions for this group yet.</p>}
    {musicPicker}
  </div>;
}
