import { CreatureSvg, type CreatureProps } from "./CreatureSvg";

/** Twilight Reef companion: a shrimp whose head and curled tail make a semicolon. */
export function SemicolonShrimp(props: CreatureProps) {
  return (
    <CreatureSvg defaultSize={32} {...props}>
      {/* antennae */}
      <g stroke="#ffb08f" strokeWidth="1.4" fill="none" strokeLinecap="round">
        <path d="M32 13 C24 4 14 5 6 12" />
        <path d="M33 11 C28 2 18 1 11 4" />
      </g>
      {/* legs */}
      <g stroke="#e0603c" strokeWidth="1.6" strokeLinecap="round">
        <path d="M37 33 l-5 4" />
        <path d="M39 38 l-6 3" />
        <path d="M39 43 l-6 1" />
      </g>
      {/* curled body: the comma */}
      <path d="M40 24 C53 26 55 42 45 50 C39 55 31 54 27 48" stroke="#ff8a5c" strokeWidth="10" fill="none" strokeLinecap="round" />
      {/* segments */}
      <g stroke="#c8482a" strokeWidth="1.3" fill="none" strokeLinecap="round" opacity="0.85">
        <path d="M45 27 l-4 6" />
        <path d="M50 34 l-6 3" />
        <path d="M50 42 l-6 0" />
        <path d="M45 48 l-4 -4" />
      </g>
      {/* tail fan */}
      <path d="M28 48 L18 44 L21 50 L17 56 Z" fill="#e0603c" />
      {/* head: the dot */}
      <circle cx="38" cy="15" r="7.5" fill="#ff8a5c" />
      <circle cx="35.5" cy="13.5" r="2" fill="#20110c" />
      <circle cx="36" cy="13" r="0.6" fill="#ffffff" />
    </CreatureSvg>
  );
}
