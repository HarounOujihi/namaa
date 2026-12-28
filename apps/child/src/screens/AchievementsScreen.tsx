import { useCallback, useEffect, useState } from "react";
import { ApiError, equipPlayReward, getPlayRewards, purchasePlayReward } from "../api";
import { arabicCount } from "../arabic";
import { Art } from "../components/Art";
import { HubNotice } from "../components/HubScreen";
import { Mascot } from "../components/Mascot";
import { playSoundEvent } from "../sound-player";
import type { PlayRewardItem, PlayRewards } from "../types";
import "./achievements.css";

const POINT_FORMS = { one: "نقطة واحدة", two: "نقطتان", few: "نقاط", many: "نقطة" };

interface AchievementsScreenProps {
  token: string;
  childId: string;
  /** Fresh rewards are pushed up so the coin pill and the map's owl stay in sync. */
  onRewardsLoaded: (rewards: PlayRewards) => void;
  onAuthExpired: () => void;
}

/** Inline note after a shop action: celebrate on success, gentle info otherwise. */
interface InlineStatus {
  kind: "celebrate" | "note";
  message: string;
}

/** ISO date → "2 سبتمبر 2026" for an earned badge; null when unparsable. */
function formatEarnedDate(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  // `nu-latn`: Western digits ("2 سبتمبر 2026"), like every other number in the child UI.
  return date.toLocaleDateString("ar-u-nu-latn", { day: "numeric", month: "long", year: "numeric" });
}

/**
 * The achievements tab: coins, stars and badges as big tone cards, the badge
 * wall (earned medals first, locked ones dimmed) and the owl shop whose cards
 * preview each item on a mini owl before buying. Positive-only everywhere.
 */
