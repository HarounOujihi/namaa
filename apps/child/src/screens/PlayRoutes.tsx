import { useEffect } from "react";
import type { ReactNode } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { WORLD_ART, pickById } from "../art";
import type { ArtName } from "../art";
import { gameGroups, openActivities, stickerAlbum } from "../collections";
import { CoinChip } from "../components/CoinChip";
import { HubNotice, HubScreen, HubTitle } from "../components/HubScreen";
import { PageHeader } from "../components/PageHeader";
import { CardRail, RailSkeleton, WorldCard, toneAt } from "../components/WorldRail";
import { gameTypeOf } from "../game-types";
import { backState, backToOf, pathOf, useBack } from "../navigation";
import {
  GAMES_PATH,
  NO_COMPLETED_ITEMS,
  PLAY_PATH,
  PRACTICE_ACTIVITY,
  activityPath,
  bucketIdForRoadmap,
  bucketProgress,
  buildBuckets,
  categoryPath,
  continueRoadmapId,
  findCategoryBucket,
  findPlayableItem,
  findRoadmap,
  gameTypePath,
  journeyParentPath,
  nextPlayableItem,
  parseOrder,
  playHome,
  playableItems,
  resolveStage,
  roadmapPath,
  roadmapStatus,
  stagePath,
} from "../play-views";
import type { ProgressStatus } from "../play-views";
import { playSoundEvent } from "../sound-player";
import type { PlayRoadmapSummary, PlayStageItem } from "../types";
import { AchievementsScreen } from "./AchievementsScreen";
import { AssessmentRunner } from "./assessment-runner";
import { ExerciseRunner } from "./ExerciseRunner";
import { GameListScreen } from "./GameListScreen";
import { JourneyScreen } from "./JourneyScreen";
import { usePlay } from "./PlayLayout";
import type { PlayContextValue } from "./PlayLayout";
import { StageScreen } from "./StageScreen";
import { StickersScreen } from "./StickersScreen";
import "./play-routes.css";

const CTA: Record<ProgressStatus, string> = { new: "ابدأ", going: "تابع", done: "العب مجددًا" };

const STATIONS = "المحطات";

/** 3D art for a world without an admin cover, stable per id. */
function worldArt(id: string): ArtName {
  return `world-${pickById(id, WORLD_ART)}`;
}

/** Opening a journey from a rail: records where it came from, so back returns there. */
function useOpenRoadmap(): (roadmapId: string) => void {
  const { library } = usePlay();
  const navigate = useNavigate();
  const location = useLocation();
  return (roadmapId) => {
    if (findRoadmap(library, roadmapId) === null) {
      return;
    }
    void navigate(roadmapPath(roadmapId), { state: backState(pathOf(location)) });
  };
}

/** A roadmap as a rail card: its cover, passed stations and the next step. */
function roadmapCard(
  roadmap: PlayRoadmapSummary,
  index: number,
  progressOf: PlayContextValue["progressOf"],
  onOpen: () => void,
  subtitle: string | null,
): ReactNode {
  const progress = progressOf(roadmap);
  return (
    <WorldCard
      key={roadmap.id}
      tone={toneAt(index)}
      title={roadmap.name}
      subtitle={subtitle}
      coverUrl={roadmap.coverUrl}
      fallbackArt={worldArt(roadmap.id)}
      progress={{ done: progress.completedStages, total: progress.totalStages, unit: STATIONS }}
      cta={CTA[roadmapStatus(progress)]}
      index={index}
      onOpen={onOpen}
    />
  );
}

/**
 * `/play` (design 1): one rail of worlds. The diagnostic «رحلة التعارف» leads
 * until it is taken; with several categories a «تابع رحلتك» shortcut comes
 * next, then one card per category; a single group lists its roadmaps.
 */
