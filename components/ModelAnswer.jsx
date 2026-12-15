'use client';

import Link from 'next/link';
import { useState } from 'react';

// The marking guide for a short answer: tick the points your paragraph covered.
export default function ModelAnswer({ item }) {
  const [ticked, setTicked] = useState(() => new Set());
  const toggle = (i) =>
    setTicked((prev) => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });

  return (
    <div className="model">
      {item.sources?.length > 0 && (
        <p className="sources small">
          Draws on{' '}
          {item.sources.map((s, i) => (
            <span key={s.id}>
              {i > 0 && (i === item.sources.length - 1 ? ' and ' : ', ')}
              <Link href={`/chapter/${s.id}`}>{s.title}</Link>
            </span>
          ))}
        </p>
      )}
      <h3>
        What a full answer covers ({ticked.size} of {item.points.length} ticked)
      </h3>
      <ul>
        {item.points.map((p, i) => (
          <li key={i}>
            <label>
              <input type="checkbox" checked={ticked.has(i)} onChange={() => toggle(i)} />
              <span>{p}</span>
            </label>
          </li>
        ))}
      </ul>
      <h3>Model paragraph</h3>
      <p style={{ marginTop: 6 }}>{item.model}</p>
    </div>
  );
}
