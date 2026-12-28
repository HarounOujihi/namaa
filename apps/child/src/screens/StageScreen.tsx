import type { ReactNode } from "react";
import type { PlayRecommendation, PlayStage, PlayStageItem } from "../types";
import { Art } from "../components/Art";
import { PageHeader } from "../components/PageHeader";
import { gameTypeOf } from "../game-types";
import "./stage.css";

interface StageScreenProps {
  stage: PlayStage;
  /** Items completed this session (the server's `completed` flag covers earlier play). */
  completedItemIds: ReadonlySet<string>;
  /** The journey this stage belongs to (the header's back target). */
  parent: string;
  headerActions?: ReactNode;
  onOpenItem: (item: PlayStageItem) => void;
  recommendation: PlayRecommendation | null;
  onOpenRecommendation: (item: PlayStageItem) => void;
}

/** Number bubbles cycle through the vivid tones so neighbouring activities look different (green means done). */
const TONES = ["tone-blue", "tone-orange", "tone-purple", "tone-teal", "tone-pink"];

/** The items of one roadmap stage as big activity cards. */
export function StageScreen({
  stage,
  completedItemIds,
  parent,
  headerActions,
  onOpenItem,
  recommendation,
  onOpenRecommendation,
}: StageScreenProps) {
  const items = stage.items.slice().sort((a, b) => a.order - b.order);
  const playable = items.filter((item) => item.exercise !== null);
  const doneCount = playable.filter((item) => item.completed || completedItemIds.has(item.id)).length;

  return (
    <main className="screen stage-screen">
      <PageHeader title={stage.name} parent={parent} actions={headerActions} />

      {playable.length > 0 ? (
        <div className="stage-progress" aria-label={`أكملت ${doneCount} من ${playable.length}`}>
          <Art name="ui-check" className="stage-progress-art" />
          <span className="stage-progress-text" aria-hidden="true">
            {doneCount} من {playable.length}
          </span>
          <span className="stage-progress-bar" aria-hidden="true">
            <span style={{ width: `${(doneCount / playable.length) * 100}%` }} />
          </span>
        </div>
      ) : null}

      {recommendation !== null && recommendation.exercise !== null ? (
        <button
          type="button"
          className="item-card recommendation"
          onClick={() => {
            onOpenRecommendation({
              id: `recommendation-${recommendation.exercise.id}`,
              order: 0,
              exercise: recommendation.exercise,
              completed: false,
            });
          }}
        >
          <span className="item-bubble is-seedling" aria-hidden="true">
            <Art name="ui-seedling" className="item-bubble-art" />
          </span>
          <span className="item-body">
            <span className="item-title">نشاط أسهل: {recommendation.exercise.title}</span>
            <span className="item-skill">تدرّب براحة — لن تتقدم المرحلة منه</span>
          </span>
          <span className="item-art-wrap" aria-hidden="true">
            <Art name={gameTypeOf(recommendation.exercise.typeCode).art} className="item-art" />
          </span>
        </button>
      ) : null}

      {items.length === 0 ? <p className="status-text">لا توجد أنشطة في هذه المرحلة بعد</p> : null}

      <ol className="item-list">
        {items.map((item, index) => {
          const exercise = item.exercise;
          if (exercise === null) {
            return (
              <li key={item.id}>
                <div className="item-card pending">
                  <span className="item-bubble" aria-hidden="true">
                    …
                  </span>
                  <span className="item-body">
                    <span className="item-title">نشاط قيد التحضير</span>
                  </span>
                </div>
              </li>
            );
          }
          const done = item.completed || completedItemIds.has(item.id);
          const gameType = gameTypeOf(exercise.typeCode);
          return (
            <li key={item.id}>
              <button
                type="button"
                className={`item-card ${TONES[index % TONES.length]}${done ? " is-done" : ""}`}
                aria-label={done ? `${exercise.title} — أكملت هذا النشاط` : undefined}
                onClick={() => {
                  onOpenItem(item);
                }}
              >
                <span className={done ? "item-bubble is-done" : "item-bubble"} aria-hidden="true">
                  {done ? "✓" : index + 1}
                </span>
                <span className="item-body">
                  <span className="item-title">{exercise.title}</span>
                  <span className="item-skill" aria-hidden="true">
                    {gameType.name}
                  </span>
                </span>
                <span className="item-art-wrap" aria-hidden="true">
                  <Art name={gameType.art} className="item-art" />
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </main>
  );
}