export function PlayHomeRoute() {
  const { library, loading, loadError, reload, progressOf, assessment } = usePlay();
  const navigate = useNavigate();
  const location = useLocation();
  const openRoadmap = useOpenRoadmap();
  const home = playHome(library);

  const cards: ReactNode[] = [];
  if (assessment !== null && assessment.needsAssessment && assessment.items.length > 0) {
    cards.push(
      <WorldCard
        key="assessment"
        tone="pink"
        title="رحلة التعارف"
        subtitle="لعبة قصيرة لنتعرّف عليك"
        coverUrl={null}
        fallbackArt="ui-rocket"
        cta="ابدأ"
        index={cards.length}
        onOpen={() => void navigate("/assessment", { state: backState(pathOf(location)) })}
      />,
    );
  }
  if (home.kind === "categories") {
    const entries = library.roadmaps.map((roadmap) => ({ roadmap, progress: progressOf(roadmap) }));
    const continued = entries.find((entry) => entry.roadmap.id === continueRoadmapId(entries));
    if (continued !== undefined) {
      cards.push(
        <WorldCard
          key="continue"
          tone="teal"
          kicker="تابع رحلتك"
          title={continued.roadmap.name}
          coverUrl={continued.roadmap.coverUrl}
          fallbackArt={worldArt(continued.roadmap.id)}
          progress={{ done: continued.progress.completedStages, total: continued.progress.totalStages, unit: STATIONS }}
          cta="تابع"
          index={cards.length}
          onOpen={() => openRoadmap(continued.roadmap.id)}
        />,
      );
    }
    home.buckets.forEach((bucket, index) => {
      const summary = bucketProgress(bucket.roadmaps, progressOf);
      cards.push(
        <WorldCard
          key={bucket.id}
          tone={toneAt(index)}
          title={bucket.category?.name ?? "رحلات أخرى"}
          coverUrl={bucket.category?.coverUrl ?? null}
          fallbackArt={worldArt(bucket.id)}
          progress={{ done: summary.completedStages, total: summary.totalStages, unit: STATIONS }}
          cta={CTA[summary.status]}
          index={cards.length}
          onOpen={() => void navigate(categoryPath(bucket.id), { state: backState(PLAY_PATH) })}
        />,
      );
    });
  }
  if (home.kind === "roadmaps") {
    home.bucket.roadmaps.forEach((roadmap, index) => {
      cards.push(roadmapCard(roadmap, index, progressOf, () => openRoadmap(roadmap.id), null));
    });
  }

  return (
    <HubScreen title={<HubTitle text="رفيق" art="ui-sparkles" />}>
      {loading ? <RailSkeleton /> : null}
      {!loading && loadError !== null ? (
        <HubNotice art="ui-owl" text={loadError} action={{ label: "إعادة المحاولة", onClick: () => void reload() }} />
      ) : null}
      {!loading && loadError === null && cards.length === 0 ? <HubNotice art="ui-map" text="لا توجد رحلات بعد" /> : null}
      {!loading && loadError === null && cards.length > 0 ? <CardRail label="عوالمك">{cards}</CardRail> : null}
    </HubScreen>
  );
}

/** `/categories/:categoryId`: one category's roadmaps as a rail. */
export function CategoryRoute() {
  const { library, progressOf } = usePlay();
  const { categoryId = "" } = useParams();
  const openRoadmap = useOpenRoadmap();
  useEffect(() => {
    playSoundEvent("nav.category");
  }, []);
  const bucket = findCategoryBucket(library, categoryId);
  if (bucket === null) {
    return <Navigate to={PLAY_PATH} replace />;
  }
  const name = bucket.category?.name ?? "رحلات أخرى";
  const description = bucket.category?.description ?? null;
  return (
    <main className="screen rail-screen">
      <PageHeader
        title={name}
        subtitle={description !== null && description.length > 0 ? description : undefined}
        parent={PLAY_PATH}
        actions={<CoinChip />}
      />
      <CardRail label={name}>
        {bucket.roadmaps.map((roadmap, index) =>
          roadmapCard(roadmap, index, progressOf, () => openRoadmap(roadmap.id), roadmap.description),
        )}
      </CardRail>
    </main>
  );
}

