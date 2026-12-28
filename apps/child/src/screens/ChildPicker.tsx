import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ApiError, listChildren } from "../api";
import { persistActiveChildId } from "../auth";
import { useSignedIn } from "../auth-context";
import { Avatar } from "../components/Avatar";
import { HubNotice, HubTitle } from "../components/HubScreen";
import { ParentsButton } from "../components/ParentsButton";
import { toneAt } from "../components/WorldRail";
import { backState, safeNext } from "../navigation";
import { CHILDREN_PATH, PARENTS_PATH, PLAY_PATH } from "../play-views";
import { initChildSounds, playSoundEvent } from "../sound-player";
import type { Child } from "../types";
import "./picker.css";

/**
 * `/children`: who plays on this device. Picking a child makes it the active
 * child and continues to `?next=` or `/play`. Everything for grown-ups lives
 * behind «منطقة الوالدين».
 */
export function ChildPicker() {
  const { auth, expire: onAuthExpired } = useSignedIn();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refreshChildren = useCallback(async (): Promise<void> => {
    setLoading(true);
    setLoadError(null);
    try {
      setChildren(await listChildren(auth.accessToken));
      setLoading(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onAuthExpired();
        return;
      }
      setLoading(false);
      setLoadError(err instanceof ApiError ? err.message : "تعذر تحميل الأطفال، حاول مرة أخرى");
    }
  }, [auth.accessToken, onAuthExpired]);

  useEffect(() => {
    void refreshChildren();
  }, [refreshChildren]);

  // Sounds load before the play session so the pick moment itself can sound.
  useEffect(() => {
    void initChildSounds(auth.accessToken);
  }, [auth.accessToken]);

  const handleCardTap = (child: Child): void => {
    playSoundEvent("child.picked");
    persistActiveChildId(child.id);
    void navigate(safeNext(params.get("next")) ?? PLAY_PATH, { state: backState(CHILDREN_PATH) });
  };

  return (
    <main className="screen is-wide picker-screen">
      <header className="picker-top">
        <h1 className="hub-title picker-title">
          <HubTitle text="من يلعب اليوم؟" art="ui-sparkles" />
        </h1>
        <ParentsButton />
      </header>

      {loading ? (
        <ul className="picker-grid" aria-busy="true" aria-label="جارٍ التحميل">
          {[0, 1, 2].map((key) => (
            <li key={key} className="picker-item" aria-hidden="true">
              <span className="picker-card is-skeleton">
                <span className="avatar picker-avatar shimmer" />
                <span className="picker-name shimmer">&nbsp;</span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {!loading && loadError !== null ? (
        <HubNotice art="ui-owl" text={loadError} action={{ label: "إعادة المحاولة", onClick: () => void refreshChildren() }} />
      ) : null}
      {!loading && loadError === null && children.length === 0 ? (
        <HubNotice
          art="ui-owl"
          text="لا يوجد أطفال بعد. أضف طفلًا من «منطقة الوالدين» للبدء."
          action={{
            label: "منطقة الوالدين",
            // The parents' area asks the grown-up question itself on this way in.
            onClick: () => void navigate(PARENTS_PATH, { state: backState(CHILDREN_PATH) }),
          }}
        />
      ) : null}
      {!loading && loadError === null && children.length > 0 ? (
        <ul className="picker-grid">
          {children.map((child, index) => (
            <li key={child.id} className="picker-item" style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}>
              <button type="button" className={`picker-card tone-${toneAt(index)}`} onClick={() => handleCardTap(child)}>
                <Avatar child={child} className="picker-avatar" />
                <span className="picker-name">{child.fullName}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </main>
  );
}
