/**
 * Sound playback: audio assets only. A source with no resolvable audio is
 * silent by design — there is no text-to-speech fallback. Sequences play
 * their audio steps back to back and skip silent steps.
 */

export interface SoundSource {
  audioUrl?: string;
}

let currentAudio: HTMLAudioElement | null = null;
let sequenceToken = 0;

/** Stop any playing audio. */
export function stopSound(): void {
  sequenceToken += 1;
  if (currentAudio !== null) {
    try {
      currentAudio.pause();
    } catch {
      // Already torn down; nothing to stop.
    }
    currentAudio = null;
  }
}

/** Play one sound; a source without audio stays silent. */
export function playSound(source: SoundSource): void {
  stopSound();
  if (source.audioUrl !== undefined) {
    const audio = tryAudioElement(source.audioUrl);
    if (audio !== null) {
      currentAudio = audio;
      audio.play().catch(() => undefined);
    }
  }
}

/**
 * Play the sources' audio strictly in order, chaining through `ended`.
 * Sources without audio advance immediately, so a sequence never stalls.
 */
export function playSoundSequence(sources: readonly SoundSource[]): void {
  stopSound();
  const token = sequenceToken;
  const step = (index: number): void => {
    if (token !== sequenceToken || index >= sources.length) {
      return;
    }
    const source = sources[index];
    const advance = (): void => step(index + 1);
    if (source.audioUrl === undefined) {
      advance();
      return;
    }
    const audio = tryAudioElement(source.audioUrl);
    if (audio === null) {
      advance();
      return;
    }
    currentAudio = audio;
    audio.onended = advance;
    audio.onerror = advance;
    audio.play().catch(advance);
  };
  step(0);
}

function tryAudioElement(url: string): HTMLAudioElement | null {
  try {
    return new Audio(url);
  } catch {
    return null;
  }
}
