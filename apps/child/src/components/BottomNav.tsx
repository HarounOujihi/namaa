import { NavLink } from "react-router-dom";
import type { ArtName } from "../art";
import { ACHIEVEMENTS_PATH, GAMES_PATH, PLAY_PATH, STICKERS_PATH } from "../play-views";
import { playSoundEvent } from "../sound-player";
import { Art } from "./Art";

interface Tab {
  path: string;
  label: string;
  art: ArtName;
  sound: string;
}

const TABS: readonly Tab[] = [
  { path: PLAY_PATH, label: "الرئيسية", art: "ui-home", sound: "nav.home" },
  { path: GAMES_PATH, label: "ألعاب", art: "ui-games", sound: "nav.games" },
  { path: STICKERS_PATH, label: "الملصقات", art: "ui-stickers", sound: "nav.stickers" },
  { path: ACHIEVEMENTS_PATH, label: "الإنجازات", art: "ui-trophy", sound: "nav.rewards" },
];

/** The design's white bottom bar. Tabs replace each other in history, so back leaves the tabs instead of cycling them. */
export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="الأقسام">
      {TABS.map((tab) => (
        <NavLink
          key={tab.path}
          to={tab.path}
          end
          replace
          className={({ isActive }) => (isActive ? "bottom-nav-item is-active" : "bottom-nav-item")}
          onClick={() => playSoundEvent(tab.sound)}
        >
          <Art name={tab.art} />
          <span>{tab.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
