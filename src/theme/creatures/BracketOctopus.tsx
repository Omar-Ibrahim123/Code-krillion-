import { CreatureSvg, type CreatureProps } from "./CreatureSvg";

/** Abyssal Plain companion: an octopus whose outer arms curl into { and }. */
export function BracketOctopus(props: CreatureProps) {
  return (
    <CreatureSvg defaultSize={32} {...props}>
      {/* { } arms */}
      <g stroke="#ff7a8a" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 34 C13 34 18 45 11 47 C18 49 13 60 21 60" />
        <path d="M43 34 C51 34 46 45 53 47 C46 49 51 60 43 60" />
      </g>
      {/* inner arms */}
      <g stroke="#e85b6e" strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M28 36 Q24 44 29 50 Q32 54 28 56" />
        <path d="M36 36 Q40 44 35 50 Q32 54 36 56" />
      </g>
      {/* head */}
      <path d="M16 33 C15 12 49 12 48 33 Q48 37 44 37 L20 37 Q16 37 16 33 Z" fill="#ff7a8a" />
      <ellipse cx="26" cy="20" rx="5" ry="3" fill="#ffb3bd" opacity="0.6" />
      {/* suction spots */}
      <circle cx="22" cy="31" r="1.2" fill="#ffd0d6" />
      <circle cx="42" cy="31" r="1.2" fill="#ffd0d6" />
      {/* eyes */}
      <circle cx="26.5" cy="28" r="3.3" fill="#fff4f5" />
      <circle cx="37.5" cy="28" r="3.3" fill="#fff4f5" />
      <rect x="25" y="27.3" width="3.2" height="1.6" rx="0.8" fill="#2a0a10" />
      <rect x="36" y="27.3" width="3.2" height="1.6" rx="0.8" fill="#2a0a10" />
    </CreatureSvg>
  );
}
