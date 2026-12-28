import type { OpenActivity } from "../collections";
import { Art } from "../components/Art";
import { CoinChip } from "../components/CoinChip";
import { PageHeader } from "../components/PageHeader";
import { toneAt } from "../components/WorldRail";
import type { GameType } from "../game-types";
import { GAMES_PATH } from "../play-views";

interface GameListScreenProps {
  type: GameType;
  activities: OpenActivity[];
  onPlay: (activity: OpenActivity) => void;
}

/** One game type's open activities: big rows, each played once from here. */
export function GameListScreen({ type, activities, onPlay }: GameListScreenProps) {
  return (
    <main className="screen is-wide game-list-screen">
      <PageHeader title={type.name} parent={GAMES_PATH} actions={<CoinChip />} />
      <ul className="game-list">
        {activities.map((activity, index) => (
          <li key={activity.item.id}>
            <button
              type="button"
              className={activity.done ? "game-row is-done" : "game-row"}
              aria-label={`${activity.item.exercise?.title ?? type.name}${activity.done ? " — أنجزته" : ""}`}
              onClick={() => onPlay(activity)}
            >
              <span className={`game-row-number tone-${toneAt(index)}`} aria-hidden="true">
                {activity.done ? "✓" : index + 1}
              </span>
              <span className="game-row-copy" aria-hidden="true">
                <span className="game-row-title">{activity.item.exercise?.title ?? type.name}</span>
                <span className="game-row-meta">
                  {activity.roadmap.name} · {activity.stage.name}
                </span>
              </span>
              <Art name={type.art} className="game-row-art" />
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
