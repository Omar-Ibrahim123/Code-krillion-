import { CreatureSvg, type CreatureProps } from "./CreatureSvg";

/** Pearl tier: an open oyster holding a gold pearl. */
export function Oyster(props: CreatureProps) {
  return (
    <CreatureSvg defaultSize={28} {...props}>
      {/* top shell, hinged open */}
      <path d="M6 36 C6 18 34 6 56 20 C46 26 26 32 6 36 Z" fill="#cfc8e0" />
      <g stroke="#9d94b8" strokeWidth="1.3" fill="none" strokeLinecap="round">
        <path d="M10 33 C16 22 30 14 44 14" />
        <path d="M14 34 C22 26 34 21 50 19" />
      </g>
      {/* inner shell */}
      <ellipse cx="33" cy="38" rx="24" ry="7" fill="#3b2f52" />
      <ellipse cx="33" cy="39" rx="20" ry="4.5" fill="#6b5c8a" />
      {/* pearl */}
      <g style={{ filter: "drop-shadow(0 0 4px rgb(255 211 107 / 0.8))" }}>
        <circle cx="34" cy="35" r="7" fill="#ffd36b" />
        <circle cx="31.5" cy="32.5" r="2.2" fill="#fff6d8" />
      </g>
      {/* bottom shell */}
      <path d="M6 38 C10 56 54 58 58 38 Q52 42 46 39 Q40 44 33 40 Q26 44 20 40 Q13 43 6 38 Z" fill="#a89fc0" />
      <g stroke="#857ba3" strokeWidth="1.3" fill="none" strokeLinecap="round">
        <path d="M20 44 Q22 50 26 53" />
        <path d="M33 45 V54" />
        <path d="M46 44 Q44 50 40 53" />
      </g>
    </CreatureSvg>
  );
}
