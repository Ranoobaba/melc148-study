'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Choices from '@/components/Choices';
import ModelAnswer from '@/components/ModelAnswer';
import { chapters, chapterById, parts } from '@/lib/bank';
import { record } from '@/lib/progress';
import { buildExam, saveCustomSession } from '@/lib/session';
import SlideContext from '@/components/SlideContext';

const SECTIONS = [
  ['mc', 'Multiple choice'],
  ['tf', 'True or false'],
  ['sa', 'Short answer'],
];

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function ExamPage() {
  const router = useRouter();
  const [exam, setExam] = useState(null);
  const [answers, setAnswers] = useState({});
  const [selfMarks, setSelfMarks] = useState({});
  const [handedIn, setHandedIn] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [scope, setScope] = useState('all');

  useEffect(() => {
    if (!exam || handedIn) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [exam, handedIn]);

  const start = (nextScope = scope) => {
    setScope(nextScope);
    setExam(buildExam({ scope: nextScope }));
    setAnswers({});
    setSelfMarks({});
    setHandedIn(false);
    setConfirming(false);
    setSeconds(0);
    window.scrollTo({ top: 0 });
  };

  if (!exam) {
    return (
      <main className="page narrow">
        <Link className="crumb" href="/">
          All chapters
        </Link>
        <h1 className="display" style={{ fontSize: 'clamp(2.4rem, 8vw, 3.6rem)' }}>
          Mock exam
        </h1>
        <div className="stack" style={{ marginTop: 14, maxWidth: '60ch' }}>
          <p>
            Same shape as the midterm: 30 multiple choice, 10 true or false and 2 short answers, spread evenly over the
            chapters you pick. Unless you pick the midterm chapters, one short answer is a predicted big-theme question
            that spans several lectures. The final&apos;s format has not been announced yet, so this assumes it matches.
            A new paper is drawn every time.
          </p>
          <p className="muted">
            You get no feedback until you hand it in. The clock only counts up, so treat one lecture period as your
            limit. Your results feed the chapter scores and the list of questions to redo.
          </p>
        </div>
        <div className="size-picker" style={{ marginTop: 22 }}>
          <button className="btn" onClick={() => start('all')}>
            Whole course
          </button>
          {[...parts]
            .reverse()
            .filter((p) => p.id !== 'themes' && p.chapters.length && p.chapters.length < chapters.length)
            .map((p) => (
              <button
                key={p.id}
                className="btn quiet"
                title={`Chapters ${p.chapters[0].n} to ${p.chapters[p.chapters.length - 1].n}`}
                onClick={() => start(p.id)}
              >
                {p.title}
              </button>
            ))}
        </div>
      </main>
    );
  }

  const closed = exam.filter((q) => q.type !== 'sa');
  const answeredCount =
    closed.filter((q) => answers[q.id] !== undefined).length +
    exam.filter((q) => q.type === 'sa' && (answers[q.id] || '').trim()).length;
  const isRight = (q) => answers[q.id] === q.correctIndex;

  const handIn = () => {
    closed.forEach((q) => record(q.id, isRight(q)));
    setHandedIn(true);
    setConfirming(false);
    window.scrollTo({ top: 0 });
  };

  const markShort = (q, ok) => {
    setSelfMarks((m) => ({ ...m, [q.id]: ok }));
    record(q.id, ok);
  };

  const score = closed.filter(isRight).length;
  const wrongIds = [
    ...closed.filter((q) => !isRight(q)).map((q) => q.id),
    ...exam.filter((q) => q.type === 'sa' && selfMarks[q.id] === false).map((q) => q.id),
  ];
  let number = 0;

  return (
    <main className="page narrow">
      {handedIn ? (
        <header>
          <Link className="crumb" href="/">
            All chapters
          </Link>
          <p className="muted">Your score, in {clock(seconds)}</p>
          <p className="score">
            {score}
            <span className="muted" style={{ fontSize: '0.45em' }}>
              {' '}
              / {closed.length}
            </span>
          </p>
          <div className="score-grid">
            {SECTIONS.slice(0, 2).map(([type, label]) => {
              const qs = closed.filter((q) => q.type === type);
              return (
                <div key={type}>
                  <span>{label}</span>
                  <b>
                    {qs.filter(isRight).length} / {qs.length}
                  </b>
                </div>
              );
            })}
            {chapters.map((c) => {
              const qs = closed.filter((q) => q.chapter === c.id);
              if (!qs.length) return null;
              return (
                <div key={c.id}>
                  <span>
                    {c.n}. {c.title}
                  </span>
                  <b>
                    {qs.filter(isRight).length} / {qs.length}
                  </b>
                </div>
              );
            })}
          </div>
          <div className="size-picker" style={{ marginTop: 18 }}>
            {wrongIds.length > 0 && (
              <button
                className="btn"
                onClick={() => {
                  saveCustomSession(wrongIds);
                  router.push('/study?custom=1');
                }}
              >
                Drill the {wrongIds.length} I missed
              </button>
            )}
            <button className="btn quiet" onClick={() => start()}>
              Take another exam
            </button>
          </div>
          <p className="muted small" style={{ marginTop: 14 }}>
            Mark your two short answers against the model paragraphs at the bottom.
          </p>
        </header>
      ) : (
        <header className="spread">
          <h1 className="section-title">Mock exam</h1>
          <Link className="crumb" style={{ margin: 0 }} href="/">
            Quit
          </Link>
        </header>
      )}

      {SECTIONS.map(([type, label]) => {
        const qs = exam.filter((q) => q.type === type);
        if (!qs.length) return null;
        return (
          <section key={type}>
            <h2 className="section-title exam-section">
              {label} ({qs.length})
            </h2>
            {qs.map((q) => {
              number += 1;
              return (
                <div className="exam-q" key={q.id}>
                  <p className="kind">
                    Question {number}
                    {handedIn && `, ${chapterById[q.chapter].title}`}
                    {handedIn && type !== 'sa' && answers[q.id] === undefined && (
                      <span className="badge">left blank</span>
                    )}
                  </p>
                  <h3 className="stem">{q.q}</h3>

                  {type !== 'sa' ? (
                    <>
                      <Choices
                        options={q.options}
                        picked={answers[q.id] ?? null}
                        correctIndex={q.correctIndex}
                        reveal={handedIn}
                        onPick={(i) => setAnswers((a) => ({ ...a, [q.id]: i }))}
                      />
                      {handedIn && (
                        <div className={`verdict${isRight(q) ? '' : ' no'}`}>
                          <h3>{isRight(q) ? 'Correct' : `Answer: ${q.options[q.correctIndex]}`}</h3>
                          <p>{q.why}</p>
                        </div>
                      )}
                      {handedIn && <SlideContext context={q.context} />}
                    </>
                  ) : (
                    <>
                      <textarea
                        name={`answer-${q.id}`}
                        className="draft"
                        placeholder="One paragraph."
                        aria-label={`Answer to question ${number}`}
                        value={answers[q.id] || ''}
                        readOnly={handedIn}
                        onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                      />
                      {handedIn && (
                        <>
                          <ModelAnswer item={q} />
                          <div className="size-picker">
                            <button
                              className={`btn ${selfMarks[q.id] === true ? 'good' : 'quiet'}`}
                              onClick={() => markShort(q, true)}
                            >
                              I had it
                            </button>
                            <button
                              className={`btn ${selfMarks[q.id] === false ? 'bad' : 'quiet'}`}
                              onClick={() => markShort(q, false)}
                            >
                              Needs work
                            </button>
                          </div>
                        </>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </section>
        );
      })}

      {!handedIn && (
        <div className="exam-dock">
          <span>
            <span className="clock">{clock(seconds)}</span>
            <span className="muted small">
              {' '}
              {answeredCount} of {exam.length} answered
            </span>
          </span>
          {confirming ? (
            <span className="spread">
              <button className="btn quiet" onClick={() => setConfirming(false)}>
                Keep going
              </button>
              <button className="btn" onClick={handIn}>
                Hand in with {exam.length - answeredCount} blank
              </button>
            </span>
          ) : (
            <button className="btn" onClick={() => (answeredCount < exam.length ? setConfirming(true) : handIn())}>
              Hand in
            </button>
          )}
        </div>
      )}
    </main>
  );
}
