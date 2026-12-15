'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Choices from '@/components/Choices';
import ModelAnswer from '@/components/ModelAnswer';
import { Meter } from '@/components/Meter';
import { chapterById, itemById, itemsFor, answerText } from '@/lib/bank';
import { record, readProgress } from '@/lib/progress';
import { pick, prepare, shuffle, loadCustomSession, saveCustomSession } from '@/lib/session';
import SlideContext from '@/components/SlideContext';

const KIND = {
  mc: 'Multiple choice',
  tf: 'True or false',
  sa: 'Short answer, one paragraph',
  fc: 'Flashcard',
};

export default function StudySession() {
  const params = useSearchParams();
  const c = params.get('c') || 'all';
  const t = params.get('t') || 'quiz';
  const f = params.get('f') || 'smart';
  const n = Number(params.get('n')) || 0;
  const custom = params.get('custom');

  const [queue, setQueue] = useState(null);
  const [total, setTotal] = useState(0);
  const [picked, setPicked] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [missed, setMissed] = useState([]);
  const [firstTry, setFirstTry] = useState(0);
  const [round, setRound] = useState(0);
  const nextRef = useRef(null);

  // Build the queue in the browser so the shuffle and saved progress are available.
  useEffect(() => {
    let items;
    if (custom) {
      const saved = loadCustomSession();
      items = shuffle((saved?.ids || []).map((id) => itemById.get(id)).filter(Boolean));
    } else {
      items = pick(itemsFor(c, t), readProgress(), { filter: f, size: n });
    }
    setQueue(items.map(prepare));
    setTotal(items.length);
    setPicked(null);
    setRevealed(false);
    setMissed([]);
    setFirstTry(0);
  }, [c, t, f, n, custom, round]);

  const current = queue?.[0];
  const closed = current && (current.type === 'mc' || current.type === 'tf');
  const answered = picked !== null;

  // A miss is always saved. Getting it right on the second look clears it from this set,
  // but it stays marked incorrect until you get it right first time in a later set.
  const note = (ok) => {
    if (!ok || !current.again) record(current.id, ok);
    if (!ok) setMissed((m) => (m.includes(current.id) ? m : [...m, current.id]));
    else if (!current.again) setFirstTry((x) => x + 1);
  };

  // Right answers leave the queue; wrong ones go to the back to be asked again.
  const advance = (ok) => {
    setQueue((q) => (ok ? q.slice(1) : [...q.slice(1), { ...prepare(itemById.get(q[0].id)), again: true }]));
    setPicked(null);
    setRevealed(false);
    window.scrollTo({ top: 0 });
  };

  const answer = (i) => {
    if (answered) return;
    setPicked(i);
    note(i === current.correctIndex);
  };

  const grade = (ok) => {
    note(ok);
    advance(ok);
  };

  useEffect(() => {
    if (answered) nextRef.current?.focus();
  }, [answered]);

  useEffect(() => {
    if (!current) return;
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target.tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT') return;
      const key = e.key.toLowerCase();
      const onControl = tag === 'BUTTON' || tag === 'A';
      const go = key === 'enter' || key === ' ';

      if (closed && !answered) {
        let i = -1;
        if (current.type === 'tf') i = key === 't' ? 0 : key === 'f' ? 1 : -1;
        else i = '1234'.indexOf(key) >= 0 ? '1234'.indexOf(key) : 'abcd'.indexOf(key);
        if (i >= 0 && i < current.options.length) answer(i);
      } else if (closed && answered) {
        if ((go && !onControl) || key === 'arrowright') {
          e.preventDefault();
          advance(picked === current.correctIndex);
        }
      } else if (!revealed) {
        if (go && !onControl) {
          e.preventDefault();
          setRevealed(true);
        }
      } else if (key === '1') grade(true);
      else if (key === '2') grade(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const chapter = chapterById[c];
  const backHref = chapter ? `/chapter/${c}` : '/';
  const backLabel = chapter ? chapter.title : 'All chapters';
  const mixed = !chapter || custom;

  if (queue === null) return <main className="page narrow" />;

  if (total === 0) {
    return (
      <main className="page narrow">
        <Link className="crumb" href={backHref}>
          {backLabel}
        </Link>
        <div className="empty">
          <h1 className="section-title">Nothing to study here yet</h1>
          <p className="muted" style={{ marginTop: 6 }}>
            {f === 'missed'
              ? 'You have no questions marked incorrect in this set. Miss a few first, then come back.'
              : f === 'new'
                ? 'You have already answered every question in this set.'
                : 'This set is empty.'}
          </p>
          <Link className="btn" style={{ marginTop: 16 }} href={backHref}>
            Back to {backLabel}
          </Link>
        </div>
      </main>
    );
  }

  if (queue.length === 0) {
    const missedItems = missed.map((id) => itemById.get(id));
    return (
      <main className="page narrow done">
        <Link className="crumb" href={backHref}>
          {backLabel}
        </Link>
        <h1 className="display">Set cleared</h1>
        <p className="big">
          {firstTry} of {total} right on the first try.
          {missedItems.length > 0 && ` ${missedItems.length} needed another go.`}
        </p>

        <div className="actions" style={{ maxWidth: 420 }}>
          {missedItems.length > 0 && (
            <Link
              className="btn"
              href="/study?custom=1"
              onClick={() => {
                saveCustomSession(missed);
                setRound((r) => r + 1);
              }}
            >
              Redo the {missedItems.length} I missed
            </Link>
          )}
          {!custom && (
            <button className="btn quiet" onClick={() => setRound((r) => r + 1)}>
              Start another set
            </button>
          )}
          <Link className="btn quiet" href={backHref}>
            Back to {backLabel}
          </Link>
        </div>

        {missedItems.length > 0 && (
          <section style={{ marginTop: 32 }}>
            <h2 className="section-title">What you missed</h2>
            <ul className="qlist">
              {missedItems.map((q) => (
                <li key={q.id}>
                  <details open>
                    <summary>
                      <span className="dot wrong" />
                      <span>{q.q}</span>
                    </summary>
                    <div className="answer">
                      <p>
                        <b>{q.type === 'sa' ? 'Model answer' : 'Answer'}:</b> {answerText(q)}
                      </p>
                      {q.why && <p className="muted small">{q.why}</p>}
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    );
  }

  const cleared = total - queue.length;
  const redo = queue.filter((q) => missed.includes(q.id)).length;
  const right = answered && picked === current.correctIndex;

  return (
    <main className="page narrow">
      <div className="session-bar">
        <div className="row">
          <Link href={backHref}>Leave</Link>
          <span>
            <b>{cleared}</b> of {total} cleared{redo > 0 && `, ${redo} to redo`}
          </span>
        </div>
        <Meter correct={cleared} wrong={redo} total={total} />
      </div>

      <article className="card" key={`${current.id}-${queue.length}-${cleared}`}>
        <p className="kind">
          {current.sources ? 'Long answer, across lectures' : KIND[current.type]}
          {mixed ? `, ${chapterById[current.chapter].title}` : ''}
          {current.again && <span className="badge">second look</span>}
        </p>

        {closed && (
          <>
            <h1 className="stem">{current.q}</h1>
            <Choices
              options={current.options}
              picked={picked}
              correctIndex={current.correctIndex}
              reveal={answered}
              onPick={answer}
            />
            {answered ? (
              <>
                <div className={`verdict${right ? '' : ' no'}`} role="status">
                  <h3>
                    {right
                      ? 'Correct'
                      : `Not quite. The answer is ${current.type === 'mc' ? `${'ABCD'[current.correctIndex]}: ` : ''}${current.options[current.correctIndex]}.`}
                  </h3>
                  <p>{current.why}</p>
                  {!right && <p className="small muted">This one goes to the back of the queue so you see it again.</p>}
                  {right && current.again && (
                    <p className="small muted">
                      Cleared for now. It stays on your incorrect list until you get it first time.
                    </p>
                  )}
                </div>
                <SlideContext context={current.context} />
                <div className="dock">
                  <button ref={nextRef} className="btn" onClick={() => advance(right)}>
                    {queue.length === 1 && right ? 'Finish' : 'Next question'}
                  </button>
                </div>
              </>
            ) : (
              <p className="hint">
                {current.type === 'tf' ? (
                  <>
                    Press <kbd>T</kbd> or <kbd>F</kbd>.
                  </>
                ) : (
                  <>
                    Press <kbd>1</kbd> to <kbd>4</kbd>, then <kbd>Enter</kbd> for the next question.
                  </>
                )}
              </p>
            )}
          </>
        )}

        {current.type === 'sa' && (
          <>
            <h1 className="stem">{current.q}</h1>
            <textarea
              name="draft"
              className="draft"
              placeholder="Write your paragraph here, then compare it with the model answer."
              aria-label="Your answer"
            />
            {revealed ? (
              <>
                <ModelAnswer item={current} />
                <div className="dock two">
                  <button className="btn bad" onClick={() => grade(false)}>
                    Ask me again
                  </button>
                  <button className="btn good" onClick={() => grade(true)}>
                    I had it
                  </button>
                </div>
              </>
            ) : (
              <div className="dock">
                <button className="btn" onClick={() => setRevealed(true)}>
                  Show model answer
                </button>
              </div>
            )}
          </>
        )}

        {current.type === 'fc' && (
          <>
            <button
              className={`flash${revealed ? ' back' : ''}`}
              onClick={() => setRevealed((r) => !r)}
              aria-label={revealed ? 'Show the term' : 'Show the definition'}
            >
              {revealed ? <span className="def">{current.def}</span> : <span className="term">{current.q}</span>}
            </button>
            {revealed ? (
              <div className="dock two">
                <button className="btn bad" onClick={() => grade(false)}>
                  Still learning
                </button>
                <button className="btn good" onClick={() => grade(true)}>
                  Know it
                </button>
              </div>
            ) : (
              <div className="dock">
                <button className="btn" onClick={() => setRevealed(true)}>
                  Show definition
                </button>
              </div>
            )}
          </>
        )}
      </article>
    </main>
  );
}
