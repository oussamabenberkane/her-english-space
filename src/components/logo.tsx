/**
 * Her English Space mark: an arched window that doubles as a speech bubble,
 * with an "H" whose crossbar curves like a smile. All H strokes share one weight; the bubble corners and tail tip are rounded. Geometry only (no text), so it
 * renders identically everywhere and doubles as the favicon (src/app/icon.svg).
 */
export const INTRO_KEY = "hes-intro-seen";
export const BUBBLE_PATH = "M8 50A42 42 0 0 1 92 50V82A16 16 0 0 1 76 98H49C45 104 37 110 24 111C27 107 28 103 28 98H24A16 16 0 0 1 8 82Z";
export const STEM_LEFT = "M36 32V72";
export const STEM_RIGHT = "M64 32V72";
export const CROSSBAR = "M36 50Q50 64 64 50";

export function Monogram({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 116" aria-hidden="true" focusable="false">
      <path className="mono-bubble" d={BUBBLE_PATH} fill="currentColor" stroke="currentColor" strokeWidth="6" strokeLinejoin="round" />
      <g className="mono-h" fill="none" stroke="var(--mono-ink, #f5dce8)" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
        <path d={STEM_LEFT} pathLength="1" />
        <path d={STEM_RIGHT} pathLength="1" />
        <path d={CROSSBAR} pathLength="1" />
      </g>
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={`wordmark ${className ?? ""}`}>
      Her <i>English</i> Space<small>LEARN · CONNECT · GROW</small>
    </span>
  );
}
