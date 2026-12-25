import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Briefcase,
  Compass,
  FolderGit2,
  Globe,
  GraduationCap,
  Layers,
  LocateFixed,
  Minus,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trophy,
} from "lucide-react";

import { api, USE_MOCK_API } from "@/lib/api";
import type { EvidenceItem, MapPayload } from "@/lib/api/types";
import { CAREERS } from "@/data/skills";
import {
  buildMarauderMapGraph,
  WORLD_BOUNDS,
  type MapRegionKey,
  type MapWaypoint,
  type MapWaypointKind,
} from "@/lib/marauder-map";
import { cn } from "@/lib/utils";
import { useApp } from "@/state/app-state";
import { CartographicBorder, CartographicDefs } from "./CartographicAssets";
import { Minimap } from "./Minimap";
import { NodeInspector } from "./NodeInspector";

const ZOOM_MIN = 0.34;
const ZOOM_MAX = 2.6;
const ZOOM_WHEEL_FACTOR = 0.0012;

type ZoomTier = "world" | "territory" | "quest";
type MapFilter = "all" | MapRegionKey;

function deriveZoomTier(z: number): ZoomTier {
  if (z < 0.72) return "world";
  if (z < 1.25) return "territory";
  return "quest";
}

function getWaypointBadgeLetter(kind: MapWaypointKind): string {
  switch (kind) {
    case "skill":
      return "✦";
    case "competition":
      return "⚔";
    case "opportunity":
      return "💼";
    case "course":
      return "📖";
    case "project":
      return "</>";
    case "resource":
      return "📜";
    default:
      return "•";
  }
}

function getWaypointToneColors(tone: MapWaypoint["statusTone"]) {
  switch (tone) {
    case "completed":
      return { ring: "#2f6b43", fill: "#edf6ee", text: "#1f4d2e", badge: "#2f6b43" };
    case "developing":
      return { ring: "#9d6a1a", fill: "#fcf3e1", text: "#69440a", badge: "#9d6a1a" };
    case "missing":
      return { ring: "#8a4236", fill: "#f9ece9", text: "#682c22", badge: "#8a4236" };
    default:
      return { ring: "#6b472d", fill: "#f5ead6", text: "#3b2416", badge: "#6b472d" };
  }
}

/** Ribbon banner drawn in flat aged-parchment sepia ink */
function ParchmentRibbon({
  x,
  y,
  title,
  subtitle,
  isCastle = false,
  scale = 1,
}: {
  x: number;
  y: number;
  title: string;
  subtitle?: string;
  isCastle?: boolean;
  scale?: number;
}) {
  const width = Math.max(150, Math.min(260, (title.length * 9.5 + 46) * (isCastle ? 1.15 : 1)));
  const height = subtitle ? (isCastle ? 50 : 42) : 32;
  const rx = x - width / 2;
  const ry = y;

  return (
    <g transform={`translate(${x},${y}) scale(${scale}) translate(${-x},${-y})`} className="pointer-events-none">
      {/* Left & Right folded ribbon tails */}
      <polygon
        points={`${rx + 8},${ry + 6} ${rx - 14},${ry + 11} ${rx - 7},${ry + height / 2 + 4} ${rx - 14},${ry + height - 2} ${rx + 8},${ry + height - 5}`}
        fill="#d9c39e"
        stroke="#3b2416"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <polygon
        points={`${rx + width - 8},${ry + 6} ${rx + width + 14},${ry + 11} ${rx + width + 7},${ry + height / 2 + 4} ${rx + width + 14},${ry + height - 2} ${rx + width - 8},${ry + height - 5}`}
        fill="#d9c39e"
        stroke="#3b2416"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Main banner scroll */}
      <rect
        x={rx}
        y={ry}
        width={width}
        height={height}
        rx={5}
        fill={isCastle ? "#f7ebd2" : "#efe0c4"}
        stroke="#3b2416"
        strokeWidth={isCastle ? "2" : "1.6"}
      />
      <rect
        x={rx + 3}
        y={ry + 3}
        width={width - 6}
        height={height - 6}
        rx={3}
        fill="none"
        stroke="#8f6a47"
        strokeWidth="0.9"
      />
      <text
        x={x}
        y={ry + (subtitle ? (isCastle ? 22 : 18) : 20)}
        textAnchor="middle"
        fontFamily="Cinzel, serif"
        fontWeight="700"
        fontSize={isCastle ? 15 : 12.5}
        fill="#2c1a10"
      >
        {title}
      </text>
      {subtitle && (
        <text
          x={x}
          y={ry + (isCastle ? 40 : 33)}
          textAnchor="middle"
          fontFamily="IM Fell English, serif"
          fontStyle="italic"
          fontSize={isCastle ? 12 : 10.5}
          fill="#6b472d"
        >
          {subtitle}
        </text>
      )}
    </g>
  );
}

