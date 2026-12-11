// Answer buttons for multiple choice (A to D) and true or false (T / F).
export default function Choices({ options, picked, correctIndex, reveal, onPick }) {
  const two = options.length === 2;
  return (
    <div className={`choices${two ? ' two' : ''}`}>
      {options.map((opt, i) => {
        let cls = 'choice';
        if (reveal) cls += i === correctIndex ? ' right' : i === picked ? ' miss' : ' dim';
        else if (i === picked) cls += ' chosen';
        return (
          <button
            key={i}
            type="button"
            className={cls}
            disabled={reveal}
            aria-pressed={i === picked}
            onClick={() => onPick(i)}
          >
            <span className="key">{two ? opt[0] : 'ABCD'[i]}</span>
            <span>{opt}</span>
          </button>
        );
      })}
    </div>
  );
}