export function AchievementsScreen({ token, childId, onRewardsLoaded, onAuthExpired }: AchievementsScreenProps) {
  const [rewards, setRewards] = useState<PlayRewards | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [status, setStatus] = useState<InlineStatus | null>(null);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  const loadRewards = useCallback(
    async (silent = false): Promise<void> => {
      if (!silent) {
        setLoading(true);
        setLoadError(null);
      }
      try {
        const data = await getPlayRewards(token, childId);
        setRewards(data);
        onRewardsLoaded(data);
        if (!silent) {
          setLoading(false);
        }
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          onAuthExpired();
          return;
        }
        // A silent refresh keeps whatever is already on screen.
        if (silent) {
          return;
        }
        setLoading(false);
        setLoadError(error instanceof ApiError ? error.message : "تعذر تحميل الإنجازات، حاول مرة أخرى");
      }
    },
    [token, childId, onAuthExpired, onRewardsLoaded],
  );

  useEffect(() => {
    void loadRewards();
  }, [loadRewards]);

  const runItemAction = (item: PlayRewardItem, action: "purchase" | "equip"): void => {
    if (busyItemId !== null) {
      return;
    }
    setBusyItemId(item.id);
    setStatus(null);
    const request =
      action === "purchase" ? purchasePlayReward(token, childId, item.id) : equipPlayReward(token, childId, item.id);
    void request
      .then(async () => {
        if (action === "purchase") {
          playSoundEvent("shop.purchase");
          setStatus({ kind: "celebrate", message: "رائع! عنصر جديد لك 🎁" });
        } else {
          playSoundEvent("shop.equip");
          setStatus({ kind: "note", message: "البومة ترتديه الآن ✨" });
        }
        await loadRewards(true);
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          onAuthExpired();
          return;
        }
        // Informational only (e.g. "نقاط غير كافية") — never scolding, never red.
        setStatus({
          kind: "note",
          message: error instanceof ApiError ? error.message : "تعذر إتمام العملية، حاول مرة أخرى",
        });
      })
      .finally(() => {
        setBusyItemId(null);
      });
  };

  if (loading) {
    return (
      <div className="achievements" aria-busy="true" aria-label="جارٍ تحميل الإنجازات">
        <div className="ach-stats">
          {[0, 1, 2].map((key) => (
            <span key={key} className="ach-stat is-skeleton shimmer" />
          ))}
        </div>
      </div>
    );
  }
  if (loadError !== null || rewards === null) {
    return (
      <HubNotice
        art="ui-trophy"
        text={loadError ?? "تعذر تحميل الإنجازات، حاول مرة أخرى"}
        action={{ label: "إعادة المحاولة", onClick: () => void loadRewards() }}
      />
    );
  }

  const earnedBadges = rewards.badges.filter((badge) => badge.earnedAt !== null).length;

  return (
    <div className="achievements">
      <section className="ach-stats" aria-label="رصيدك">
        <div className="ach-stat tone-orange">
          <Art name="ui-coin" className="ach-stat-art" />
          <span className="ach-stat-number">{rewards.balance}</span>
          <span className="ach-stat-label">نقطة</span>
        </div>
        <div className="ach-stat tone-blue">
          <Art name="ui-star" className="ach-stat-art" />
          <span className="ach-stat-number">{rewards.stars}</span>
          <span className="ach-stat-label">نجمة</span>
        </div>
        <div className="ach-stat tone-purple">
          <Art name="ui-medal" className="ach-stat-art" />
          <span className="ach-stat-number">
            {earnedBadges}/{rewards.badges.length}
          </span>
          <span className="ach-stat-label">وسام</span>
        </div>
      </section>

      {status !== null ? (
        <p className={status.kind === "celebrate" ? "ach-status is-celebrate" : "ach-status"} role="status">
          {status.message}
        </p>
      ) : null}

      <section className="ach-section" aria-label="الأوسمة">
        <h2 className="ach-title">
          <Art name="ui-medal" />
          أوسمتي
        </h2>
        {rewards.badges.length === 0 ? (
          <p className="status-text">لا توجد أوسمة بعد</p>
        ) : (
          <ul className="ach-badges">
            {rewards.badges
              .slice()
              // Earned medals first (stable within each group), locked ones after.
              .sort((a, b) => Number(b.earnedAt !== null) - Number(a.earnedAt !== null))
              .map((badge, index) => {
                const dateText = badge.earnedAt !== null ? formatEarnedDate(badge.earnedAt) : null;
                return (
                  <li
                    key={badge.code}
                    className={badge.earnedAt !== null ? "ach-badge is-earned" : "ach-badge"}
                    style={{ animationDelay: `${Math.min(index, 9) * 55}ms` }}
                  >
                    <span className="ach-badge-medal">
                      <Art name={badge.earnedAt !== null ? "ui-medal" : "ui-lock"} />
                    </span>
                    <span className="ach-badge-name">{badge.name}</span>
                    {badge.earnedAt !== null && dateText !== null ? (
                      <span className="ach-badge-date">{dateText}</span>
                    ) : null}
                  </li>
                );
              })}
          </ul>
        )}
      </section>

      <section className="ach-section" aria-label="متجر البومة">
        <h2 className="ach-title">
          <Art name="ui-owl" />
          متجر البومة
        </h2>
        {rewards.items.length === 0 ? (
          <p className="status-text">لا توجد عناصر بعد</p>
        ) : (
          <ul className="ach-shop">
            {rewards.items.map((item, index) => {
              const busy = busyItemId === item.id;
              const scarf = item.code.startsWith("OWL_SCARF");
              const missingPoints = item.price - rewards.balance;
              const cardClass = `shop-card${item.owned ? " is-owned" : ""}${item.equipped ? " is-equipped" : ""}`;
              return (
                <li key={item.id} className={cardClass} style={{ animationDelay: `${Math.min(index, 7) * 60}ms` }}>
                  <div className="shop-preview" aria-hidden="true">
                    {scarf ? null : (
                      <span
                        className="shop-preview-glow"
                        style={{
                          background: `radial-gradient(circle, ${item.color}66 0%, ${item.color}26 52%, rgba(255, 255, 255, 0) 74%)`,
                        }}
                      />
                    )}
                    <Mascot scarfColor={scarf ? item.color : null} />
                  </div>
                  <span className="shop-name">{item.name}</span>
                  <span className="shop-price">
                    <Art name="ui-coin" />
                    {item.price}
                  </span>
                  <div className="shop-actions">
                    {item.equipped ? (
                      <span className="shop-state">ترتديه البومة ✓</span>
                    ) : item.owned ? (
                      <button
                        type="button"
                        className="big-button shop-button"
                        disabled={busy}
                        onClick={() => runItemAction(item, "equip")}
                      >
                        {busy ? "…" : "ارتداء"}
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="big-button confirm shop-button"
                          disabled={busy || rewards.balance < item.price}
                          onClick={() => runItemAction(item, "purchase")}
                        >
                          {busy ? "…" : "شراء"}
                        </button>
                        {rewards.balance < item.price ? (
                          <span className="shop-note">تحتاج {arabicCount(missingPoints, POINT_FORMS)} أخرى</span>
                        ) : null}
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
