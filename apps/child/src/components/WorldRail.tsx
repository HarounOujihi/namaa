import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { artUrl } from "../art";
import type { ArtName } from "../art";
import { Art } from "./Art";
import "./world-rail.css";

export type Tone = "blue" | "orange" | "green" | "purple" | "pink" | "teal";

const TONES: readonly Tone[] = ["blue", "orange", "green", "purple", "pink", "teal"];

/** The design's card colors in order: blue, orange, green, purple, pink, teal, then again. */
export function toneAt(index: number): Tone {
  return TONES[index % TONES.length];
}

interface CardRailProps {
  label: string;
  children: ReactNode;
}

/**
 * One row of big cards that scrolls sideways and snaps (design 1). A round
 * arrow at the RTL end pages forward; once the last card is in view it turns
 * around and brings the row back to its start. A mouse wheel scrolls it too.
 */
export function CardRail({ label, children }: CardRailProps) {
  const railRef = useRef<HTMLUListElement | null>(null);
  const [overflow, setOverflow] = useState(false);
  const [atEnd, setAtEnd] = useState(false);

  const measure = (): void => {
    const rail = railRef.current;
    if (rail === null) {
      return;
    }
    setOverflow(rail.scrollWidth > rail.clientWidth + 2);
    const last = rail.lastElementChild;
    if (last !== null) {
      // Works in every RTL scroll model: compare edges instead of scrollLeft.
      const railBox = rail.getBoundingClientRect();
      const lastBox = last.getBoundingClientRect();
      setAtEnd(lastBox.left >= railBox.left - 4 && lastBox.right <= railBox.right + 4);
    }
  };

  useLayoutEffect(() => {
    const rail = railRef.current;
    measure();
    // ResizeObserver needs Chrome 64 / iOS 13.4; older devices re-measure on window resize.
    if (rail === null || typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    return () => observer.disconnect();
  }, []);

  // Cards arrive after loading or a refresh: re-measure when the row changes.
  useEffect(measure, [children]);

  const page = (): void => {
    const rail = railRef.current;
    if (rail === null) {
      return;
    }
    if (atEnd) {
      rail.firstElementChild?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" });
      return;
    }
    // RTL: the row continues to the left, and lowering scrollLeft moves left in every scroll model.
    if (typeof rail.scrollBy === "function") {
      rail.scrollBy({ left: -rail.clientWidth * 0.8, behavior: "smooth" });
    } else {
      rail.scrollLeft -= rail.clientWidth * 0.8;
    }
  };

  return (
    <div className="rail-wrap">
      <ul
        className="rail"
        ref={railRef}
        aria-label={label}
        onScroll={measure}
        onWheel={(event) => {
          const rail = railRef.current;
          if (rail !== null && overflow && Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
            rail.scrollLeft -= event.deltaY;
          }
        }}
      >
        {children}
      </ul>
      {overflow ? (
        <button
          type="button"
          className={atEnd ? "rail-arrow is-back" : "rail-arrow"}
          aria-label={atEnd ? "العودة إلى البداية" : "المزيد"}
          onClick={page}
        >
          <span aria-hidden="true">{atEnd ? "›››" : "‹‹‹"}</span>
        </button>
      ) : null}
    </div>
  );
}

/** Cover from the admin (a transparent PNG pops out like the design), else 3D art; a broken cover falls back too. */
function WorldArt({ url, fallback }: { url: string | null; fallback: ArtName }) {
  const [broken, setBroken] = useState(false);
  const useCover = url !== null && !broken;
  return (
    <span className="world-art" aria-hidden="true">
      {useCover ? (
        <img src={url} alt="" loading="lazy" decoding="async" draggable={false} onError={() => setBroken(true)} />
      ) : (
        <img className="is-art" src={artUrl(fallback)} alt="" decoding="async" draggable={false} />
      )}
    </span>
  );
}

export interface WorldCardProgress {
  done: number;
  total: number;
  /** What is counted, e.g. «المحطات». */
  unit: string;
}

interface WorldCardProps {
  tone: Tone;
  title: string;
  /** Small line above the title, e.g. «تابع رحلتك». */
  kicker?: string;
  subtitle?: string | null;
  coverUrl: string | null;
  fallbackArt: ArtName;
  progress?: WorldCardProgress | null;
  cta: string;
  /** Position in the rail (staggers the entrance). */
  index: number;
  onOpen: () => void;
}

/** One vivid card of a rail: art popping out of the top, title, progress pill and the white CTA pill. */
export function WorldCard({
  tone,
  title,
  kicker,
  subtitle,
  coverUrl,
  fallbackArt,
  progress,
  cta,
  index,
  onOpen,
}: WorldCardProps) {
  const percent =
    progress !== null && progress !== undefined && progress.total > 0
      ? Math.round((progress.done / progress.total) * 100)
      : 0;
  return (
    <li className="rail-item" style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}>
      <button type="button" className={`world-card tone-${tone}`} onClick={onOpen}>
        <WorldArt url={coverUrl} fallback={fallbackArt} />
        <span className="world-body">
          {kicker !== undefined ? <span className="world-kicker">{kicker}</span> : null}
          <span className="world-title">{title}</span>
          {subtitle !== undefined && subtitle !== null && subtitle.length > 0 ? (
            <span className="world-sub">{subtitle}</span>
          ) : null}
          {progress !== null && progress !== undefined && progress.total > 0 ? (
            <span className="world-progress">
              <span className="world-progress-fill" style={{ width: `${percent}%` }} />
              <span className="world-progress-count">
                {progress.unit} {progress.done}/{progress.total}
              </span>
              <span className="world-progress-percent">
                {percent === 100 ? <Art name="ui-star" /> : null}
                {percent}%
              </span>
            </span>
          ) : null}
          <span className="world-cta">{cta}</span>
        </span>
      </button>
    </li>
  );
}

/** Placeholder cards while the library loads. */
export function RailSkeleton() {
  return (
    <div className="rail-wrap" aria-busy="true" aria-label="جارٍ التحميل">
      <ul className="rail">
        {[0, 1, 2].map((key) => (
          <li key={key} className="rail-item is-skeleton" aria-hidden="true">
            <span className="world-card shimmer">
              <span className="world-art" />
              <span className="world-body">
                <span className="world-title">&nbsp;</span>
                <span className="world-cta" />
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
