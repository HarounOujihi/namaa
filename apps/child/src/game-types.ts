import type { ArtName } from "./art";

/** How each exercise type is presented as a game: a kid-friendly name and a 3D picture (no reading needed). */
export interface GameType {
  code: string;
  name: string;
  art: ArtName;
}

export const GAME_TYPES: readonly GameType[] = [
  { code: "MEMORY_GAME", name: "لعبة الذاكرة", art: "game-brain" },
  { code: "WORD_BUILDER", name: "ركّب الكلمة", art: "game-puzzle" },
  { code: "AUDIO_MATCH", name: "استمع وطابق", art: "game-headphone" },
  { code: "SOUND_POSITION", name: "أين الصوت؟", art: "game-ear" },
  { code: "IMAGE_MATCH", name: "طابق الصورة", art: "game-picture" },
  { code: "ORDERING", name: "رتّب بالترتيب", art: "game-numbers" },
  { code: "MULTIPLE_CHOICE", name: "اختر الجواب", art: "game-bulb" },
];

const FALLBACK: GameType = { code: "", name: "نشاط", art: "ui-star" };

export function gameTypeOf(code: string): GameType {
  return GAME_TYPES.find((type) => type.code === code) ?? { ...FALLBACK, code };
}