export function MarauderMapCanvas() {
  const { state } = useApp();
  const svgRef = useRef<SVGSVGElement>(null);
  const hasAutoFitted = useRef(false);

  const [svgSize, setSvgSize] = useState({ w: 1200, h: 760 });
  const [zoom, setZoom] = useState(0.58);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [isDraggingState, setIsDraggingState] = useState(false);

  const isDragging = useRef(false);
  const dragMoved = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });
  const pinchDist = useRef<number | null>(null);

  const [activeCareerRoleId, setActiveCareerRoleId] = useState<string>(
    state.profile.targetRole || "aiml",
  );
  const [regionFilter, setRegionFilter] = useState<MapFilter>("all");
  const [selectedWaypointId, setSelectedWaypointId] = useState<string | null>(null);
  const [minimapOpen, setMinimapOpen] = useState(true);
  const [legendOpen, setLegendOpen] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Backend map & evidence synchronization
  const [liveMap, setLiveMap] = useState<MapPayload | null>(null);
  const [backendEvidences, setBackendEvidences] = useState<Record<string, EvidenceItem[]>>({});
  const [isLoading, setIsLoading] = useState<boolean>(!USE_MOCK_API);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Sync role if profile loads async after mount
  useEffect(() => {
    if (state.profile.targetRole) {
      setActiveCareerRoleId(state.profile.targetRole);
    }
  }, [state.profile.targetRole]);

  const fetchLiveMap = useCallback(async (roleId: string) => {
    if (USE_MOCK_API) {
      setIsLoading(false);
      setLoadError(null);
      return;
    }
    setIsLoading(true);
    setLoadError(null);
    try {
      const [mapRes, skillsRes] = await Promise.all([
        api.map.getMap(roleId),
        api.skills.getSkills().catch(() => ({} as Record<string, { evidences?: EvidenceItem[] }>)),
      ]);
      setLiveMap(mapRes);
      const evMap: Record<string, EvidenceItem[]> = {};
      for (const [skillId, sk] of Object.entries(skillsRes)) {
        if (Array.isArray(sk?.evidences)) {
          evMap[skillId] = sk.evidences;
        }
      }
      setBackendEvidences(evMap);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Could not sync map with server.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLiveMap(activeCareerRoleId);
  }, [activeCareerRoleId, fetchLiveMap]);

  // Build real-data cartographic graph
  const graph = useMemo(
    () =>
      buildMarauderMapGraph({
        roleId: activeCareerRoleId,
        profile: state.profile,
        skills: state.skills,
        courses: state.courses,
        onboarded: state.onboarded,
        liveMap,
        skillEvidences: backendEvidences,
      }),
    [activeCareerRoleId, state.profile, state.skills, state.courses, state.onboarded, liveMap, backendEvidences],
  );

  const selectedWaypoint = useMemo(
    () => graph.waypoints.find((w) => w.id === selectedWaypointId) ?? null,
    [graph.waypoints, selectedWaypointId],
  );

  const selectedRegionWaypoints = useMemo(() => {
    if (!selectedWaypoint || selectedWaypoint.kind !== "region_hub") return [];
    return graph.waypoints.filter(
      (w) => w.region === selectedWaypoint.region && w.kind !== "region_hub",
    );
  }, [graph.waypoints, selectedWaypoint]);

  const zoomTier = deriveZoomTier(zoom);

  // Measure container + initial fit
  useEffect(() => {
    const container = svgRef.current?.parentElement;
    if (!container) return;

    const updateSize = (w: number, h: number) => {
      if (w <= 0 || h <= 0) return;
      setSvgSize({ w, h });
      if (!hasAutoFitted.current) {
        hasAutoFitted.current = true;
        const pad = 28;
        const zx = (w - pad * 2) / WORLD_BOUNDS.width;
        const zy = (h - pad * 2) / WORLD_BOUNDS.height;
        const fitZ = Math.max(ZOOM_MIN, Math.min(0.82, Math.min(zx, zy)));
        setZoom(fitZ);
        setPanX(0);
        setPanY(0);
      }
    };

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) updateSize(rect.width, rect.height);
    });
    ro.observe(container);
    updateSize(container.clientWidth, container.clientHeight);
    return () => ro.disconnect();
  }, []);

  // Coordinate helpers
  function worldToScreen(wx: number, wy: number) {
    return {
      sx: wx * zoom + svgSize.w / 2 + panX,
      sy: wy * zoom + svgSize.h / 2 + panY,
    };
  }

  function screenToWorld(sx: number, sy: number) {
    return {
      wx: (sx - svgSize.w / 2 - panX) / zoom,
      wy: (sy - svgSize.h / 2 - panY) / zoom,
    };
  }

  function applyZoom(newZoom: number, screenX: number, screenY: number) {
    const clamped = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, newZoom));
    const wx = (screenX - svgSize.w / 2 - panX) / zoom;
    const wy = (screenY - svgSize.h / 2 - panY) / zoom;
    setPanX(screenX - svgSize.w / 2 - wx * clamped);
    setPanY(screenY - svgSize.h / 2 - wy * clamped);
    setZoom(clamped);
  }

  function fitToMap() {
    const pad = 28;
    const zx = (svgSize.w - pad * 2) / WORLD_BOUNDS.width;
    const zy = (svgSize.h - pad * 2) / WORLD_BOUNDS.height;
    const fitZ = Math.max(ZOOM_MIN, Math.min(0.82, Math.min(zx, zy)));
    setZoom(fitZ);
    setPanX(0);
    setPanY(0);
  }

  const navigateTo = useCallback(
    (wx: number, wy: number, targetZoom?: number) => {
      const z = targetZoom !== undefined ? Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, targetZoom)) : zoom;
      setPanX(-(wx * z));
      setPanY(-(wy * z));
      if (targetZoom !== undefined) setZoom(z);
    },
    [zoom],
  );

  function setZoomPreset(tier: ZoomTier) {
    if (tier === "world") {
      fitToMap();
    } else if (tier === "territory") {
      applyZoom(0.95, svgSize.w / 2, svgSize.h / 2);
    } else {
      applyZoom(1.45, svgSize.w / 2, svgSize.h / 2);
    }
  }

  // Pointer & touch handlers
  function handleWheel(e: React.WheelEvent<SVGSVGElement>) {
    e.preventDefault();
    const rect = svgRef.current!.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const delta = -e.deltaY * ZOOM_WHEEL_FACTOR * zoom;
    applyZoom(zoom + delta, sx, sy);
  }

  function handleMouseDown(e: React.MouseEvent<SVGSVGElement>) {
    if (e.button !== 0) return;
    isDragging.current = true;
    dragMoved.current = false;
    lastMouse.current = { x: e.clientX, y: e.clientY };
    setIsDraggingState(true);
  }

  function handleMouseMove(e: React.MouseEvent<SVGSVGElement>) {
    if (!isDragging.current) return;
    const dx = e.clientX - lastMouse.current.x;
    const dy = e.clientY - lastMouse.current.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved.current = true;
    lastMouse.current = { x: e.clientX, y: e.clientY };
    setPanX((p) => p + dx);
    setPanY((p) => p + dy);
  }

  function handleMouseUp() {
    isDragging.current = false;
    setIsDraggingState(false);
  }

  function handleTouchStart(e: React.TouchEvent<SVGSVGElement>) {
    if (e.touches.length === 2) {
      const t0 = e.touches[0]!;
      const t1 = e.touches[1]!;
      pinchDist.current = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
    } else if (e.touches.length === 1) {
      const t = e.touches[0]!;
      lastMouse.current = { x: t.clientX, y: t.clientY };
    }
  }

  function handleTouchMove(e: React.TouchEvent<SVGSVGElement>) {
    e.preventDefault();
    if (e.touches.length === 2 && pinchDist.current !== null) {
      const t0 = e.touches[0]!;
      const t1 = e.touches[1]!;
      const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
      const scale = dist / pinchDist.current;
      const midX = (t0.clientX + t1.clientX) / 2;
      const midY = (t0.clientY + t1.clientY) / 2;
      const rect = svgRef.current!.getBoundingClientRect();
      applyZoom(zoom * scale, midX - rect.left, midY - rect.top);
      pinchDist.current = dist;
    } else if (e.touches.length === 1) {
      const t = e.touches[0]!;
      const dx = t.clientX - lastMouse.current.x;
      const dy = t.clientY - lastMouse.current.y;
      lastMouse.current = { x: t.clientX, y: t.clientY };
      setPanX((p) => p + dx);
      setPanY((p) => p + dy);
    }
  }

  function handleTouchEnd(e: React.TouchEvent<SVGSVGElement>) {
    if (e.touches.length < 2) pinchDist.current = null;
  }

  // Visible waypoints filtered by region selector & zoom tier
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return graph.waypoints
      .filter(
        (w) =>
          w.title.toLowerCase().includes(q) ||
          w.subtitle.toLowerCase().includes(q) ||
          w.description.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [searchQuery, graph.waypoints]);

  function focusAndOpen(wp: MapWaypoint) {
    const targetZ = wp.kind === "career_castle" ? 0.95 : wp.kind === "region_hub" ? 1.0 : 1.45;
    navigateTo(wp.x, wp.y, targetZ);
    setSelectedWaypointId(wp.id);
    setSearchOpen(false);
    setSearchQuery("");
  }

  // Minimap viewport in world coordinates
  const vpTopLeft = screenToWorld(0, 0);
  const vpBottomRight = screenToWorld(svgSize.w, svgSize.h);
  const viewWidth = vpBottomRight.wx - vpTopLeft.wx;
  const viewHeight = vpBottomRight.wy - vpTopLeft.wy;

  const showChildNodes = zoomTier !== "world" || regionFilter !== "all";
  const studentLevel = Math.max(1, Math.min(20, Math.round(graph.coveragePercent / 5) + 1));

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden rounded-3xl border-2 border-[#7a5838]/55 bg-[#efe0c2] shadow-magic">
      {/* ── PARCHMENT SVG WORLD ── */}
      <div className="relative flex-1 overflow-hidden">
        <svg
          ref={svgRef}
          width={svgSize.w}
          height={svgSize.h}
          className="absolute inset-0 touch-none select-none"
          style={{ cursor: isDraggingState ? "grabbing" : "grab" }}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          role="img"
          aria-label={`Interactive Marauder Map for ${graph.role.title}`}
        >
          <CartographicDefs />

          {/* Aged parchment wash + grain */}
          <rect width={svgSize.w} height={svgSize.h} fill="url(#parchment-vignette)" />
          <rect
            width={svgSize.w}
            height={svgSize.h}
            fill="#8b5a2b"
            filter="url(#parchment-stipple)"
            opacity="0.18"
          />

          {/* Subtle cartographic latitude/longitude lines */}
          <g opacity="0.14" stroke="#7a5538" strokeWidth="0.6">
            {[-800, -400, 0, 400, 800].map((wx) => {
              const p1 = worldToScreen(wx, WORLD_BOUNDS.minY);
              const p2 = worldToScreen(wx, WORLD_BOUNDS.maxY);
              return <line key={`vx-${wx}`} x1={p1.sx} y1={p1.sy} x2={p2.sx} y2={p2.sy} />;
            })}
            {[-450, -150, 150, 450].map((wy) => {
              const p1 = worldToScreen(WORLD_BOUNDS.minX, wy);
              const p2 = worldToScreen(WORLD_BOUNDS.maxX, wy);
              return <line key={`hy-${wy}`} x1={p1.sx} y1={p1.sy} x2={p2.sx} y2={p2.sy} />;
            })}
          </g>

          {/* World-space SVG group */}
          <g transform={`translate(${svgSize.w / 2 + panX}, ${svgSize.h / 2 + panY}) scale(${zoom})`}>
            {/* 1. Geography Layer (river, pond, bridges, mountains, forests, compass) */}
            <g opacity={zoomTier === "quest" ? 0.65 : 0.92}>
              {graph.decor.map((d) => {
                if (d.kind === "river") {
                  return <use key={d.id} href="#river-main" />;
                }
                if (d.kind === "pond") {
                  return <use key={d.id} href="#pond-sw" transform={`translate(${d.x},${d.y}) scale(${d.scale ?? 1})`} />;
                }
                if (d.kind === "bridge") {
                  return (
                    <use
                      key={d.id}
                      href="#bridge"
                      transform={`translate(${d.x},${d.y}) rotate(${d.rotation ?? 0}) scale(${d.scale ?? 1})`}
                    />
                  );
                }
                const sym =
                  d.kind === "compass"
                    ? "#compass-rose"
                    : d.kind === "mountains"
                      ? "#mountain-cluster"
                      : "#forest-grove";
                return (
                  <use
                    key={d.id}
                    href={sym}
                    transform={`translate(${d.x},${d.y}) scale(${d.scale ?? 1})`}
                  />
                );
              })}
            </g>

            {/* 2. Winding Dotted Roads */}
            <g aria-hidden="true">
              {graph.roads.map((road) => {
                const isHighlighted = regionFilter === "all" || road.region === regionFilter || road.region === "career";
                if (road.tier === "spur" && !showChildNodes) return null;
                if (road.tier === "spur" && regionFilter !== "all" && road.region !== regionFilter) return null;

                const mx = (road.fromX + road.toX) / 2;
                const my = (road.fromY + road.toY) / 2 + road.curveOffset;
                const qx = 0.25 * road.fromX + 0.5 * mx + 0.25 * road.toX;
                const qy = 0.25 * road.fromY + 0.5 * my + 0.25 * road.toY;

                return (
                  <g key={road.id} opacity={isHighlighted ? 1 : 0.22}>
                    <path
                      d={`M ${road.fromX} ${road.fromY} Q ${mx} ${my} ${road.toX} ${road.toY}`}
                      fill="none"
                      stroke="#e5cfa8"
                      strokeWidth={road.tier === "primary" ? 8 : 5}
                      strokeLinecap="round"
                      opacity="0.7"
                    />
                    <path
                      d={`M ${road.fromX} ${road.fromY} Q ${mx} ${my} ${road.toX} ${road.toY}`}
                      fill="none"
                      stroke="#593a24"
                      strokeWidth={road.tier === "primary" ? 2.6 : road.tier === "secondary" ? 1.8 : 1.5}
                      strokeDasharray={road.tier === "spur" ? "4 4" : "8 6"}
                      strokeLinecap="round"
                    />
                    {/* Small hollow milestone dot along main roads (matching reference image) */}
                    {road.tier === "primary" && (
                      <circle
                        cx={qx}
                        cy={qy}
                        r={5}
                        fill="#f7ebd2"
                        stroke="#3b2416"
                        strokeWidth="1.8"
                      />
                    )}
                  </g>
                );
              })}
            </g>

            {/* 3. Child Waypoints (Revealed in Territory/Quest zoom or when region is filtered) */}
            {showChildNodes &&
              graph.waypoints
                .filter((w) => w.kind !== "career_castle" && w.kind !== "region_hub")
                .map((wp) => {
                  if (regionFilter !== "all" && wp.region !== regionFilter) return null;
                  const isSelected = selectedWaypointId === wp.id;
                  const colors = getWaypointToneColors(wp.statusTone);

                  return (
                    <g
                      key={wp.id}
                      transform={`translate(${wp.x},${wp.y})`}
                      tabIndex={0}
                      role="button"
                      aria-label={`${wp.title} (${wp.statusText})`}
                      style={{ cursor: "pointer" }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!dragMoved.current) setSelectedWaypointId(wp.id);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedWaypointId(wp.id);
                        }
                      }}
                    >
                      {isSelected && (
                        <circle
                          r={23}
                          fill="none"
                          stroke="var(--purple-rich)"
                          strokeWidth="2.4"
                          strokeDasharray="4 3"
                        />
                      )}

                      {/* Waypoint Disc */}
                      <circle
                        r={16}
                        fill={colors.fill}
                        stroke={colors.ring}
                        strokeWidth={wp.isRequiredForRole ? "2.4" : "1.8"}
                        filter="url(#carto-shadow)"
                      />
                      <circle
                        r={12}
                        fill="none"
                        stroke={colors.ring}
                        strokeWidth="0.9"
                        strokeDasharray={wp.statusTone === "missing" ? "3 2" : undefined}
                        opacity="0.7"
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontFamily="Inter, sans-serif"
                        fontWeight="700"
                        fontSize={wp.kind === "project" ? "9.5" : "11"}
                        fill={colors.text}
                      >
                        {getWaypointBadgeLetter(wp.kind)}
                      </text>

                      {/* Waypoint Label with parchment stroke halo for high readability */}
                      <text
                        y={28}
                        textAnchor="middle"
                        fontFamily="IM Fell English, serif"
                        fontWeight="700"
                        fontSize="13.5"
                        fill="#2c1a10"
                        stroke="#f4e7cf"
                        strokeWidth="4"
                        paintOrder="stroke"
                      >
                        {wp.title.length > 26 ? `${wp.title.slice(0, 24)}…` : wp.title}
                      </text>

                      {/* Quest zoom reveals exact status, grade, or skill match ratio */}
                      {zoomTier === "quest" && (
                        <text
                          y={43}
                          textAnchor="middle"
                          fontFamily="Inter, sans-serif"
                          fontWeight="600"
                          fontSize="10.5"
                          fill={colors.text}
                          stroke="#f4e7cf"
                          strokeWidth="3.5"
                          paintOrder="stroke"
                        >
                          {wp.statusText}
                        </text>
                      )}
                    </g>
                  );
                })}

            {/* 4. Regional Non-Castle Landmarks + The Single Central Castle */}
            {graph.waypoints
              .filter((w) => w.kind === "career_castle" || w.kind === "region_hub")
              .map((wp) => {
                const isCastle = wp.kind === "career_castle";
                const isDimmed =
                  regionFilter !== "all" && !isCastle && wp.region !== regionFilter;
                const isSelected = selectedWaypointId === wp.id;
                const symbolHref = `#landmark-${wp.landmark ?? "obelisk"}`;

                return (
                  <g
                    key={wp.id}
                    transform={`translate(${wp.x},${wp.y})`}
                    opacity={isDimmed ? 0.35 : 1}
                    tabIndex={0}
                    role="button"
                    aria-label={`${wp.title}: ${wp.subtitle}`}
                    style={{ cursor: "pointer" }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (dragMoved.current) return;
                      if (!isCastle && zoomTier === "world" && regionFilter === "all") {
                        // Reveal territory smoothly and inspect!
                        navigateTo(wp.x, wp.y, 1.0);
                      }
                      setSelectedWaypointId(wp.id);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedWaypointId(wp.id);
                      }
                    }}
                  >
                    {isSelected && (
                      <circle
                        cx={0}
                        cy={0}
                        r={isCastle ? 92 : 66}
                        fill="none"
                        stroke="var(--purple-rich)"
                        strokeWidth="2.5"
                        strokeDasharray="6 4"
                      />
                    )}

                    <use
                      href={symbolHref}
                      transform={isCastle ? "scale(1.05)" : "scale(0.96)"}
                    />

                    {/* Scrolled Ribbon Title Banner */}
                    <ParchmentRibbon
                      x={0}
                      y={isCastle ? 42 : 30}
                      title={wp.title}
                      subtitle={
                        isCastle
                          ? `✦ Your Career Goal · ${graph.coveragePercent}% coverage`
                          : wp.subtitle
                      }
                      isCastle={isCastle}
                    />
                  </g>
                );
              })}

            {/* Outer double-ruled border */}
            <CartographicBorder
              minX={WORLD_BOUNDS.minX}
              minY={WORLD_BOUNDS.minY}
              width={WORLD_BOUNDS.width}
              height={WORLD_BOUNDS.height}
            />
          </g>
        </svg>

        {/* ── FLOATING TOP-RIGHT HUD BAR (Matches Reference Layout) ── */}
        <div className="pointer-events-none absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-end gap-2.5">
          {/* Sync indicator (top-left beside compass area if loading/offline) */}
          {(isLoading || loadError) && (
            <div className="pointer-events-auto mr-auto flex items-center gap-1.5 rounded-xl border border-[#7a5838]/50 bg-[#f6ebd6]/95 px-3 py-1.5 text-xs font-serif font-semibold text-[#3b2416] shadow-sm">
              {isLoading ? (
                <>
                  <RefreshCw className="size-3.5 animate-spin" /> Syncing map…
                </>
              ) : (
                <>
                  <AlertCircle className="size-3.5 text-amber-800" /> Using local profile data
                </>
              )}
            </div>
          )}

          {/* Coverage & Career Role Selector Card */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-2xl border-2 border-[#7a5838]/60 bg-[#f6ebd6]/95 px-3.5 py-2 text-[#2c1a10] shadow-md">
            <div className="flex items-center gap-2.5">
              <span className="flex size-10 items-center justify-center rounded-full border-2 border-[#7a5838] bg-[var(--house-badge-bg)] text-xs font-display font-bold text-[var(--house-badge-fg)]">
                Lv.{studentLevel}
              </span>
              <div className="min-w-[130px]">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-bold text-[#2c1a10]">{graph.coveragePercent}%</span>
                  <span className="text-[#6b472d] font-medium">Role Coverage</span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full border border-[#7a5838]/40 bg-[#e6d4b2]">
                  <div
                    className="h-full rounded-full bg-purple-rich transition-all duration-300"
                    style={{ width: `${Math.max(4, graph.coveragePercent)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="h-7 w-px bg-[#7a5838]/30 hidden sm:block" />

            {/* Target Career Selector */}
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#5b3b28]">
              <Compass className="size-4 text-purple-rich" />
              <select
                aria-label="Select Target Career Role"
                value={activeCareerRoleId}
                onChange={(e) => setActiveCareerRoleId(e.target.value)}
                className="rounded-lg border border-[#7a5838]/45 bg-[#efe0c2] px-2.5 py-1.5 text-xs font-serif font-bold text-[#2c1a10] outline-none cursor-pointer"
              >
                {CAREERS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>

            {/* Region Filter Selector */}
            <select
              aria-label="Filter Map Region"
              value={regionFilter}
              onChange={(e) => {
                const val = e.target.value as MapFilter;
                setRegionFilter(val);
                if (val !== "all") {
                  const hub = graph.waypoints.find((w) => w.region === val && w.kind === "region_hub");
                  if (hub) navigateTo(hub.x, hub.y, 1.0);
                } else {
                  fitToMap();
                }
              }}
              className="rounded-lg border border-[#7a5838]/45 bg-[#efe0c2] px-2.5 py-1.5 text-xs font-semibold text-[#2c1a10] outline-none cursor-pointer"
            >
              <option value="all">All Regions</option>
              <option value="skills">Skills Only</option>
              <option value="competitions">Competitions</option>
              <option value="opportunities">Jobs & Internships</option>
              <option value="courses">Courses</option>
              <option value="projects">Projects & Quests</option>
              <option value="resources">Learning Resources</option>
            </select>

            {/* Search button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                aria-label="Search map locations"
                className="flex size-9 items-center justify-center rounded-lg border border-[#7a5838]/45 bg-[#efe0c2] text-[#2c1a10] hover:bg-[#e3cfa9]"
              >
                <Search className="size-4" />
              </button>
              {searchOpen && (
                <div className="absolute right-0 top-11 z-40 w-80 rounded-2xl border-2 border-[#7a5838]/60 bg-[#f8efe0] shadow-xl">
                  <input
                    autoFocus
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search skills, courses, jobs, projects…"
                    className="w-full rounded-t-2xl border-b border-[#7a5838]/30 bg-transparent px-3.5 py-2.5 text-sm text-[#2c1a10] outline-none"
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setSearchOpen(false);
                        setSearchQuery("");
                      }
                      if (e.key === "Enter" && searchResults[0]) {
                        focusAndOpen(searchResults[0]);
                      }
                    }}
                  />
                  <div className="max-h-64 overflow-y-auto">
                    {searchQuery.trim() && searchResults.length === 0 && (
                      <p className="px-3.5 py-3 text-sm text-[#6b472d]">No matching locations on the map.</p>
                    )}
                    {searchResults.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => focusAndOpen(item)}
                        className="flex w-full items-start justify-between gap-2 px-3.5 py-2.5 text-left hover:bg-[#ead7b4] transition-colors border-b border-[#7a5838]/10 last:border-none"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#2c1a10]">{item.title}</p>
                          <p className="truncate text-xs text-[#6b472d]">{item.subtitle}</p>
                        </div>
                        <span className="shrink-0 text-[11px] font-semibold text-purple-rich">
                          {item.region}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Reset Fit */}
            <button
              type="button"
              onClick={fitToMap}
              title="Fit whole map"
              aria-label="Fit whole map"
              className="flex size-9 items-center justify-center rounded-lg border border-[#7a5838]/45 bg-[#efe0c2] text-[#2c1a10] hover:bg-[#e3cfa9]"
            >
              <Globe className="size-4" />
            </button>

            {/* Zoom Tier Switcher (WORLD / TERRITORY / QUEST) */}
            <div className="flex items-center rounded-lg border border-[#7a5838]/45 bg-[#efe0c2] p-0.5 text-[11px] font-serif font-bold uppercase">
              {(["world", "territory", "quest"] as ZoomTier[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setZoomPreset(t)}
                  className={cn(
                    "rounded-md px-2 py-1 transition-colors flex items-center gap-1",
                    zoomTier === t
                      ? "bg-[var(--house-badge-bg)] text-[var(--house-badge-fg)]"
                      : "text-[#5b3b28] hover:text-[#2c1a10]",
                  )}
                >
                  {t === zoomTier && <Layers className="size-3" />}
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── RIGHT-MIDDLE VERTICAL ZOOM STACK (Matches Reference) ── */}
        <div className="absolute right-4 top-1/2 -translate-y-1/2 z-20 flex flex-col overflow-hidden rounded-2xl border-2 border-[#7a5838]/60 bg-[#f6ebd6]/95 shadow-md">
          <button
            type="button"
            onClick={() => applyZoom(zoom * 1.28, svgSize.w / 2, svgSize.h / 2)}
            aria-label="Zoom in"
            className="flex size-10 items-center justify-center text-[#2c1a10] hover:bg-[#ead7b4] border-b border-[#7a5838]/30"
          >
            <Plus className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => applyZoom(zoom * 0.78, svgSize.w / 2, svgSize.h / 2)}
            aria-label="Zoom out"
            className="flex size-10 items-center justify-center text-[#2c1a10] hover:bg-[#ead7b4] border-b border-[#7a5838]/30"
          >
            <Minus className="size-4" />
          </button>
          <button
            type="button"
            onClick={fitToMap}
            aria-label="Center map"
            className="flex size-10 items-center justify-center text-[#2c1a10] hover:bg-[#ead7b4]"
          >
            <LocateFixed className="size-4" />
          </button>
        </div>

        {/* ── BOTTOM-LEFT MAP LEGEND CARD (Matches Reference) ── */}
        <div className="absolute bottom-4 left-4 z-20">
          {legendOpen ? (
            <div className="w-56 rounded-2xl border-2 border-[#7a5838]/65 bg-[#f4e7cf]/95 p-3.5 text-[#2c1a10] shadow-md">
              <div className="flex items-center justify-between border-b border-[#7a5838]/25 pb-1.5 mb-2">
                <span className="font-serif text-sm font-bold">Map Legend</span>
                <button
                  type="button"
                  onClick={() => setLegendOpen(false)}
                  aria-label="Hide map legend"
                  className="text-xs text-[#6b472d] hover:text-[#2c1a10]"
                >
                  ✕
                </button>
              </div>
              <ul className="space-y-1.5 text-xs font-medium">
                <li className="flex items-center gap-2">
                  <Compass className="size-3.5 text-purple-rich" />
                  <span>Career Castle (1 Goal)</span>
                </li>
                <li className="flex items-center gap-2">
                  <Sparkles className="size-3.5 text-purple-rich" />
                  <span>Skills Hub</span>
                </li>
                <li className="flex items-center gap-2">
                  <Trophy className="size-3.5 text-[#5b3b28]" />
                  <span>Competition (Sample)</span>
                </li>
                <li className="flex items-center gap-2">
                  <Briefcase className="size-3.5 text-[#5b3b28]" />
                  <span>Job / Internship (Sample)</span>
                </li>
                <li className="flex items-center gap-2">
                  <GraduationCap className="size-3.5 text-[#5b3b28]" />
                  <span>Courses & Curriculum</span>
                </li>
                <li className="flex items-center gap-2">
                  <FolderGit2 className="size-3.5 text-[#5b3b28]" />
                  <span>Projects & Quests</span>
                </li>
                <li className="flex items-center gap-2">
                  <BookOpen className="size-3.5 text-[#5b3b28]" />
                  <span>Learning Resources</span>
                </li>
              </ul>
              <p className="mt-2 pt-1.5 border-t border-[#7a5838]/20 text-[11px] text-[#6b472d] italic">
                Zoom in or click a landmark to inspect individual nodes.
              </p>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setLegendOpen(true)}
              className="rounded-xl border border-[#7a5838]/60 bg-[#f6ebd6]/95 px-3 py-1.5 text-xs font-serif font-bold text-[#3b2416] shadow-md hover:bg-[#ead7b4]"
            >
              Map Legend
            </button>
          )}
        </div>

        {/* ── BOTTOM-RIGHT MINIMAP ── */}
        <Minimap
          viewX={vpTopLeft.wx}
          viewY={vpTopLeft.wy}
          viewWidth={viewWidth}
          viewHeight={viewHeight}
          waypoints={graph.waypoints}
          onNavigate={(wx, wy) => navigateTo(wx, wy)}
          isOpen={minimapOpen}
          onToggle={() => setMinimapOpen((v) => !v)}
        />
      </div>

      {/* Subtle Honest Coverage Footer */}
      <div className="border-t border-[#7a5838]/30 bg-[#ead9ba] px-4 py-1.5 text-center text-xs font-serif text-[#4f3422]">
        <strong>{graph.role.title}:</strong> {graph.coveragePercent}% requirement coverage (
        {graph.demonstratedCount} demonstrated, {graph.developingCount} developing, {graph.missingCount} missing ·{" "}
        {graph.evidenceCount} proof attached) — measures role requirement alignment, not job-offer probability.
      </div>

      {/* ── RIGHT INSPECTOR DRAWER ── */}
      {selectedWaypoint && (
        <NodeInspector
          waypoint={selectedWaypoint}
          regionWaypoints={selectedRegionWaypoints}
          onSelectWaypoint={(wp) => focusAndOpen(wp)}
          onFocusRegion={(wp) => navigateTo(wp.x, wp.y, 1.05)}
          onClose={() => setSelectedWaypointId(null)}
        />
      )}
    </div>
  );
}
