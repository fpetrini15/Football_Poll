const TENS = [
  { yards: "10", slice: 2 },
  { yards: "20", slice: 3 },
  { yards: "30", slice: 4 },
  { yards: "40", slice: 5 },
  { yards: "50", slice: 6 },
  { yards: "40", slice: 7 },
  { yards: "30", slice: 8 },
  { yards: "20", slice: 9 },
  { yards: "10", slice: 10 },
] as const;

/** 12 slices: end zone, 10 tens, end zone. Numbers sit on the 10-yard lines. */
const SLICE = 100 / 12;

export function FieldBackdrop() {
  return (
    <div className="field-backdrop" aria-hidden="true">
      {TENS.map(({ yards, slice }) => (
        <span
          key={`${yards}-${slice}`}
          className="field-yard-num"
          style={{ top: `${slice * SLICE}%` }}
        >
          <span className="field-yard-left">{yards}</span>
          <span className="field-yard-right">{yards}</span>
        </span>
      ))}
    </div>
  );
}
