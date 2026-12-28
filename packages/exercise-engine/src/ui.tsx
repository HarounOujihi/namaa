import type { ReactNode } from "react";
import type { PromptSpec } from "@dyslexia/exercise-core";
import { playSound } from "./audio.js";
import {
  COLORS,
  instructionText,
  optionButton,
  optionButtonDisabled,
  optionImage,
  playButton,
  promptCard,
  promptImage,
  promptText,
} from "./styles.js";
import { assetUrl } from "./utils.js";

/**
 * Big round play-sound control for an audio asset. There is no text-to-speech:
 * without a resolvable audio asset there is no sound button at all.
 */
export function PlaySoundButton({
  audioUrl,
  label = "تشغيل الصوت",
  size = 84,
}: {
  audioUrl?: string;
  label?: string;
  size?: number;
}) {
  if (audioUrl === undefined) {
    return null;
  }
  return (
    <button
      type="button"
      aria-label={label}
      style={{ ...playButton, width: size, height: size, fontSize: Math.round(size / 2.6) }}
      onClick={() => playSound({ audioUrl })}
    >
      🔊
    </button>
  );
}

/**
 * Uniform prompt rendering: the picture when present, the text, and a sound
 * button only when the prompt carries a resolvable audio asset (no TTS).
 */
export function PromptView({
  prompt,
  assetUrls,
}: {
  prompt: PromptSpec | undefined;
  assetUrls: Record<string, string> | undefined;
}) {
  const imageUrl = assetUrl(assetUrls, prompt?.imageAssetId);
  const audioUrl = assetUrl(assetUrls, prompt?.audioAssetId);
  const text = prompt?.text;

  const hasText = text !== undefined && text.length > 0;
  if (imageUrl === undefined && audioUrl === undefined && !hasText) {
    return null;
  }
  return (
    <div style={promptCard}>
      {imageUrl !== undefined ? <img src={imageUrl} alt="" style={promptImage} /> : null}
      {hasText ? <p style={promptText}>{text}</p> : null}
      <PlaySoundButton audioUrl={audioUrl} />
    </div>
  );
}

/** One big answer option: picture when resolvable, otherwise the text. */
export function OptionButton({
  option,
  assetUrls,
  disabled,
  onTap,
  children,
}: {
  option: { id: string; text?: string; imageAssetId?: string };
  assetUrls: Record<string, string> | undefined;
  disabled: boolean;
  onTap: (optionId: string) => void;
  children?: ReactNode;
}) {
  const imageUrl = assetUrl(assetUrls, option.imageAssetId);
  return (
    <button
      type="button"
      style={disabled ? optionButtonDisabled : optionButton}
      disabled={disabled}
      onClick={() => {
        if (!disabled) {
          onTap(option.id);
        }
      }}
    >
      {imageUrl !== undefined ? <img src={imageUrl} alt="" style={optionImage} /> : null}
      {imageUrl === undefined ? <span>{option.text !== undefined && option.text.length > 0 ? option.text : "؟"}</span> : null}
      {children}
    </button>
  );
}

export function InstructionText({ children }: { children: ReactNode }) {
  return <p style={instructionText}>{children}</p>;
}

/** Friendly fallback for unknown type codes / unusable configurations — never a crash. */
export function UnavailableCard() {
  return (
    <div style={{ ...promptCard, padding: "34px 20px" }}>
      <span style={{ fontSize: "3rem" }} aria-hidden>
        🧩
      </span>
      <p style={{ ...instructionText, fontSize: "1.4rem", color: COLORS.ink }}>هذا النوع من الأنشطة غير متاح بعد</p>
    </div>
  );
}
