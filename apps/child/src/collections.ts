import { STICKER_ART, hashId } from "./art";
import type { ArtName } from "./art";
import { GAME_TYPES } from "./game-types";
import { NO_COMPLETED_ITEMS, isStageUnlocked, playableItems } from "./play-views";
import type { PlayLibrary } from "./play-views";
import type { PlayRoadmapSummary, PlayStage, PlayStageItem } from "./types";

/**
 * What the games and stickers tabs collect from the library: every activity
 * the child may open right now, and one sticker per station.
 */

type CompletedByRoadmap = ReadonlyMap<string, ReadonlySet<string>>;

/** An activity the child may open now, at the first place it is open. */
export interface OpenActivity {
  roadmap: PlayRoadmapSummary;
  stage: PlayStage;
  item: PlayStageItem;
  typeCode: string;
  /** Succeeded at least once (in any roadmap that holds it). */
  done: boolean;
}

/**
 * Every playable item of every unlocked stage, in library order. An exercise
 * reused by several roadmaps is listed once, where it is first open.
 */
export function openActivities(library: PlayLibrary, completedByRoadmap: CompletedByRoadmap): OpenActivity[] {
  const byExercise = new Map<string, OpenActivity>();
  for (const roadmap of library.roadmaps) {
    const sessionDone = completedByRoadmap.get(roadmap.id) ?? NO_COMPLETED_ITEMS;
    for (const stage of roadmap.stages.slice().sort((a, b) => a.order - b.order)) {
      if (stage.totalItems === 0 || !isStageUnlocked(roadmap, stage, sessionDone)) {
        continue;
      }
      for (const item of playableItems(stage)) {
        const exercise = item.exercise;
        if (exercise === null) {
          continue;
        }
        const done = item.completed || sessionDone.has(item.id);
        const known = byExercise.get(exercise.id);
        if (known === undefined) {
          byExercise.set(exercise.id, { roadmap, stage, item, typeCode: exercise.typeCode, done });
        } else if (done && !known.done) {
          byExercise.set(exercise.id, { ...known, done: true });
        }
      }
    }
  }
  return [...byExercise.values()];
}

/** Open activities grouped by game type, in the games tab's order (empty types left out). */
export function gameGroups(activities: OpenActivity[]): { typeCode: string; activities: OpenActivity[] }[] {
  const order = new Map(GAME_TYPES.map((type, index) => [type.code, index]));
  const groups = new Map<string, OpenActivity[]>();
  for (const activity of activities) {
    const list = groups.get(activity.typeCode);
    if (list === undefined) {
      groups.set(activity.typeCode, [activity]);
    } else {
      list.push(activity);
    }
  }
  return [...groups.entries()]
    .map(([typeCode, list]) => ({ typeCode, activities: list }))
    .sort((a, b) => (order.get(a.typeCode) ?? GAME_TYPES.length) - (order.get(b.typeCode) ?? GAME_TYPES.length));
}

export interface StickerSlot {
  stage: PlayStage;
  art: ArtName;
  earned: boolean;
}

export interface StickerPage {
  roadmap: PlayRoadmapSummary;
  stickers: StickerSlot[];
  earned: number;
}

/**
 * One sticker per station that has activities, earned when the station is
 * complete. Each station hashes to an animal and probes past ones already
 * taken, so a station keeps its sticker as long as earlier stations don't change;
 * after every animal is used once, a new round starts.
 */
export function stickerAlbum(library: PlayLibrary, completedByRoadmap: CompletedByRoadmap): StickerPage[] {
  const taken = new Set<number>();
  const pages: StickerPage[] = [];
  for (const roadmap of library.roadmaps) {
    const sessionDone = completedByRoadmap.get(roadmap.id) ?? NO_COMPLETED_ITEMS;
    const stickers: StickerSlot[] = [];
    for (const stage of roadmap.stages.slice().sort((a, b) => a.order - b.order)) {
      const playable = playableItems(stage);
      if (playable.length === 0) {
        continue;
      }
      if (taken.size >= STICKER_ART.length) {
        taken.clear();
      }
      let slot = hashId(stage.id) % STICKER_ART.length;
      while (taken.has(slot)) {
        slot = (slot + 1) % STICKER_ART.length;
      }
      taken.add(slot);
      const earned = stage.completed || playable.every((item) => item.completed || sessionDone.has(item.id));
      stickers.push({ stage, art: `sticker-${STICKER_ART[slot]}`, earned });
    }
    if (stickers.length > 0) {
      pages.push({ roadmap, stickers, earned: stickers.filter((sticker) => sticker.earned).length });
    }
  }
  return pages;
}
