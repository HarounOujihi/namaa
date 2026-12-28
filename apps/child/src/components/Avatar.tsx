import { artUrl } from "../art";
import { heroArt, heroOf } from "../characters";
import type { Child } from "../types";

const AVATAR_EMOJIS = ["🦁", "🐯", "🦊", "🐼", "🐨", "🐵", "🐸", "🐧", "🦄", "🐤", "🐙", "🦋"];

const AVATAR_COLORS = ["#ffe0b2", "#b2dfdb", "#c5cae9", "#f8bbd0", "#d1c4e9", "#ffccbc", "#dcedc8", "#b2ebf2"];

function avatarForName(name: string): { emoji: string; color: string } {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) | 0;
  }
  const seed = Math.abs(hash);
  return {
    emoji: AVATAR_EMOJIS[seed % AVATAR_EMOJIS.length],
    color: AVATAR_COLORS[seed % AVATAR_COLORS.length],
  };
}

interface AvatarProps {
  child: Pick<Child, "fullName" | "avatarUrl" | "gender" | "character">;
  className?: string;
}

/** The child's picked hero; before the first pick a photo if one exists, else a friendly animal. */
export function Avatar({ child, className }: AvatarProps) {
  const extra = className === undefined ? "" : ` ${className}`;
  const hero = heroOf(child);
  if (hero !== null) {
    return (
      <span className={`avatar is-hero is-${hero.gender === "GIRL" ? "girl" : "boy"}${extra}`} aria-hidden="true">
        <img src={artUrl(heroArt(hero.code, hero.gender))} alt="" draggable={false} />
      </span>
    );
  }
  if (child.avatarUrl !== null) {
    return (
      <span className={`avatar${extra}`}>
        <img src={child.avatarUrl} alt={child.fullName} />
      </span>
    );
  }
  const { emoji, color } = avatarForName(child.fullName);
  return (
    <span className={`avatar${extra}`} style={{ backgroundColor: color }} aria-hidden="true">
      {emoji}
    </span>
  );
}
