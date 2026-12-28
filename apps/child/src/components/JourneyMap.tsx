import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import type { PlayStage } from "../types";
import { playSoundEvent } from "../sound-player";
import { Art } from "./Art";
import { Mascot } from "./Mascot";
import "./journey-map.css";

/** Phones held sideways: the map turns into a sideways road that scrolls horizontally. */
const LANDSCAPE_QUERY = "(max-height: 500px) and (orientation: landscape)";

/** Vertical map: every stage occupies one fixed-height row, zigzagging across lanes. */
const TOP_PAD = 70;
const BOTTOM_PAD = 56;
const ROW_HEIGHT = 190;
/** Space above the node inside its row (the owl perches there). */
const NODE_TOP = 10;
/** Zigzag lanes as a share of the map width, counted from the inline-start edge. */
const LANES = [26, 50, 74, 50];

/** Sideways map: every stage occupies one fixed-width column, alternating two heights. */
const COL_WIDTH = 168;
const SIDE_PAD = 36;

const LOCKED_HINT = "أكمل المرحلة السابقة أولًا 🌱";

type NodeStatus = "completed" | "current" | "open" | "locked" | "soon";

interface JourneyRow {
  stage: PlayStage;
  status: NodeStatus;
}

interface Point {
  x: number;
  y: number;
}

interface JourneyMapProps {
  stages: PlayStage[];
  completedItemIds: ReadonlySet<string>;
  onOpenStage: (stage: PlayStage) => void;
  /** The child's equipped customization item — scarves are worn on the owl, halos glow around it. */
  equippedItem?: { code: string; color: string } | null;
}

const STATUS_ARIA: Record<NodeStatus, string> = {
  completed: "مكتملة",
  current: "مفتوحة، أنت هنا",
  open: "مفتوحة",
  locked: "مقفلة",
  soon: "قيد التحضير",
};

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(
    () => typeof window.matchMedia === "function" && window.matchMedia(query).matches,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== "function") {
      return;
    }
    const list = window.matchMedia(query);
    const update = (): void => setMatches(list.matches);
    update();
    // addListener: MediaQueryList.addEventListener needs Safari 14.
    list.addListener(update);
    return () => list.removeListener(update);
  }, [query]);
  return matches;
}

/** A smooth S-road through the node centers (cubic curves, handles along the travel axis). */
function roadPath(centers: Point[], horizontal: boolean): string {
  return centers.reduce((d, point, i) => {
    if (i === 0) {
      return `M ${point.x} ${point.y}`;
    }
    const prev = centers[i - 1];
    if (horizontal) {
      const midX = (prev.x + point.x) / 2;
      return `${d} C ${midX} ${prev.y}, ${midX} ${point.y}, ${point.x} ${point.y}`;
    }
    const midY = (prev.y + point.y) / 2;
    return `${d} C ${prev.x} ${midY}, ${point.x} ${midY}, ${point.x} ${point.y}`;
  }, "");
}

/** A puffy cloud about 84×40 units, centered on the origin (flat bottom at y=14). */
const CLOUD_PATH = "M -42 14 a 16 16 0 0 1 6 -30 a 22 22 0 0 1 40 -10 a 18 18 0 0 1 32 10 a 14 14 0 0 1 6 30 z";

/** A four-point twinkle. */
function sparklePath({ x, y }: Point, r: number): string {
  return `M ${x} ${y - r} Q ${x} ${y} ${x + r} ${y} Q ${x} ${y} ${x} ${y + r} Q ${x} ${y} ${x - r} ${y} Q ${x} ${y} ${x} ${y - r} Z`;
}

/**
 * The roadmap drawn as a sky adventure: a winding cloud road, one glossy stage
 * stop per station, and the owl mascot perched on the current stop. Vertical on
 * phones in portrait and on desktop; sideways (scrolling) on phones held sideways.
 */
