const pct = (n, total) => (total ? `${(100 * n) / total}%` : '0%');

export function Meter({ correct, wrong, total }) {
  return (
    <div className="meter" aria-hidden="true">
      <span className="ok" style={{ width: pct(correct, total) }} />
      <span className="no" style={{ width: pct(wrong, total) }} />
    </div>
  );
}

export function Counts({ correct, wrong, fresh }) {
  return (
    <p className="counts">
      <span className="ok">
        <i />
        <b>{correct}</b> correct
      </span>
      <span className="no">
        <i />
        <b>{wrong}</b> incorrect
      </span>
      <span>
        <i />
        <b>{fresh}</b> not answered yet
      </span>
    </p>
  );
}
