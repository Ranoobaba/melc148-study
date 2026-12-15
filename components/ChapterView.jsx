'use client';

import Link from 'next/link';
import { useState } from 'react';
import StarTile from '@/components/StarTile';
import { Meter, Counts } from '@/components/Meter';
import { chapterById, isQuestion, TYPE_LABEL, answerText } from '@/lib/bank';
import { useProgress, tally, statusOf } from '@/lib/progress';
import SlideContext from '@/components/SlideContext';

const TABS = [
  ['wrong', 'Incorrect'],
  ['new', 'Not answered'],
  ['correct', 'Correct'],
];

export default function ChapterView({ id }) {
  const chapter = chapterById[id];
  const progress = useProgress();
  const [tab, setTab] = useState('wrong');

  const questions = chapter.items.filter(isQuestion);
  const cards = chapter.items.filter((it) => it.type === 'fc');
  const overall = tally(questions, progress);
  const byType = ['mc', 'tf', 'sa'].map((type) => [
    type,
    tally(
      questions.filter((q) => q.type === type),
      progress,
    ),
  ]);
  const cardTally = tally(cards, progress);

  const listed = questions
    .filter((q) => statusOf(progress, q.id) === tab)
    .sort((a, b) => (progress[b.id]?.w || 0) - (progress[a.id]?.w || 0));

  const study = (params) => `/study?c=${id}&${params}`;

  return (
    <main className="page">
      <Link className="crumb" href="/">
        All chapters
      </Link>

      <header className="chapter-head">
        <StarTile {...overall} label={`${overall.correct} of ${overall.total} correct`} />
        <div>
          <p className="muted small">Chapter {chapter.n}</p>
          <h1 className="display">{chapter.title}</h1>
        </div>
      </header>

      <div style={{ marginTop: 16 }}>
        <Meter {...overall} />
        <Counts {...overall} />
        <p className="small muted" style={{ marginTop: 6 }}>
          A question counts as correct when you got it right first time, the last time it came up.
        </p>
      </div>

      <div className="home-grid">
        <section>
          <h2 className="section-title">Study this chapter</h2>
          <p className="muted small" style={{ marginTop: 4 }}>
            Multiple choice and true or false together. Anything you miss goes to the back of the queue until you get it
            right.
          </p>
          <div className="size-picker">
            <Link className="btn" href={study('t=quiz&n=15')}>
              15 questions
            </Link>
            <Link className="btn quiet" href={study('t=quiz&n=30')}>
              30 questions
            </Link>
            <Link className="btn quiet" href={study('t=quiz')}>
              All {byType[0][1].total + byType[1][1].total}
            </Link>
          </div>

          <div className="type-table">
            {byType.map(([type, t]) => (
              <div className="type-row" key={type}>
                <h3>{TYPE_LABEL[type]}</h3>
                <Link className="btn quiet" href={study(`t=${type}`)}>
                  Practice
                </Link>
                <Meter {...t} />
                <Counts {...t} />
              </div>
            ))}
            <div className="type-row">
              <h3>Flashcards</h3>
              <Link className="btn quiet" href={study('t=fc')}>
                Flip through
              </Link>
              <p className="small muted" style={{ gridColumn: '1 / -1' }}>
                {cards.length} key people, terms and dates. {cardTally.correct} marked as known.
              </p>
            </div>
          </div>
        </section>

        <aside>
          <h2 className="section-title">Fix mistakes</h2>
          <div className="actions">
            <Link
              className="action primary"
              href={study('t=all&f=missed')}
              aria-disabled={overall.wrong === 0}
              tabIndex={overall.wrong === 0 ? -1 : undefined}
            >
              <strong>Redo incorrect ({overall.wrong})</strong>
              <span className="small">Only the questions you last got wrong, most-missed first.</span>
            </Link>
            <Link
              className="action"
              href={study('t=quiz&f=new')}
              aria-disabled={overall.fresh === 0}
              tabIndex={overall.fresh === 0 ? -1 : undefined}
            >
              <strong>Only ones I have not seen</strong>
              <span className="small muted">Skip everything you have already answered.</span>
            </Link>
          </div>
        </aside>
      </div>

      <section style={{ marginTop: 36 }}>
        <h2 className="section-title">Every question in this chapter</h2>
        <div className="tabs" role="tablist">
          {TABS.map(([key, label]) => (
            <button key={key} role="tab" className="tab" aria-selected={tab === key} onClick={() => setTab(key)}>
              {label} ({key === 'wrong' ? overall.wrong : key === 'new' ? overall.fresh : overall.correct})
            </button>
          ))}
        </div>

        {listed.length === 0 ? (
          <p className="empty muted">
            {tab === 'wrong'
              ? 'Nothing marked incorrect. Questions you miss will collect here.'
              : tab === 'new'
                ? 'You have answered every question in this chapter at least once.'
                : 'No correct answers yet. Start a set above.'}
          </p>
        ) : (
          <ul className="qlist">
            {listed.map((q) => (
              <li key={q.id}>
                <details>
                  <summary>
                    <span className={`dot ${statusOf(progress, q.id)}`} />
                    <span>
                      {q.q}
                      {progress[q.id]?.w > 0 && (
                        <span className="badge">
                          missed {progress[q.id].w === 1 ? 'once' : `${progress[q.id].w} times`}
                        </span>
                      )}
                    </span>
                  </summary>
                  <div className="answer">
                    <p>
                      <b>{q.type === 'sa' ? 'Model answer' : 'Answer'}:</b> {answerText(q)}
                    </p>
                    {q.why && <p className="muted small">{q.why}</p>}
                    <SlideContext context={q.context} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
