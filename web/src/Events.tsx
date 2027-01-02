// Live-style events UI: calendar + room. Local simulation, labelled
// in-app; chat/poll crowd are fictional, quiz is sourced library content.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Art } from './Art';
import { Icon } from './Icon';
import {
  EVENT_BADGE, addReaction, chatWindow, eventQuizRecords, eventWhenLabel,
  getEventDef, getEventState, joinEvent, pollResults, reactionChoices,
  scheduleEvents, toggleReminder, votePoll,
} from './events';
import type { EventInstance, EventState } from './events';
import { answerQuiz, grantEventBadge, quizAnswerFor } from './rewards';
import type { Wallet } from './rewards';
import { isCorrect } from './kpopLibrary';

function useNow(stepMs = 1000) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), stepMs);
    return () => window.clearInterval(t);
  }, [stepMs]);
  return now;
}

export function EventCalendar({ onJoin }: { onJoin: (e: EventInstance) => void }) {
  const now = useNow();
  const [state, setState] = useState<EventState>(getEventState);
  const events = useMemo(() => scheduleEvents(now), [Math.floor(now / 60_000)]);
  return <section className="events" aria-label="Live events calendar">
    <h3 className="profile-grid-title"><Icon name="calendar" size={20} /> Live events</h3>
    <p className="profile-note">In-app event simulation — local only, no stream and no other people.
      Chat and poll crowds are fictional; quiz questions are sourced.</p>
    <div className="event-list">
      {events.map(e => <article key={e.instanceId} className={`event-card${e.status === 'live' ? ' live' : ''}`}>
        <div className="event-thumb"><Art id={e.artId} /></div>
        <div className="event-card-body">
          <p className="event-kind">
            {e.status === 'live'
              ? <span className="event-live-pill"><Icon name="broadcast" size={14} /> LIVE DEMO</span>
              : <span className="event-soon-pill"><Icon name="calendar" size={14} /> UPCOMING</span>}
            <span>{e.groupLabel}</span>
          </p>
          <h4>{e.title}</h4>
          <p className="event-when" role="timer">{eventWhenLabel(e, now)}</p>
          {state.badges.includes(e.instanceId) &&
            <p className="event-badge-earned"><Icon name="trophy" size={16} /> {EVENT_BADGE.title} badge earned</p>}
          <div className="event-card-actions">
            {e.status === 'live'
              ? <button className="primary" onClick={() => onJoin(e)}>
                  <Icon name="broadcast" size={18} /> Join live room</button>
              : <button aria-pressed={state.reminders.includes(e.instanceId)}
                  onClick={() => setState(toggleReminder(e.instanceId))}>
                  <Icon name="bell" size={18} /> {state.reminders.includes(e.instanceId) ? 'Reminder set' : 'Remind me'}</button>}
          </div>
        </div>
      </article>)}
    </div>
  </section>;
}

