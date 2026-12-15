export default function SlideContext({ context }) {
  if (!context?.length) return null;
  return (
    <aside className="slide-context" aria-label="From the slides">
      {context.map((s) => (
        <div key={`${s.deck || ''}${s.n}`} className="slide-context-item">
          <p className="slide-context-kicker">
            From slide {s.n}
            {s.deck && <> of {s.deck}</>}
          </p>
          <h4>{s.title}</h4>
          <p>{s.text}</p>
        </div>
      ))}
    </aside>
  );
}
