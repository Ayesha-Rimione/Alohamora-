import React from "react";
import { REGION_LAYOUT, WORLD_BOUNDS, type MapWaypoint } from "@/lib/marauder-map";

interface MinimapProps {
  viewX: number;
  viewY: number;
  viewWidth: number;
  viewHeight: number;
  waypoints: MapWaypoint[];
  onNavigate: (x: number, y: number) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export function Minimap({
  viewX,
  viewY,
  viewWidth,
  viewHeight,
  waypoints,
  onNavigate,
  isOpen,
  onToggle,
}: MinimapProps) {
  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={onToggle}
        className="absolute bottom-4 right-4 z-20 rounded-xl border border-[#7a5838]/60 bg-[#f6ebd6]/95 px-3.5 py-2 text-xs font-serif font-bold text-[#3b2416] shadow-md hover:bg-[#ead7b4]"
        title="Open Overview Map"
      >
        Overview Map
      </button>
    );
  }

  const mmWidth = 196;
  const mmHeight = 132;

  function worldToMinimap(wx: number, wy: number) {
    const nx = (wx - WORLD_BOUNDS.minX) / WORLD_BOUNDS.width;
    const ny = (wy - WORLD_BOUNDS.minY) / WORLD_BOUNDS.height;
    return {
      mx: nx * mmWidth,
      my: ny * mmHeight,
    };
  }

  function handleMinimapClick(e: React.MouseEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / mmWidth;
    const ny = (e.clientY - rect.top) / mmHeight;
    const wx = WORLD_BOUNDS.minX + nx * WORLD_BOUNDS.width;
    const wy = WORLD_BOUNDS.minY + ny * WORLD_BOUNDS.height;
    onNavigate(wx, wy);
  }

  const vpTL = worldToMinimap(viewX, viewY);
  const vpBR = worldToMinimap(viewX + viewWidth, viewY + viewHeight);
  const clampedLeft = Math.max(0, Math.min(mmWidth - 14, vpTL.mx));
  const clampedTop = Math.max(0, Math.min(mmHeight - 10, vpTL.my));
  const vpW = Math.max(14, Math.min(mmWidth - clampedLeft, vpBR.mx - vpTL.mx));
  const vpH = Math.max(10, Math.min(mmHeight - clampedTop, vpBR.my - vpTL.my));

  const castle = REGION_LAYOUT.career;
  const castlePt = worldToMinimap(castle.hubX, castle.hubY);

  return (
    <div className="absolute bottom-4 right-4 z-20 hidden sm:block rounded-2xl border-2 border-[#7a5838]/65 bg-[#f4e7cf]/95 p-2.5 shadow-md">
      <div className="flex items-center justify-between pb-1 px-1 text-[11px] font-serif font-bold text-[#3b2416]">
        <span>Overview</span>
        <button
          type="button"
          onClick={onToggle}
          className="text-[#6b472d] hover:text-[#3b2416] px-1"
          aria-label="Hide overview map"
        >
          ✕
        </button>
      </div>

      <svg
        width={mmWidth}
        height={mmHeight}
        className="rounded-lg border border-[#8f6a47]/50 bg-[#ead9ba] cursor-crosshair"
        onClick={handleMinimapClick}
      >
        {/* Subtle region washes */}
        {Object.values(REGION_LAYOUT).map((r) => {
          const pt = worldToMinimap(r.hubX, r.hubY);
          return (
            <circle
              key={r.id}
              cx={pt.mx}
              cy={pt.my}
              r={r.id === "career" ? 13 : 11}
              fill="#dfc9a6"
              stroke="#8f6a47"
              strokeWidth="0.7"
              strokeDasharray="2 2"
              opacity="0.75"
            />
          );
        })}

        {/* Waypoint dots */}
        {waypoints.map((w) => {
          const pt = worldToMinimap(w.x, w.y);
          return (
            <circle
              key={w.id}
              cx={pt.mx}
              cy={pt.my}
              r={w.kind === "region_hub" ? 2.6 : 1.5}
              fill={
                w.statusTone === "completed"
                  ? "#3c6e47"
                  : w.statusTone === "developing"
                    ? "#9b6b1f"
                    : "#5c3e28"
              }
              opacity={w.kind === "career_castle" ? 0 : 0.85}
            />
          );
        })}

        {/* Single Central Castle badge */}
        <circle cx={castlePt.mx} cy={castlePt.my} r={8} fill="var(--house-badge-bg)" stroke="#f6ebd6" strokeWidth="1.2" />
        <path
          d={`M ${castlePt.mx - 3.5} ${castlePt.my + 3} L ${castlePt.mx - 3.5} ${castlePt.my - 2} L ${castlePt.mx} ${castlePt.my - 5} L ${castlePt.mx + 3.5} ${castlePt.my - 2} L ${castlePt.mx + 3.5} ${castlePt.my + 3} Z`}
          fill="var(--house-badge-fg)"
        />

        {/* Viewport Box */}
        <rect
          x={clampedLeft}
          y={clampedTop}
          width={vpW}
          height={vpH}
          fill="#8f6a47"
          fillOpacity="0.16"
          stroke="var(--purple-rich)"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}