export function EventRoom({ instance, onBack, onWallet }: {
  instance: EventInstance; onBack: () => void; onWallet: (w: Wallet) => void;
}) {
  const def = getEventDef(instance.eventId)!;
  const now = useNow();
  const [state, setState] = useState<EventState>(getEventState);
  const [badgeNote, setBadgeNote] = useState('');
  const [answers, setAnswers] = useState<Record<string, { choice: number; earned: number; already: boolean }>>({});
  const tick = Math.floor(now / 4000);
  const yourVote = state.votes[instance.instanceId] ?? null;
  const results = pollResults(def, yourVote);
  const records = eventQuizRecords(def);

  const joinedRef = useRef<string | null>(null);
  useEffect(() => {
    if (joinedRef.current === instance.instanceId) return;
    joinedRef.current = instance.instanceId;
    const joined = joinEvent(instance);
    setState(joined.state);
    if (joined.badgeEarned) {
      const grant = grantEventBadge();
      onWallet(grant.wallet);
      setBadgeNote(`Participation badge earned: ${EVENT_BADGE.title}`);
    } else if (joined.state.badges.includes(instance.instanceId)) {
      setBadgeNote(`${EVENT_BADGE.title} badge already earned for this event`);
    }
    // Join once per room mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [instance.instanceId]);

  const answer = (recordId: string, choice: number) => {
    if (answers[recordId]) return;
    const result = answerQuiz(recordId, choice);
    onWallet(result.wallet);
    setAnswers(a => ({
      ...a,
      [recordId]: { choice: result.choice, earned: result.earned, already: result.alreadyAnswered },
    }));
  };

  return <section className="create-hub discover event-room" aria-label={`Live room: ${instance.title}`}>
    <header>
      <button className="back-button" onClick={onBack} aria-label="Back to Discover">‹ Discover</button>
      <h1>{instance.title}</h1>
      <p>{instance.groupLabel}</p>
    </header>
    <div className="event-stage">
      <div className="event-stage-art"><Art id={instance.artId} /></div>
      <div className="event-stage-mascot"><Art id={instance.mascotId} /></div>
      <p className="event-stage-live"><span className="event-live-pill">
        <Icon name="broadcast" size={14} /> LIVE-STYLE DEMO</span>
        <span role="timer">{eventWhenLabel(instance, now)}</span></p>
    </div>
    <p className="profile-note">{instance.blurb} This room runs entirely on your device —
      the audience chat and poll crowd are fictional.</p>
    {badgeNote && <p className="event-badge-earned" role="status">
      <Icon name="trophy" size={18} /> {badgeNote}</p>}

    <h3 className="profile-grid-title"><Icon name="comment" size={20} /> Audience chat · fictional</h3>
    <div className="event-chat" aria-label="Fictional audience chat">
      {chatWindow(def, tick).map((line, i) =>
        <p key={`${line.handle}-${i}`}><strong>{line.handle}</strong> {line.text}</p>)}
      {(state.reactions[instance.instanceId] ?? []).map((r, i) =>
        <p key={`you-${i}`} className="event-chat-you"><strong>@you</strong> {r}</p>)}
    </div>
    <div className="chips" aria-label="Send a curated reaction">
      {reactionChoices.map(r =>
        <button key={r} onClick={() => setState(addReaction(instance.instanceId, r))}>{r}</button>)}
    </div>

    <h3 className="profile-grid-title"><Icon name="poll" size={20} /> Audience poll · fictional crowd</h3>
    <p className="event-poll-q">{def.poll.question}</p>
    <div className="event-poll">
      {def.poll.options.map((option, i) => <button key={option}
        className={yourVote === i ? 'voted' : undefined}
        aria-pressed={yourVote === i}
        aria-label={yourVote === null ? `Vote for ${option}` : `${option}, ${results[i].pct} percent`}
        onClick={() => setState(votePoll(instance.instanceId, i, def.poll.options.length))}>
        <span className="event-poll-label">{option}{yourVote === i ? ' · your vote' : ''}</span>
        {yourVote !== null && <>
          <span className="event-poll-bar" aria-hidden="true">
            <span style={{ width: `${results[i].pct}%` }} /></span>
          <span className="event-poll-pct">{results[i].pct}%</span></>}
      </button>)}
    </div>
    {yourVote !== null && <p className="profile-note" role="status">
      Vote counted once for this event. Percentages include the fictional crowd.</p>}

    <h3 className="profile-grid-title"><Icon name="quiz" size={20} /> Quiz round · sourced, coins once per question</h3>
    <div className="event-quiz-list">
      {records.map((record, round) => {
        const mine = answers[record.id];
        const prior = !mine ? quizAnswerFor(record.id) : null;
        const shown = mine?.choice ?? prior?.choice ?? null;
        return <article key={record.id} className="event-quiz">
          <p className="event-kind"><span>Round {round + 1} of {records.length}</span></p>
          <h4>{record.question}</h4>
          <div className="library-choices">
            {record.choices?.map((choice, i) => <button key={choice}
              disabled={shown !== null && shown >= 0}
              className={shown === null || shown < 0 ? '' : i === record.answerIndex ? 'correct' : i === shown ? 'wrong' : ''}
              aria-pressed={shown === i}
              onClick={() => answer(record.id, i)}>{choice}</button>)}
          </div>
          {shown !== null && shown >= 0 && <p className="library-reveal" role="status">
            {isCorrect(record, shown) ? 'Correct! ' : 'Not quite. '}
            {mine && mine.earned ? `+${mine.earned} coins. ` : ''}
            {(mine?.already || prior) ? 'Already answered before — no repeat coins. ' : ''}
            {record.explanation}</p>}
          {record.sourceUrl && <p className="library-source">
            Source: <a href={record.sourceUrl} target="_blank" rel="noreferrer">official page</a>
            {' '}· reviewed {record.reviewedAt}</p>}
        </article>;
      })}
    </div>
  </section>;
}
