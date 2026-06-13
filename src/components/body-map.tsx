import type { BodyRegion, BodyView, Side } from "@/lib/types";
import { severityHex } from "@/lib/ui";

const FRONT_BASE: Record<string, { x: number; y: number }> = {
  shoulder: { x: 30, y: 56 },
  abdomen: { x: 50, y: 86 },
  groin: { x: 50, y: 100 },
  quad: { x: 50, y: 122 },
  knee: { x: 50, y: 150 },
  ankle: { x: 50, y: 186 },
};

const BACK_BASE: Record<string, { x: number; y: number }> = {
  shoulder: { x: 30, y: 56 },
  back: { x: 50, y: 92 },
  glute: { x: 50, y: 108 },
  hamstring: { x: 50, y: 130 },
  calf: { x: 50, y: 162 },
  achilles: { x: 50, y: 184 },
};

function pos(view: BodyView, id: string, side?: Side) {
  const base = (view === "front" ? FRONT_BASE : BACK_BASE)[id] ?? { x: 50, y: 110 };
  const dx = side === "L" ? -11 : side === "R" ? 11 : 0;
  return { x: base.x + dx, y: base.y };
}

function Silhouette() {
  return (
    <g fill="#1a1d23" stroke="rgba(122,128,144,0.25)" strokeWidth={1}>
      <circle cx={50} cy={22} r={10} />
      <rect x={36} y={33} width={28} height={58} rx={12} />
      <rect x={23} y={37} width={8} height={46} rx={4} />
      <rect x={69} y={37} width={8} height={46} rx={4} />
      <rect x={40} y={89} width={9} height={94} rx={4} />
      <rect x={51} y={89} width={9} height={94} rx={4} />
    </g>
  );
}

function FigureView({
  view,
  regions,
}: {
  view: BodyView;
  regions: BodyRegion[];
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 100 200" className="h-44 w-auto">
        <Silhouette />
        {regions.map((r, i) => {
          const { x, y } = pos(view, r.id, r.side);
          const c = severityHex(r.severity);
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={11} fill={c} opacity={0.18} />
              <circle cx={x} cy={y} r={5.5} fill={c} />
            </g>
          );
        })}
      </svg>
      <span className="label">{view}</span>
    </div>
  );
}

export function BodyMap({ regions }: { regions: BodyRegion[] }) {
  return (
    <div className="flex items-start justify-center gap-8">
      <FigureView view="front" regions={regions.filter((r) => r.view === "front")} />
      <FigureView view="back" regions={regions.filter((r) => r.view === "back")} />
    </div>
  );
}