/** `/roadmaps/:roadmapId`: the journey map. */
export function JourneyRoute() {
  const { library, completedByRoadmap, rewards, progressOf } = usePlay();
  const { roadmapId = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const roadmap = findRoadmap(library, roadmapId);

  useEffect(() => {
    playSoundEvent("nav.roadmap");
  }, []);

  if (roadmap === null) {
    return <Navigate to={PLAY_PATH} replace />;
  }

  // The switcher lists only the roadmaps of the same group, so switching stays in context.
  const bucketId = bucketIdForRoadmap(library, roadmap.id);
  const siblings =
    bucketId !== null ? (buildBuckets(library).find((bucket) => bucket.id === bucketId)?.roadmaps ?? []) : [];
  const equipped = rewards?.items.find((item) => item.equipped);

  return (
    <JourneyScreen
      roadmap={roadmap}
      siblings={siblings}
      progress={progressOf(roadmap)}
      completedItemIds={completedByRoadmap.get(roadmap.id) ?? NO_COMPLETED_ITEMS}
      equippedItem={equipped !== undefined ? { code: equipped.code, color: equipped.color } : null}
      parent={journeyParentPath(library, roadmap.id)}
      headerActions={<CoinChip />}
      onSwitchRoadmap={(siblingId) => {
        // Siblings share one parent: swap in place so back still leads there.
        void navigate(roadmapPath(siblingId), { replace: true, state: location.state });
      }}
      onOpenStage={(stage) => {
        void navigate(stagePath(roadmap.id, stage.order), { state: backState(roadmapPath(roadmap.id)) });
      }}
    />
  );
}

/** `/roadmaps/:roadmapId/stages/:stageOrder`: the stage's activities. Locked or unknown → the journey. */
export function StageRoute() {
  const { library, completedByRoadmap, recommendations } = usePlay();
  const { roadmapId = "", stageOrder } = useParams();
  const navigate = useNavigate();
  useEffect(() => {
    playSoundEvent("nav.stage");
  }, []);
  const resolution = resolveStage(library, roadmapId, parseOrder(stageOrder), completedByRoadmap);
  if (resolution.kind === "no-roadmap") {
    return <Navigate to={PLAY_PATH} replace />;
  }
  if (resolution.kind !== "open") {
    return <Navigate to={roadmapPath(roadmapId)} replace />;
  }
  const { roadmap, stage } = resolution;
  const here = stagePath(roadmap.id, stage.order);
  const recommendation =
    recommendations.find((rec) => rec.skill.code === stage.items[0]?.exercise?.skill.code) ?? null;
  return (
    <StageScreen
      stage={stage}
      parent={roadmapPath(roadmap.id)}
      headerActions={<CoinChip />}
      completedItemIds={completedByRoadmap.get(roadmap.id) ?? NO_COMPLETED_ITEMS}
      recommendation={recommendation}
      onOpenRecommendation={(item) => {
        const state: ActivityState = { backTo: here, practiceItem: item };
        void navigate(activityPath(roadmap.id, stage.order, PRACTICE_ACTIVITY), { state });
      }}
      onOpenItem={(item) => {
        if (item.exercise !== null) {
          void navigate(activityPath(roadmap.id, stage.order, item.order), { state: backState(here) });
        }
      }}
    />
  );
}

/**
 * Navigation state of an activity. The "easier activity" item exists only
 * here, so a reload falls back to the stage; `single` (from the games tab)
 * plays this one activity and then returns to where it was opened.
 */
interface ActivityState {
  backTo?: string;
  practiceItem?: PlayStageItem;
  single?: true;
}

function practiceItemOf(state: unknown): PlayStageItem | null {
  if (typeof state !== "object" || state === null || !("practiceItem" in state)) {
    return null;
  }
  const item = state.practiceItem;
  return typeof item === "object" && item !== null && "id" in item && "exercise" in item && item.exercise !== null
    ? (item as PlayStageItem)
    : null;
}

/** `/roadmaps/:roadmapId/stages/:stageOrder/activities/:itemOrder`: one activity. */
export function ActivityRoute() {
  const { child, token, library, completedByRoadmap, onAuthExpired, recordExerciseDone } = usePlay();
  const { roadmapId = "", stageOrder, itemOrder } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const resolution = resolveStage(library, roadmapId, parseOrder(stageOrder), completedByRoadmap);
  const activityOrder = parseOrder(itemOrder);
  const activityItemId =
    resolution.kind !== "open"
      ? null
      : itemOrder === PRACTICE_ACTIVITY
        ? "practice"
        : activityOrder === null
          ? null
          : (findPlayableItem(resolution.stage, activityOrder)?.id ?? null);
  useEffect(() => {
    if (activityItemId !== null) {
      playSoundEvent("nav.activity");
    }
  }, [activityItemId]);
  const state: unknown = location.state;
  const single = typeof state === "object" && state !== null && "single" in state && state.single === true;
  const stageParent =
    resolution.kind === "open" ? stagePath(resolution.roadmap.id, resolution.stage.order) : roadmapPath(roadmapId);
  // From the games tab the activity belongs to the games list, not to its stage.
  const parent = single ? (backToOf(location) ?? GAMES_PATH) : stageParent;
  const backToParent = useBack(parent);

  if (resolution.kind === "no-roadmap") {
    return <Navigate to={PLAY_PATH} replace />;
  }
  if (resolution.kind !== "open") {
    return <Navigate to={single ? parent : roadmapPath(roadmapId)} replace />;
  }
  const { roadmap, stage } = resolution;
  const item =
    itemOrder === PRACTICE_ACTIVITY
      ? practiceItemOf(location.state)
      : activityOrder === null
        ? null
        : findPlayableItem(stage, activityOrder);
  if (item === null) {
    return <Navigate to={parent} replace />;
  }
  const playable = playableItems(stage);

  return (
    <ExerciseRunner
      key={item.id}
      token={token}
      childId={child.id}
      item={item}
      roadmapId={roadmap.id}
      stageName={stage.name}
      parent={parent}
      headerActions={<CoinChip />}
      position={single ? 0 : playable.findIndex((candidate) => candidate.id === item.id) + 1}
      total={single ? 0 : playable.length}
      onAuthExpired={onAuthExpired}
      onDone={(succeeded) => {
        recordExerciseDone(roadmap, stage, item, succeeded);
        const next = single ? null : nextPlayableItem(stage, item.order);
        if (next === null) {
          backToParent();
          return;
        }
        // Activities replace each other, so back from any of them returns to the stage.
        const backTo = backToOf(location);
        const nextState: ActivityState = backTo !== null ? { backTo } : {};
        void navigate(activityPath(roadmap.id, stage.order, next.order), { replace: true, state: nextState });
      }}
    />
  );
}

/** `/games`: one card per game type the child can play now. */
export function GamesRoute() {
  const { library, completedByRoadmap } = usePlay();
  const navigate = useNavigate();
  const groups = gameGroups(openActivities(library, completedByRoadmap));
  return (
    <HubScreen title={<HubTitle text="ألعاب" art="ui-games" />}>
      {groups.length === 0 ? (
        <HubNotice art="ui-games" text="ستظهر ألعابك هنا عندما تبدأ رحلتك" />
      ) : (
        <CardRail label="الألعاب">
          {groups.map((group, index) => {
            const type = gameTypeOf(group.typeCode);
            return (
              <WorldCard
                key={group.typeCode}
                tone={toneAt(index)}
                title={type.name}
                coverUrl={null}
                fallbackArt={type.art}
                progress={{
                  done: group.activities.filter((activity) => activity.done).length,
                  total: group.activities.length,
                  unit: "أنجزت",
                }}
                cta="العب"
                index={index}
                onOpen={() => void navigate(gameTypePath(group.typeCode), { state: backState(GAMES_PATH) })}
              />
            );
          })}
        </CardRail>
      )}
    </HubScreen>
  );
}

/** `/games/:typeCode`: the open activities of one game type; each plays once and comes back here. */
export function GameTypeRoute() {
  const { library, completedByRoadmap } = usePlay();
  const { typeCode = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    playSoundEvent("nav.games");
  }, []);
  const activities = openActivities(library, completedByRoadmap).filter((activity) => activity.typeCode === typeCode);
  if (activities.length === 0) {
    return <Navigate to={GAMES_PATH} replace />;
  }
  return (
    <GameListScreen
      type={gameTypeOf(typeCode)}
      activities={activities}
      onPlay={(activity) => {
        const state: ActivityState = { backTo: pathOf(location), single: true };
        void navigate(activityPath(activity.roadmap.id, activity.stage.order, activity.item.order), { state });
      }}
    />
  );
}

