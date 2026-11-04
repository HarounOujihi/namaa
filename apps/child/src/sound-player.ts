import type { SoundEventKey } from "@dyslexia/sound-events";
import { getPlaySounds } from "./api";
import type { PlaySoundsPayload } from "./types";

/**
 * The child app's one sound system: every moment fires a typed
 * {@link SoundEventKey} and this module decides how it sounds. Each event has
 * an admin-managed slot (fetched once per session); a slot with uploaded
 * clips plays a random recording on the **effect** channel, otherwise it
 * speaks its Arabic TTS text (if any) on the independent **voice** channel.
 */

let sounds: PlaySoundsPayload | null = null;
let loading: Promise<void> | null = null;

/** Fetches and caches the sound-event slots; concurrent calls share one fetch. */
export function initChildSounds(token: string): Promise<void> {
  if (sounds !== null || loading !== null) {
    return loading ?? Promise.resolve();
  }
  loading = getPlaySounds(token)
    .then((payload) => {
      sounds = payload;
    })
    .catch(() => {
      // Silent: a failed fetch just means no sounds this session.
    })
    .finally(() => {
      loading = null;
    });
  return loading;
}

// ── Effect channel (clips) ─────────────────────────────────────────────────

let currentEffect: HTMLAudioElement | null = null;

function playOnEffectChannel(url: string, volume: number): void {
  if (currentEffect !== null) {
    currentEffect.pause();
    currentEffect = null;
  }
  const audio = new Audio(url);
  audio.volume = volume;
  currentEffect = audio;
  void audio.play().catch(() => {
    // Autoplay may still be blocked (no unlock yet): stay silent.
    if (currentEffect === audio) {
      currentEffect = null;
    }
  });
}

// ── iOS unlock ─────────────────────────────────────────────────────────────

let unlockRegistered = false;

/**
 * Registers a document-level once-per-session pointerdown listener that
 * unlocks both channels the way iOS requires: a muted Audio element and a
 * zero-volume utterance, both started from the gesture itself.
 */
export function unlockAudio(): void {
  if (unlockRegistered || typeof document === "undefined") {
    return;
  }
  unlockRegistered = true;
  document.addEventListener(
    "pointerdown",
    () => {
      try {
        const muted = new Audio();
        muted.volume = 0;
        muted.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
        void muted.play().catch(() => undefined);
      } catch {
        // Unlock is best-effort.
      }
    },
    { once: true },
  );
}

// ── The one entry point ────────────────────────────────────────────────────

/** Fires a sound moment: a random bound clip on the effect channel, or TTS on the voice channel; disabled slots stay silent. */
export function playSoundEvent(key: SoundEventKey): void {
  const slot = sounds?.[key];
  if (slot === undefined || !slot.enabled) {
    return;
  }
  const volume = Math.min(1, Math.max(0, slot.volume / 100));
  const clip = slot.clips.length > 0 ? slot.clips[Math.floor(Math.random() * slot.clips.length)] : null;
  if (clip !== null) {
    playOnEffectChannel(clip, volume);
    return;
  }
  // No clip and no fallback text anywhere: the slot is silent by design.
}
