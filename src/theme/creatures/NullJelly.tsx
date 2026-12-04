import { CreatureSvg, type CreatureProps } from "./CreatureSvg";

const GLOW = { filter: "drop-shadow(0 0 3px rgb(255 211 107 / 0.75)) drop-shadow(0 0 10px rgb(255 211 107 / 0.35))" };

/** Hadal Trench companion: a glowing gold jellyfish with ∅ (null) on its bell. */
export function NullJelly({ className, ...props }: CreatureProps) {
  return (
    <CreatureSvg defaultSize={32} className={className} style={GLOW} {...props}>
      {/* tentacles */}
      <g stroke="#ffd36b" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.8">
        <path d="M19 32 q-3 7 0 13 q3 7 -1 13" />
        <path d="M27 33 q3 7 0 13 q-3 7 1 11" />
        <path d="M37 33 q-3 7 0 13 q3 7 -1 11" />
        <path d="M45 32 q3 7 0 13 q-3 7 1 13" />
      </g>
      <g stroke="#fff0c2" strokeWidth="1.2" fill="none" strokeLinecap="round" opacity="0.6">
        <path d="M32 33 q-2 8 1 15" />
      </g>
      {/* bell with scalloped rim */}
      <path
        d="M12 31 C12 10 52 10 52 31 Q49 35 45 32 Q41 36 37 32 Q32 36 27 32 Q23 36 19 32 Q15 35 12 31 Z"
        fill="#ffd36b"
      />
      <path d="M17 24 C19 14 31 11 38 13 C28 14 21 18 17 24 Z" fill="#fff6d8" opacity="0.7" />
      {/* ∅ */}
      <g stroke="#8a5d0c" strokeWidth="2.4" fill="none" strokeLinecap="round">
        <circle cx="32" cy="23" r="5.5" />
        <path d="M26 30 L38 16" />
      </g>
    </CreatureSvg>
  );
}
