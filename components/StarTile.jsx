import { useId } from 'react';

// An eight-pointed star tile. Emerald glaze rises from the bottom for correct answers,
// with a bole-red band above it for the ones last answered wrong.
const STAR = Array.from({ length: 16 }, (_, k) => {
  const r = k % 2 === 0 ? 45 : 34.4;
  const a = (Math.PI / 8) * k - Math.PI / 2;
  return `${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`;
}).join(' ');

const TOP = 5;
const SPAN = 90;

export default function StarTile({ correct = 0, wrong = 0, total = 0, label }) {
  const clip = `star${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const okH = total ? (SPAN * correct) / total : 0;
  const noH = total ? (SPAN * wrong) / total : 0;

  return (
    <svg className="tile" viewBox="0 0 100 100" role="img" aria-label={label}>
      <defs>
        <clipPath id={clip}>
          <polygon points={STAR} />
        </clipPath>
      </defs>
      <rect className="tile-ground" x="0" y="0" width="100" height="100" rx="5" />
      <path
        className="tile-corner"
        d="M0 15 A15 15 0 0 0 15 0 M85 0 A15 15 0 0 0 100 15 M100 85 A15 15 0 0 0 85 100 M15 100 A15 15 0 0 0 0 85"
      />
      <polygon className="tile-star" points={STAR} />
      <g clipPath={`url(#${clip})`}>
        <rect className="tile-correct" x="0" y={TOP + SPAN - okH} width="100" height={okH} />
        <rect className="tile-wrong" x="0" y={TOP + SPAN - okH - noH} width="100" height={noH} />
      </g>
      <polygon className="tile-outline" points={STAR} />
    </svg>
  );
}
