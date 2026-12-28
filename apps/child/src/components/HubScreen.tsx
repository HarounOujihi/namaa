import type { ReactNode } from "react";
import type { ArtName } from "../art";
import { usePlay } from "../screens/PlayLayout";
import type { Child } from "../types";
import { Art } from "./Art";
import { Avatar } from "./Avatar";
import { BottomNav } from "./BottomNav";
import { ParentsButton } from "./ParentsButton";

interface HubFrameProps {
  child: Child;
  /** Coin balance; null while it loads. */
  balance: number | null;
  onProfile: () => void;
  title: ReactNode;
  children: ReactNode;
}

/**
 * The four tabs' frame (design 1): the child's pill (hero, name, coins) at the
 * RTL start, the title in the middle, the parents' area at the end, and the
 * white bottom bar.
 */
export function HubFrame({ child, balance, onProfile, title, children }: HubFrameProps) {
  return (
    <div className="hub">
      <header className="hub-top">
        <button
          type="button"
          className="pill-button profile-pill"
          aria-label={balance === null ? `${child.fullName}: اختر شخصيتك` : `${child.fullName}: اختر شخصيتك — نقاطك ${balance}`}
          onClick={onProfile}
        >
          <Avatar child={child} />
          <span className="profile-name">{child.fullName}</span>
          <span className="coin-pill" aria-hidden="true">
            <Art name="ui-coin" />
            <span>{balance ?? "…"}</span>
          </span>
        </button>
        <h1 className="hub-title">{title}</h1>
        <ParentsButton />
      </header>
      <main className="hub-main">{children}</main>
      <BottomNav />
    </div>
  );
}

/** A tab inside a play session: the frame wired to the session's child, coins and character picker. */
export function HubScreen({ title, children }: { title: ReactNode; children: ReactNode }) {
  const { child, rewards, openHeroPicker } = usePlay();
  return (
    <HubFrame child={child} balance={rewards?.balance ?? null} onProfile={openHeroPicker} title={title}>
      {children}
    </HubFrame>
  );
}

/** A tab's title: words, then a 3D picture (the home's «رفيق ✨»). */
export function HubTitle({ text, art }: { text: string; art: ArtName }) {
  return (
    <>
      {text}
      <Art name={art} />
    </>
  );
}

interface HubNoticeProps {
  art: ArtName;
  text: string;
  /** e.g. «إعادة المحاولة». */
  action?: { label: string; onClick: () => void };
}

/** A friendly centered card for empty and error states. */
export function HubNotice({ art, text, action }: HubNoticeProps) {
  return (
    <div className="card hub-notice" role={action === undefined ? undefined : "alert"}>
      <Art name={art} className="hub-notice-art" />
      <p className="status-text">{text}</p>
      {action !== undefined ? (
        <button type="button" className="big-button" onClick={action.onClick}>
          {action.label}
        </button>
      ) : null}
    </div>
  );
}
