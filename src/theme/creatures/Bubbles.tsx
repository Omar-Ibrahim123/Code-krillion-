import { CreatureSvg, type CreatureProps } from "./CreatureSvg";

/** Surfaced tier: a few rising bubbles. */
export function Bubbles(props: CreatureProps) {
  return (
    <CreatureSvg defaultSize={28} {...props}>
      <g fill="rgb(159 232 240 / 0.12)" stroke="#9fe8f0" strokeWidth="2.2">
        <circle cx="25" cy="41" r="13" />
        <circle cx="45" cy="24" r="8.5" />
        <circle cx="46" cy="48" r="5" />
        <circle cx="18" cy="14" r="4.5" />
      </g>
      <g stroke="#e6fbfd" strokeWidth="2" fill="none" strokeLinecap="round">
        <path d="M17 36 Q19 31 24 30" />
        <path d="M41 21 Q42 18.5 45 18" />
      </g>
    </CreatureSvg>
  );
}
