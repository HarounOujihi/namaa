/**
 * The app's 3D art: Microsoft Fluent 3D emoji (MIT, see assets/art/LICENSE),
 * stored as 256px WebP files and referenced by name.
 */

const FILES = import.meta.glob<string>("./assets/art/*.webp", { eager: true, import: "default" });

export const STICKER_ART = [
  "lion", "tiger", "fox", "panda", "koala", "monkey", "frog", "penguin", "unicorn", "chick",
  "octopus", "butterfly", "turtle", "rabbit", "dolphin", "whale", "elephant", "giraffe", "hedgehog", "bear",
  "cat", "dog", "hamster", "snail", "ladybug", "bee", "fish", "crab", "parrot", "peacock",
  "flamingo", "trex", "sauropod", "sun", "icecream", "doughnut", "strawberry", "watermelon", "apple", "kite",
] as const;

export const WORLD_ART = ["books", "rainbow", "castle", "globe", "palette", "teddy", "notes", "balloon"] as const;

export type CharacterSlug = "hero" | "astronaut" | "explorer" | "artist" | "superhero" | "scientist";

export type ArtName =
  | `char-${CharacterSlug}-${"boy" | "girl"}`
  | `sticker-${(typeof STICKER_ART)[number]}`
  | `world-${(typeof WORLD_ART)[number]}`
  | `game-${"brain" | "bulb" | "ear" | "headphone" | "numbers" | "picture" | "puzzle"}`
  | `ui-${
      | "home"
      | "games"
      | "stickers"
      | "trophy"
      | "shield"
      | "coin"
      | "sparkles"
      | "star"
      | "lock"
      | "rocket"
      | "owl"
      | "medal"
      | "gift"
      | "masks"
      | "check"
      | "party"
      | "seedling"
      | "moon"
      | "chart"
      | "gear"
      | "door"
      | "key"
      | "map"
      | "pin"
      | "flag"}`;

export function artUrl(name: ArtName): string {
  return FILES[`./assets/art/${name}.webp`];
}

/** Stable non-negative hash of a string id. */
export function hashId(id: string): number {
  let hash = 0;
  for (let index = 0; index < id.length; index += 1) {
    hash = (hash * 31 + id.charCodeAt(index)) >>> 0;
  }
  return hash;
}

/** Deterministic pick from a list by a string id (same id → same entry). */
export function pickById<T>(id: string, list: readonly T[]): T {
  return list[hashId(id) % list.length];
}
