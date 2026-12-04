import type { CSSProperties } from "react";

type Ray = { left: number; width: number; dur: number; delay: number; alpha: number };

/** Fixed, hand-placed rays so server and client render the same markup. */
const RAYS: readonly Ray[] = [
  { left: 4, width: 9, dur: 15, delay: -3, alpha: 0.8 },
  { left: 17, width: 6, dur: 19, delay: -9, alpha: 0.6 },
  { left: 28, width: 13, dur: 13, delay: -1, alpha: 1 },
  { left: 46, width: 7, dur: 17, delay: -6, alpha: 0.7 },
  { left: 57, width: 11, dur: 21, delay: -12, alpha: 0.9 },
  { left: 72, width: 6, dur: 16, delay: -4, alpha: 0.55 },
  { left: 82, width: 10, dur: 18, delay: -8, alpha: 0.75 },
];

/** Slanting sunlight from the surface. Brightness and length follow --light; gone below 6,500 m. */
export function LightRays() {
  return (
    <div className="trench-rays" aria-hidden="true">
      {RAYS.map((r, i) => (
        <span
          key={i}
          className="trench-ray"
          style={
            {
              left: `${r.left}%`,
              width: `${r.width}vw`,
              "--ray-alpha": r.alpha,
              "--ray-dur": `${r.dur}s`,
              "--ray-delay": `${r.delay}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
