/**
 * The app's 3D art: Microsoft Fluent 3D emoji (MIT, see assets/art/LICENSE),
 * 256px pictures referenced by name. Each is stored twice: WebP for browsers
 * that decode it, and a PNG copy for those that cannot (iOS/Safari before 14).
 */

const WEBP = import.meta.glob<string>("./assets/art/*.webp", { eager: true, import: "default" });
const PNG = import.meta.glob<string>("./assets/art/*.png", { eager: true, import: "default" });

/** 1×1 lossy WebP with alpha, the kind the art files are (test image from Google's WebP FAQ). */
const WEBP_PROBE =
  "data:image/webp;base64,UklGRkoAAABXRUJQVlA4WAoAAAAQAAAAAAAAAAAAQUxQSAwAAAARBxAR/Q9ERP8DAABWUDggGAAAABQBAJ0BKgEAAQAAAP4AAA3AAP7mtQAAAA==";

let webp = true;

/**
 * Settles once the browser has shown whether it decodes the WebP art; the app
 * renders after it (main.tsx), so every picture is asked for in a format the
 * browser can show.
 */
export function detectArtFormat(): Promise<void> {
  return new Promise((resolve) => {
    const probe = new Image();
    probe.onload = () => {
      webp = probe.width > 0 && probe.height > 0;
      resolve();
    };
    probe.onerror = () => {
      webp = false;
      resolve();
    };
    probe.src = WEBP_PROBE;
  });
}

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
  return webp ? WEBP[`./assets/art/${name}.webp`] : PNG[`./assets/art/${name}.png`];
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
