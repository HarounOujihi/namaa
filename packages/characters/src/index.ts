/**
 * The hero characters a child can play as (the child app's profile pill,
 * character picker and children page).
 *
 * The API validates a pick against this catalog: the code must exist and the
 * child must have earned enough stars in total. Nothing is spent to unlock a
 * character, so a pick never lowers the coin balance. The child app draws
 * each code with its own art, in the variant matching the child's gender.
 */

export type ChildGender = "BOY" | "GIRL";

export const CHILD_GENDERS: readonly ChildGender[] = ["BOY", "GIRL"];

export interface CharacterDef {
  /** Stable machine code stored on the child profile. */
  code: string;
  /** Arabic display name, worded for the child's gender. */
  name: Readonly<Record<ChildGender, string>>;
  /** Lifetime stars needed to pick it; 0 = available from the start. */
  unlockStars: number;
}

export const CHARACTERS = [
  { code: "HERO_BOY", name: { BOY: "البطل الصغير", GIRL: "البطل الصغير" }, unlockStars: 0 },
  { code: "HERO_GIRL", name: { BOY: "البطلة اللطيفة", GIRL: "البطلة اللطيفة" }, unlockStars: 0 },
  { code: "ASTRONAUT", name: { BOY: "رائد الفضاء", GIRL: "رائدة الفضاء" }, unlockStars: 10 },
  { code: "EXPLORER", name: { BOY: "المستكشف الذكي", GIRL: "المستكشفة الذكية" }, unlockStars: 25 },
  { code: "ARTIST", name: { BOY: "الفنان الموهوب", GIRL: "الفنانة الموهوبة" }, unlockStars: 45 },
  { code: "SUPERHERO", name: { BOY: "البطل الخارق", GIRL: "البطلة الخارقة" }, unlockStars: 70 },
  { code: "SCIENTIST", name: { BOY: "العالِم الصغير", GIRL: "العالِمة الصغيرة" }, unlockStars: 100 },
] as const satisfies readonly CharacterDef[];

export type CharacterCode = (typeof CHARACTERS)[number]["code"];

export function isChildGender(value: unknown): value is ChildGender {
  return value === "BOY" || value === "GIRL";
}

export function isCharacterCode(code: string): code is CharacterCode {
  return CHARACTERS.some((def) => def.code === code);
}

export function characterDef(code: string): CharacterDef | undefined {
  return CHARACTERS.find((def) => def.code === code);
}

/** The hero shown before any pick: the girl hero for a girl, the boy hero otherwise. */
export function defaultCharacter(gender: ChildGender | null): CharacterCode {
  return gender === "GIRL" ? "HERO_GIRL" : "HERO_BOY";
}

export function isCharacterUnlocked(def: CharacterDef, lifetimeStars: number): boolean {
  return lifetimeStars >= def.unlockStars;
}
