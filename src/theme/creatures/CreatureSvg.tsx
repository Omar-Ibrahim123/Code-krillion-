import type { CSSProperties, ReactNode } from "react";

export type CreatureProps = {
  /** Rendered width and height in px. */
  size?: number;
  className?: string;
  /** Accessible name. Without it the creature is decorative (aria-hidden). */
  title?: string;
};

type CreatureSvgProps = CreatureProps & {
  defaultSize: number;
  viewBox?: string;
  style?: CSSProperties;
  children: ReactNode;
};

/** Shared <svg> shell: sizing plus the decorative/labelled a11y switch. */
export function CreatureSvg({ size, className, title, defaultSize, viewBox = "0 0 64 64", style, children }: CreatureSvgProps) {
  const px = size ?? defaultSize;
  const a11y = title ? { role: "img" as const, "aria-label": title } : { "aria-hidden": true as const };
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox}
      width={px}
      height={px}
      className={className}
      style={style}
      focusable="false"
      {...a11y}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}