/** `/stickers`: the album, one sticker per finished station. */
export function StickersRoute() {
  const { library, completedByRoadmap } = usePlay();
  return (
    <HubScreen title={<HubTitle text="الملصقات" art="ui-stickers" />}>
      <StickersScreen pages={stickerAlbum(library, completedByRoadmap)} />
    </HubScreen>
  );
}

/** `/achievements`: coins, stars, badges and the owl shop. */
export function AchievementsRoute() {
  const { child, token, onRewardsLoaded, onAuthExpired } = usePlay();
  return (
    <HubScreen title={<HubTitle text="الإنجازات" art="ui-trophy" />}>
      <AchievementsScreen
        token={token}
        childId={child.id}
        onRewardsLoaded={onRewardsLoaded}
        onAuthExpired={onAuthExpired}
      />
    </HubScreen>
  );
}

/** `/assessment`: the diagnostic; finishing goes to `/play` with fresh data. */
export function AssessmentRoute() {
  const { child, token, assessment, reload, onAuthExpired } = usePlay();
  const location = useLocation();
  // Opened from /play: pop back to that entry instead of stacking a second one.
  const backToPlay = useBack(PLAY_PATH);
  if (assessment === null) {
    return <Navigate to={PLAY_PATH} replace />;
  }
  return (
    <AssessmentRunner
      token={token}
      childId={child.id}
      versionId={assessment.version.id}
      items={assessment.items.slice().sort((a, b) => a.order - b.order)}
      parent={backToOf(location) ?? PLAY_PATH}
      onAuthExpired={onAuthExpired}
      onDone={() => {
        backToPlay();
        // Refresh both: the diagnostic card disappears and the roadmap set may change.
        void reload();
      }}
    />
  );
}
