import { useState } from "react";
import { CHARACTERS, defaultCharacter, isCharacterUnlocked } from "@dyslexia/characters";
import type { CharacterCode, ChildGender } from "@dyslexia/characters";
import { ApiError, setChildHero } from "../api";
import { arabicCount } from "../arabic";
import { artUrl } from "../art";
import { heroArt, heroName, heroOf } from "../characters";
import { playSoundEvent } from "../sound-player";
import type { Child, ChildHeroInput } from "../types";
import { Art } from "./Art";
import { Dialog } from "./Dialog";
import "./character-dialog.css";

const STAR_FORMS = { one: "نجمة واحدة", two: "نجمتان", few: "نجوم", many: "نجمة" };

interface CharacterDialogProps {
  token: string;
  child: Child;
  /** Lifetime stars (locks); null while the rewards are still loading, when only the free heroes open. */
  stars: number | null;
  onClose: () => void;
  onSaved: (hero: ChildHeroInput) => void;
  onAuthExpired: () => void;
}

/**
 * «شخصية بطلنا الصغير»: boy or girl, then a hero. Heroes beyond the first two
 * open with the stars the child has earned (nothing is spent); a locked one
 * explains how many stars it needs instead of being picked.
 */
export function CharacterDialog({ token, child, stars, onClose, onSaved, onAuthExpired }: CharacterDialogProps) {
  const saved = heroOf(child);
  const [gender, setGender] = useState<ChildGender | null>(saved?.gender ?? child.gender);
  const [code, setCode] = useState<CharacterCode | null>(saved?.code ?? null);
  const [hint, setHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const chooseGender = (next: ChildGender): void => {
    setGender(next);
    setHint(null);
    // The two base heroes follow the toggle; any other pick stays and is redrawn in the new gender.
    if (code === null || code === "HERO_BOY" || code === "HERO_GIRL") {
      setCode(defaultCharacter(next));
    }
  };

  const save = (): void => {
    if (gender === null || code === null || saving) {
      return;
    }
    setSaving(true);
    setError(null);
    setChildHero(token, child.id, { gender, character: code })
      .then((hero) => {
        playSoundEvent("character.saved");
        onSaved(hero);
      })
      .catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 401) {
          onAuthExpired();
          return;
        }
        setError(err instanceof ApiError ? err.message : "تعذر حفظ الشخصية، حاول مرة أخرى");
        setSaving(false);
      });
  };

  const shownGender: ChildGender = gender ?? "BOY";
  const title = gender === "GIRL" ? "شخصية بطلتنا الصغيرة" : "شخصية بطلنا الصغير";

  return (
    <Dialog title={title} icon="ui-stickers" wide onClose={onClose}>
      <div className="hero-genders" role="radiogroup" aria-label="ولد أم بنت؟">
        {(["BOY", "GIRL"] as const).map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={gender === option}
            className={`hero-gender is-${option === "GIRL" ? "girl" : "boy"}${gender === option ? " is-selected" : ""}`}
            onClick={() => chooseGender(option)}
          >
            <img src={artUrl(option === "GIRL" ? "char-hero-girl" : "char-hero-boy")} alt="" draggable={false} />
            <span>{option === "GIRL" ? "بنت" : "ولد"}</span>
          </button>
        ))}
      </div>

      {/* A locked hero's hint takes the label's place, right above the row, so the card never grows. */}
      {hint !== null ? (
        <p className="hero-hint" role="status">
          {hint}
        </p>
      ) : (
        <p className="hero-section-title">
          اختر شخصيتك المفضلة
          <Art name="ui-masks" />
        </p>
      )}
      <ul className="hero-list" aria-label="الشخصيات">
        {CHARACTERS.map((def) => {
          const unlocked = isCharacterUnlocked(def, stars ?? 0);
          const selected = code === def.code;
          const name = heroName(def.code, shownGender);
          return (
            <li key={def.code}>
              <button
                type="button"
                data-code={def.code}
                className={`hero-option${selected ? " is-selected" : ""}${unlocked ? "" : " is-locked"}`}
                aria-pressed={selected}
                aria-label={unlocked ? name : `${name} — مقفلة`}
                onClick={() => {
                  if (!unlocked) {
                    setHint(
                      stars === null
                        ? "لحظة… نعدّ نجومك"
                        : `اجمع ${arabicCount(def.unlockStars, STAR_FORMS)} لتفتح «${name}» — معك ${stars} ⭐`,
                    );
                    return;
                  }
                  setHint(null);
                  setCode(def.code);
                  if (gender === null) {
                    setGender(def.code === "HERO_GIRL" ? "GIRL" : "BOY");
                  }
                }}
              >
                <span className="hero-face">
                  <img src={artUrl(heroArt(def.code, shownGender))} alt="" draggable={false} />
                  {unlocked ? null : <Art name="ui-lock" className="hero-lock" />}
                  {selected ? <Art name="ui-check" className="hero-check" /> : null}
                </span>
                <span className="hero-name">{name}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {error !== null ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      <button
        type="button"
        className="big-button confirm hero-save"
        disabled={gender === null || code === null || saving}
        onClick={save}
      >
        {saving ? "جارٍ الحفظ…" : "حفظ ومتابعة"}
        <Art name="ui-rocket" />
      </button>
    </Dialog>
  );
}
