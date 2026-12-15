'use client';

import Link from 'next/link';
import { useState } from 'react';
import StarTile from '@/components/StarTile';
import { Meter, Counts } from '@/components/Meter';
import { chapters, chapterById, allItems, isQuestion, parts } from '@/lib/bank';
import { useProgress, tally, resetProgress } from '@/lib/progress';
import { accountsEnabled, syncEnabled } from '@/lib/config';

const questions = allItems.filter(isQuestion);
const cardCount = allItems.length - questions.length;
const newPart = parts.find((p) => p.id === 'final');
const themeCount = chapterById.themes ? chapterById.themes.items.length : 0;
const deckCount = chapters.filter((c) => c.id !== 'themes').length;

export default function Home() {
  const progress = useProgress();
  const [confirmReset, setConfirmReset] = useState(false);
  const overall = tally(questions, progress);

  return (
    <main className="page">
      <div className="top">
        <header className="masthead">
          <h1 className="display">MELC 148 final drill</h1>
          <p>
            {questions.length} practice questions and {cardCount} flashcards, written from all {deckCount} lecture
            decks on bCourses. The midterm was 30 multiple choice, 10 true or false and 2 one-paragraph short answers.
          </p>
        </header>

        <nav className="frieze" aria-label="Chapter progress">
          {chapters.map((c) => {
            const t = tally(c.items.filter(isQuestion), progress);
            return (
              <Link key={c.id} href={`/chapter/${c.id}`} title={c.title}>
                <StarTile {...t} label={`${c.title}: ${t.correct} of ${t.total} correct, ${t.wrong} incorrect`} />
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="home-grid">
        <section>
          <h2 className="section-title">Chapters</h2>
          {parts.map((p) => (
            <div key={p.id} className="part">
              <h3 className="part-title">{p.title}</h3>
              <ol className="chapter-list" start={p.chapters[0]?.n}>
                {p.chapters.map((c) => {
                  const t = tally(c.items.filter(isQuestion), progress);
                  return (
                    <li key={c.id}>
                      <Link className="chapter-row" href={`/chapter/${c.id}`}>
                        <span className="num">{c.n}</span>
                        <span className="name">{c.title}</span>
                        <span className="body">
                          <span className="blurb muted small">{c.blurb}</span>
                          <Meter {...t} />
                          <Counts {...t} />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </section>

        <aside className="side">
          <h2 className="section-title">Practice</h2>
          <div className="actions">
            <Link className="action primary" href="/exam">
              <strong>Take a mock exam</strong>
              <span className="small">
                30 multiple choice, 10 true or false, 2 short answers, from the whole course or only what came after
                the midterm.
              </span>
            </Link>
            {themeCount > 0 && (
              <Link className="action" href="/study?c=themes&t=sa">
                <strong>Predicted long questions ({themeCount})</strong>
                <span className="small muted">
                  Big themes that cut across several lectures. Write a paragraph, then mark it against the key points.
                </span>
              </Link>
            )}
            <Link
              className="action"
              href="/study?c=all&t=all&f=missed"
              aria-disabled={overall.wrong === 0}
              tabIndex={overall.wrong === 0 ? -1 : undefined}
            >
              <strong>Redo what I got wrong ({overall.wrong})</strong>
              <span className="small muted">Every question you last answered incorrectly, most-missed first.</span>
            </Link>
            {newPart && newPart.chapters.length > 0 && (
              <Link className="action" href={`/study?c=${newPart.id}&t=quiz&n=30`}>
                <strong>Mixed set of 30, since the midterm</strong>
                <span className="small muted">
                  Multiple choice and true or false from the {newPart.chapters.length} new chapters, weakest first.
                </span>
              </Link>
            )}
            <Link className="action" href="/study?c=all&t=quiz&n=30">
              <strong>Mixed set of 30, whole course</strong>
              <span className="small muted">
                Multiple choice and true or false from all {deckCount} chapters, weakest first.
              </span>
            </Link>
          </div>

          <div style={{ marginTop: 22 }}>
            <Meter {...overall} />
            <Counts {...overall} />
            <p className="small muted" style={{ marginTop: 12 }}>
              {syncEnabled
                ? 'Progress is saved to your account.'
                : accountsEnabled
                  ? 'Progress is saved in this browser, under your account.'
                  : 'Progress is saved in this browser only.'}{' '}
              {confirmReset ? (
                <>
                  Erase all of it?{' '}
                  <button
                    className="linkish"
                    onClick={() => {
                      resetProgress();
                      setConfirmReset(false);
                    }}
                  >
                    Yes, erase
                  </button>{' '}
                  <button className="linkish" onClick={() => setConfirmReset(false)}>
                    Keep it
                  </button>
                </>
              ) : (
                <button className="linkish" onClick={() => setConfirmReset(true)}>
                  Erase progress
                </button>
              )}
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
