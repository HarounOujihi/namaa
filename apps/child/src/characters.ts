import { characterDef, isCharacterCode } from "@dyslexia/characters";
import type { CharacterCode, ChildGender } from "@dyslexia/characters";
import type { ArtName, CharacterSlug } from "./art";

/** The hero a child plays as. */
export interface Hero {
  code: CharacterCode;
  gender: ChildGender;
}

const SLUG: Record<Exclude<CharacterCode, "HERO_BOY" | "HERO_GIRL">, CharacterSlug> = {
  ASTRONAUT: "astronaut",
  EXPLORER: "explorer",
  ARTIST: "artist",
  SUPERHERO: "superhero",
  SCIENTIST: "scientist",
};

/** The child's saved hero; null until the first pick in the character picker. */
export function heroOf(child: { gender: ChildGender | null; character: string | null }): Hero | null {
  if (child.character === null || !isCharacterCode(child.character)) {
    return null;
  }
  return { code: child.character, gender: child.gender ?? (child.character === "HERO_GIRL" ? "GIRL" : "BOY") };
}

/** The two base heroes keep their own look; every other hero is drawn in the child's gender. */
export function heroArt(code: CharacterCode, gender: ChildGender): ArtName {
  if (code === "HERO_BOY") {
    return "char-hero-boy";
  }
  if (code === "HERO_GIRL") {
    return "char-hero-girl";
  }
  return `char-${SLUG[code]}-${gender === "GIRL" ? "girl" : "boy"}`;
}

export function heroName(code: CharacterCode, gender: ChildGender): string {
  return characterDef(code)?.name[gender] ?? "";
}
