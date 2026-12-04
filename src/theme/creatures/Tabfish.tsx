import { CreatureSvg, type CreatureProps } from "./CreatureSvg";

/** Sunlit Shallows companion: an amber reef fish wearing a Tab key (→|) on its flank. */
export function Tabfish(props: CreatureProps) {
  return (
    <CreatureSvg defaultSize={32} {...props}>
      {/* tail */}
      <path d="M13 32 L2 21 Q5 32 2 43 Z" fill="#c97f1f" />
      {/* dorsal and pelvic fins */}
      <path d="M22 19 Q30 7 42 17 Z" fill="#c97f1f" />
      <path d="M28 44 Q32 52 38 45 Z" fill="#c97f1f" />
      {/* body */}
      <path d="M10 32 C17 17 41 14 55 29 Q58 32 55 35 C41 50 17 47 10 32 Z" fill="#f2a93b" />
      <path d="M14 35 C22 44 40 46 52 36 C40 42 24 41 14 35 Z" fill="#ffd48a" opacity="0.8" />
      {/* tab glyph →| */}
      <g stroke="#6b3d0a" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M20 31 H34" />
        <path d="M29.5 26.5 L34 31 L29.5 35.5" />
        <path d="M38 25 V37" />
      </g>
      {/* eye */}
      <circle cx="47" cy="28.5" r="3.4" fill="#0b1b24" />
      <circle cx="48.2" cy="27.4" r="1.1" fill="#ffffff" />
    </CreatureSvg>
  );
}