export function JourneyMap({ stages, completedItemIds, onOpenStage, equippedItem = null }: JourneyMapProps) {
  const mapRef = useRef<HTMLElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [rtl, setRtl] = useState(true);
  const [nudgedId, setNudgedId] = useState<string | null>(null);
  const hintTimer = useRef<number | undefined>(undefined);
  const horizontal = useMediaQuery(LANDSCAPE_QUERY);

  useLayoutEffect(() => {
    const el = mapRef.current;
    if (el === null) {
      return;
    }
    const measure = (): void => {
      const width = el.clientWidth;
      const height = el.clientHeight;
      setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
      setRtl(getComputedStyle(el).direction === "rtl");
    };
    measure();
    // ResizeObserver needs Chrome 64 / iOS 13.4; older devices re-measure on window resize.
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => window.clearTimeout(hintTimer.current), []);

  // Bring the owl's stop into view once the map is laid out (and again when the phone turns).
  const measured = size.width > 0;
  useEffect(() => {
    if (!measured) {
      return;
    }
    const node = scrollerRef.current?.querySelector(".journey-node.is-current");
    if (node === null || node === undefined) {
      return;
    }
    const rect = node.getBoundingClientRect();
    const scroller = scrollerRef.current?.getBoundingClientRect();
    const offScreen = horizontal
      ? scroller !== undefined && (rect.left < scroller.left || rect.right > scroller.right)
      : rect.bottom > window.innerHeight || rect.top < 0;
    if (offScreen) {
      node.scrollIntoView({ block: horizontal ? "nearest" : "center", inline: "center" });
    }
  }, [measured, horizontal]);

  // Merge server truth with this session's per-item checkmarks: a stage counts
  // as done when the server says so OR the child just finished every playable
  // item in it. Unlocking also chains: finishing stage N opens N+1 instantly.
  const meta = stages.map((stage) => {
    const playableIds = stage.items
      .filter((item) => item.exercise !== null)
      .map((item) => item.id);
    const sessionComplete =
      playableIds.length > 0 && playableIds.every((id) => completedItemIds.has(id));
    return { stage, soon: stage.totalItems === 0, complete: stage.completed || sessionComplete };
  });

  let previousDone = true;
  let currentIndex = -1;
  const rows: JourneyRow[] = meta.map(({ stage, soon, complete }, index) => {
    const unlocked = !soon && (stage.unlocked || previousDone);
    let status: NodeStatus;
    if (soon) {
      status = "soon";
    } else if (complete) {
      status = "completed";
    } else if (unlocked && currentIndex === -1) {
      status = "current";
      currentIndex = index;
    } else {
      status = unlocked ? "open" : "locked";
    }
    if (!soon) {
      previousDone = previousDone && complete;
    }
    return { stage, status };
  });
  // Every stop is done: the owl rests on the last one, at the finish line.
  if (currentIndex === -1) {
    for (let i = rows.length - 1; i >= 0; i -= 1) {
      if (rows[i].status !== "soon") {
        rows[i] = { ...rows[i], status: "current" };
        currentIndex = i;
        break;
      }
    }
  }

  const nudge = (stageId: string, event: ReactMouseEvent<HTMLButtonElement>): void => {
    setNudgedId(stageId);
    window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setNudgedId(null), 2800);
    const node = event.currentTarget;
    if (prefersReducedMotion() || typeof node.animate !== "function") {
      return;
    }
    node.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-7px)" },
        { transform: "translateX(7px)" },
        { transform: "translateX(-5px)" },
        { transform: "translateX(5px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 450, easing: "ease-in-out" },
    );
  };

  // ── Geometry: node centers in physical pixels of the track ───────────────
  const { width, height } = size;
  const nodeSize = horizontal ? 72 : 84;
  const rowWidth = horizontal ? COL_WIDTH - 12 : Math.min(220, width * 0.5);
  const trackWidth = horizontal ? Math.max(width, SIDE_PAD * 2 + rows.length * COL_WIDTH) : width;
  const trackHeight = horizontal ? height : TOP_PAD + rows.length * ROW_HEIGHT + BOTTOM_PAD;
  const fromStart = (offset: number): number => (rtl ? trackWidth - offset : offset);

  // High lane: room for the perched owl above; low lane: room for a two-line name pill below.
  const highY = Math.max(96, height * 0.4);
  const lowY = Math.max(highY, Math.min(height - 98, height * 0.66));
  const colStart = (trackWidth - rows.length * COL_WIDTH) / 2;

  const centers: Point[] = rows.map((_, index) =>
    horizontal
      ? { x: fromStart(colStart + index * COL_WIDTH + COL_WIDTH / 2), y: index % 2 === 0 ? highY : lowY }
      : {
          x: fromStart((width * LANES[index % LANES.length]) / 100),
          y: TOP_PAD + index * ROW_HEIGHT + NODE_TOP + nodeSize / 2,
        },
  );
  const road = centers.length > 1 ? roadPath(centers, horizontal) : "";
  const traveled = currentIndex > 0 ? roadPath(centers.slice(0, currentIndex + 1), horizontal) : "";

  // Twinkles beside the road, halfway between stops, alternating sides.
  const sparkles: Array<{ at: Point; r: number; gold: boolean }> = [];
  for (let i = 0; i + 1 < centers.length; i += 1) {
    const a = centers[i];
    const b = centers[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const side = i % 2 === 0 ? 1 : -1;
    const px = (-dy / len) * side;
    const py = (dx / len) * side;
    sparkles.push(
      { at: { x: a.x + dx * 0.42 + px * 38, y: a.y + dy * 0.42 + py * 38 }, r: 9, gold: i % 3 !== 1 },
      { at: { x: a.x + dx * 0.62 + px * 54, y: a.y + dy * 0.62 + py * 54 }, r: 5, gold: i % 3 === 1 },
    );
  }

  // Clouds drift on the open side of each stop (away from the road).
  const clouds: Array<{ at: Point; scale: number }> = horizontal
    ? centers.slice(0, -1).map((center, i) => ({
        at: { x: (center.x + centers[i + 1].x) / 2, y: 30 + (i % 2) * 8 },
        scale: i % 2 === 0 ? 0.62 : 0.5,
      }))
    : rows.map((_, i) => {
        const lane = LANES[i % LANES.length];
        const share = lane < 50 ? 82 : lane > 50 ? 18 : i % 4 === 1 ? 12 : 88;
        const scale = (width >= 600 ? 1.15 : 0.82) * (i % 2 === 0 ? 1 : 0.82);
        return { at: { x: fromStart((width * share) / 100), y: centers[i].y + (i % 2 === 0 ? -14 : 30) }, scale };
      });

  const hintIndex = nudgedId === null ? -1 : rows.findIndex((row) => row.stage.id === nudgedId);

  const owlStyle =
    equippedItem !== null && equippedItem.code.startsWith("OWL_HALO")
      ? { boxShadow: `0 0 0 5px ${equippedItem.color}55, 0 0 22px ${equippedItem.color}88` }
      : undefined;
  const scarfColor =
    equippedItem !== null && equippedItem.code.startsWith("OWL_SCARF") ? equippedItem.color : null;

  return (
    <section
      className={horizontal ? "journey is-horizontal" : "journey"}
      ref={mapRef}
      style={horizontal ? undefined : { height: trackHeight }}
      aria-label="خريطة رحلة التعلم"
    >
      <div className="journey-scroller" ref={scrollerRef}>
        {measured ? (
          <div className="journey-track" style={{ width: trackWidth, height: trackHeight }}>
            <svg
              className="journey-art"
              viewBox={`0 0 ${trackWidth} ${trackHeight}`}
              width={trackWidth}
              height={trackHeight}
              aria-hidden="true"
              focusable="false"
            >
              {clouds.map((cloud, i) => (
                <g
                  key={`cloud-${i}`}
                  className="journey-cloud"
                  transform={`translate(${cloud.at.x} ${cloud.at.y}) scale(${cloud.scale})`}
                >
                  <path className="journey-cloud-shade" d={CLOUD_PATH} transform="translate(0 6)" />
                  <path className="journey-cloud-body" d={CLOUD_PATH} />
                </g>
              ))}
              {road !== "" ? (
                <>
                  <path className="journey-road-shade" d={road} transform="translate(0 6)" />
                  <path className="journey-road-edge" d={road} />
                  <path className="journey-road" d={road} />
                  <path className="journey-road-dashes" d={road} />
                </>
              ) : null}
              {traveled !== "" ? <path className="journey-road-dashes is-traveled" d={traveled} /> : null}
              {sparkles.map((sparkle, i) => (
                <path
                  key={`sparkle-${i}`}
                  className={sparkle.gold ? "journey-sparkle is-gold" : "journey-sparkle"}
                  d={sparklePath(sparkle.at, sparkle.r)}
                />
              ))}
            </svg>

            <ol className="journey-rows">
              {rows.map((row, index) => {
                const number = String(index + 1);
                const center = centers[index];
                return (
                  <li
                    key={row.stage.id}
                    className={`journey-row is-${row.status}`}
                    style={{
                      left: center.x - rowWidth / 2,
                      top: center.y - nodeSize / 2 - NODE_TOP,
                      width: rowWidth,
                    }}
                  >
                    {row.status === "soon" ? (
                      <div className="journey-node is-soon" aria-hidden="true">
                        <Art name="ui-seedling" className="journey-node-art" />
                      </div>
                    ) : (
                      <button
                        type="button"
                        className={`journey-node is-${row.status}`}
                        aria-label={`المرحلة ${number}: ${row.stage.name} — ${STATUS_ARIA[row.status]}`}
                        aria-disabled={row.status === "locked" ? true : undefined}
                        onClick={(event) => {
                          if (row.status === "locked") {
                            playSoundEvent("nav.locked");
                            nudge(row.stage.id, event);
                            return;
                          }
                          onOpenStage(row.stage);
                        }}
                      >
                        {row.status === "locked" ? (
                          <Art name="ui-lock" className="journey-node-art" />
                        ) : (
                          <span className="journey-glyph" aria-hidden="true">
                            {row.status === "completed" ? "✓" : number}
                          </span>
                        )}
                        {row.status === "completed" ? <Art name="ui-star" className="journey-node-star" /> : null}
                      </button>
                    )}
                    {row.status === "current" ? (
                      <span className="journey-owl" aria-hidden="true" style={owlStyle}>
                        <Mascot scarfColor={scarfColor} />
                      </span>
                    ) : null}
                    <span className="journey-label" aria-hidden={row.status !== "soon"}>
                      {row.status === "soon" ? "قيد التحضير" : row.stage.name}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : null}
      </div>

      {hintIndex !== -1 ? (
        <p
          className="journey-hint"
          role="status"
          style={horizontal ? undefined : { top: centers[hintIndex].y + 88 }}
        >
          {LOCKED_HINT}
        </p>
      ) : null}
    </section>
  );
}
