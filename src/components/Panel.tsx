import type { Zone } from "@/src/config/game";

/** The three little buttons on a window. Just for show. */
function Keys() {
  return (
    <svg className="keys" width="80" height="22" viewBox="0 0 40 11" shapeRendering="crispEdges" aria-hidden="true">
      {[0, 14, 28].map((x) => (
        <g key={x}>
          <path fill="#14101f" d={`M${x} 0h12v11h-12z`} />
          <path fill="#f4f2f6" d={`M${x} 0h11v10h-11z`} />
          <path fill="#86818f" d={`M${x + 1} 1h10v9h-10z`} />
          <path fill="#c9c5cf" d={`M${x + 1} 1h9v8h-9z`} />
        </g>
      ))}
      <path fill="#14101f" d="M3 7h5v1H3zM17 2h6v5h-6zM31 2h1v1h-1zM32 3h1v1h-1zM33 4h1v1h-1zM34 5h1v1h-1zM35 6h1v1h-1zM35 2h1v1h-1zM34 3h1v1h-1zM32 5h1v1h-1zM31 6h1v1h-1z" />
      <path fill="#c9c5cf" d="M18 4h4v2h-4z" />
    </svg>
  );
}

type Props = { skin?: Zone; title: React.ReactNode; right?: React.ReactNode; className?: string; body?: string; children: React.ReactNode };

/** A box of UI that looks native to the layer it's in: window, editor pane, text-mode box or worse. */
export function Panel({ skin = "desktop", title, right, className = "", body = "p-5 sm:p-7", children }: Props) {
  return (
    <div className={"panel " + className} data-skin={skin}>
      <div className="bar">
        <span>{title}</span>
        {right === undefined ? null : <span className="right">{right}</span>}
        <Keys />
      </div>
      <div className={body}>{children}</div>
    </div>
  );
}
