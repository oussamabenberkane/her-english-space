/**
 * Her English Space mark: an arched window that doubles as a speech bubble,
 * with an "H" whose crossbar curves like a smile. Geometry only (no text), so it
 * renders identically everywhere and doubles as the favicon (src/app/icon.svg).
 */
export const INTRO_KEY = "hes-intro-seen";
export const BUBBLE_PATH = "M8 44A40 40 0 0 1 88 44V84a10 10 0 0 1-10 10H44L22 109 27 94H18A10 10 0 0 1 8 84Z";
export const STEM_LEFT = "M33 35V75";
export const STEM_RIGHT = "M63 35V75";
export const CROSSBAR = "M33 54Q48 70 63 54";

export function Monogram({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 96 112" aria-hidden="true" focusable="false">
      <path className="mono-bubble" d={BUBBLE_PATH} fill="currentColor" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
      <g className="mono-h" fill="none" stroke="var(--mono-ink, #f5dce8)" strokeWidth="9" strokeLinecap="round">
        <path d={STEM_LEFT} pathLength="1" />
        <path d={STEM_RIGHT} pathLength="1" />
        <path d={CROSSBAR} strokeWidth="6" pathLength="1" />
      </g>
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={`wordmark ${className ?? ""}`}>
      <b>HER</b>
      <i>english</i>
      <b>SPACE</b>
    </span>
  );
}
