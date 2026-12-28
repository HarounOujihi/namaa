import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Art } from "../components/Art";
import { JourneyMap } from "../components/JourneyMap";
import { PageHeader } from "../components/PageHeader";
import type { PlayRoadmapProgress, PlayRoadmapSummary, PlayStage } from "../types";
import "./journey-screen.css";

interface JourneyScreenProps {
  roadmap: PlayRoadmapSummary;
  /** Roadmaps of the same group (category); a switcher shows when there are several. */
  siblings: PlayRoadmapSummary[];
  progress: PlayRoadmapProgress;
  /** Items completed this session (the server's flags cover earlier play). */
  completedItemIds: ReadonlySet<string>;
  /** The child's equipped owl item (scarf color / halo glow on the map's owl). */
  equippedItem: { code: string; color: string } | null;
  /** The header's back target. */
  parent: string;
  /** Header controls at the RTL end (the coin pill). */
  headerActions: ReactNode;
  onSwitchRoadmap: (roadmapId: string) => void;
  onOpenStage: (stage: PlayStage) => void;
}

/** `/roadmaps/:roadmapId`: one roadmap's journey map, with a switcher between the roadmaps of its group. */
export function JourneyScreen({
  roadmap,
  siblings,
  progress,
  completedItemIds,
  equippedItem,
  parent,
  headerActions,
  onSwitchRoadmap,
  onOpenStage,
}: JourneyScreenProps) {
  // The switcher is one scrolling row: keep the active pill in view.
  const tabsRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    tabsRef.current?.querySelector(".is-active")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [roadmap.id]);

  const stages = roadmap.stages.slice().sort((a, b) => a.order - b.order);

  return (
    <main className="screen journey-screen">
      <PageHeader title={roadmap.name} parent={parent} actions={headerActions} />
      <div className="journey-bar">
        {siblings.length > 1 ? (
          <nav className="roadmap-tabs" aria-label="تبديل الرحلة" ref={tabsRef}>
            {siblings.map((sibling) => (
              <button
                key={sibling.id}
                type="button"
                className={sibling.id === roadmap.id ? "roadmap-tab is-active" : "roadmap-tab"}
                aria-current={sibling.id === roadmap.id ? "true" : undefined}
                onClick={() => onSwitchRoadmap(sibling.id)}
              >
                {sibling.name}
              </button>
            ))}
          </nav>
        ) : null}
        {progress.totalStages > 0 ? (
          <p className="journey-progress-line">
            <span className="journey-chip">
              <Art name="ui-flag" className="journey-chip-art" />
              {progress.completedStages} من {progress.totalStages}
            </span>
            {progress.maxStars > 0 ? (
              <span className="journey-chip">
                <Art name="ui-star" className="journey-chip-art" />
                {progress.stars} من {progress.maxStars}
              </span>
            ) : null}
          </p>
        ) : null}
      </div>
      {stages.length === 0 ? (
        <p className="status-text">لا توجد محطات في هذه الرحلة بعد</p>
      ) : (
        <JourneyMap
          stages={stages}
          completedItemIds={completedItemIds}
          equippedItem={equippedItem}
          onOpenStage={onOpenStage}
        />
      )}
    </main>
  );
}
