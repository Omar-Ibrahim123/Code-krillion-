import { SPRITES, spriteSize, type Sprite as SpriteData, type SpriteName } from "./sprites";

/** A pixel sprite in the DOM, as crisp SVG rects (server-renderable, scales by whole pixels). */
export function Sprite({ name, scale = 3, title, className }: { name: SpriteName; scale?: number; title?: string; className?: string }) {
  const { w, h } = spriteSize(name);
  const { rows, pal } = SPRITES[name] as SpriteData;
  const rects: React.ReactNode[] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      const ch = row[x];
      let n = 1;
      while (x + n < row.length && row[x + n] === ch) n++;
      if (pal[ch]) rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={n} height={1} fill={pal[ch]} />);
      x += n;
    }
  });
  return (
    <svg
      width={w * scale}
      height={h * scale}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {rects}
    </svg>
  );
}
