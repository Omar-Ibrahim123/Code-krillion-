/**
 * Small school fish for the background (decorative, always aria-hidden). All face right;
 * FishSchool flips them with scaleX. viewBox 48 × 24, so width = size, height = size / 2.
 */

type FishShapeProps = { size: number; color: string; accent?: string };

const VIEW = "0 0 48 24";

/** Filled reef fish for the sunlit and twilight zones. */
export function ReefFish({ size, color, accent }: FishShapeProps) {
  return (
    <svg viewBox={VIEW} width={size} height={size / 2} aria-hidden="true" focusable="false">
      <path d="M11 12 L2 4 Q4.5 12 2 20 Z" fill={color} />
      <path d="M17 5.5 Q23 0.5 30 4.5 Z" fill={color} opacity="0.85" />
      <path d="M8 12 C14 3 33 1.5 44 10 Q46 12 44 14 C33 22.5 14 21 8 12 Z" fill={color} />
      {accent ? <path d="M22 5 Q20 12 22 19" stroke={accent} strokeWidth="2.2" fill="none" opacity="0.7" /> : null}
      <circle cx="37.5" cy="10.5" r="2" fill="#06141c" />
    </svg>
  );
}

/** Dark midnight fish with a row of glowing photophores. */
export function GlowFish({ size, color, accent = "#3ff2dc" }: FishShapeProps) {
  return (
    <svg viewBox={VIEW} width={size} height={size / 2} aria-hidden="true" focusable="false">
      <path d="M11 12 L2 5 Q4.5 12 2 19 Z" fill={color} />
      <path d="M8 12 C14 4 33 2 44 10 Q46 12 44 14 C33 22 14 20 8 12 Z" fill={color} />
      <g fill={accent} style={{ filter: `drop-shadow(0 0 2px ${accent})` }}>
        <circle cx="16" cy="14.5" r="0.9" />
        <circle cx="21" cy="15.5" r="0.9" />
        <circle cx="26" cy="16" r="0.9" />
        <circle cx="31" cy="15.5" r="0.9" />
        <circle cx="38" cy="10.5" r="1.5" />
      </g>
    </svg>
  );
}

/** Outline lanternfish for the abyssal and hadal zones: glowing strokes and a lure. */
export function Lanternfish({ size, color, accent }: FishShapeProps) {
  const lure = accent ?? color;
  return (
    <svg
      viewBox="0 -6 48 30"
      width={size}
      height={(size * 30) / 48}
      aria-hidden="true"
      focusable="false"
      style={{ filter: `drop-shadow(0 0 3px ${color})`, overflow: "visible" }}
    >
      <g stroke={color} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 12 C15 4 33 2.5 44 10.5 Q45.5 12 44 13.5 C33 21.5 15 20 9 12 Z" />
        <path d="M10 12 L2 5 L4.5 12 L2 19 Z" />
        <path d="M37 6 Q40 -3 47 -1" />
        <path d="M30 13.5 Q35 15 40 13" opacity="0.7" />
      </g>
      <circle cx="37.5" cy="10.5" r="1.4" fill={color} />
      <circle cx="47.5" cy="-1" r="2" fill={lure} style={{ filter: `drop-shadow(0 0 4px ${lure})` }} />
    </svg>
  );
}
