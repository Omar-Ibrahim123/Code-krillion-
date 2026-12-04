import { CreatureSvg, type CreatureProps } from "./CreatureSvg";

/** Midnight Shelf companion: a violet squid whose tentacles end in -> arrows. */
export function PointerSquid(props: CreatureProps) {
  return (
    <CreatureSvg defaultSize={32} {...props}>
      {/* tentacles with arrow tips */}
      <g stroke="#c3b1ff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M25 38 Q19 46 13 52" />
        <path d="M11 47 L13 52 L8 53" />
        <path d="M29 39 Q27 49 26 58" />
        <path d="M23 55 L26 58 L29 55" />
        <path d="M35 39 Q37 49 38 58" />
        <path d="M35 55 L38 58 L41 55" />
        <path d="M39 38 Q45 46 51 52" />
        <path d="M56 53 L51 52 L53 47" />
      </g>
      {/* fins */}
      <path d="M24 14 L14 20 L22 24 Z" fill="#7a5ae0" />
      <path d="M40 14 L50 20 L42 24 Z" fill="#7a5ae0" />
      {/* mantle: an arrowhead pointing up */}
      <path d="M32 3 L44 22 Q45 34 39 39 L25 39 Q19 34 20 22 Z" fill="#9b7bff" />
      <path d="M32 9 L38 21 Q38 28 34 30 Z" fill="#c3b1ff" opacity="0.5" />
      {/* eyes */}
      <circle cx="27" cy="32" r="3.2" fill="#f4f0ff" />
      <circle cx="37" cy="32" r="3.2" fill="#f4f0ff" />
      <circle cx="27.6" cy="32.6" r="1.6" fill="#170c33" />
      <circle cx="37.6" cy="32.6" r="1.6" fill="#170c33" />
    </CreatureSvg>
  );
}
