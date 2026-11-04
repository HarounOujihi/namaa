/**
 * The single catalog of named sound moments ("sound events") in the platform.
 *
 * Every moment the app can play a sound for is listed here once. The API
 * creates an admin-managed slot for each entry, the admin uploads the audio
 * for a slot, and the child app plays a slot by its key. A slot with no
 * uploaded audio is silent (optionally speaking its Arabic fallback text,
 * which the admin controls per slot).
 *
 * Adding a new moment: add one entry here, fire it by key (an action handler
 * or a route's sound key), deploy — the slot then appears in the admin.
 */

export type SoundEventGroup = "navigation" | "feedback" | "rewards" | "system";

export interface SoundEventDef {
  /** Stable machine key fired from code and stored in the database. */
  key: string;
  group: SoundEventGroup;
  /** Admin-facing label (English). */
  label: string;
  /** Admin-facing "when does this play". */
  description: string;
  /** Initial Arabic TTS fallback text; the admin can change or clear it. */
  ttsDefault: string;
}

export const SOUND_EVENT_GROUPS: readonly { group: SoundEventGroup; label: string }[] = [
  { group: "navigation", label: "Navigation & pages" },
  { group: "feedback", label: "Answer feedback & progress" },
  { group: "rewards", label: "Rewards shop" },
  { group: "system", label: "System & screens" },
];

export const SOUND_EVENTS: readonly SoundEventDef[] = [
  // ── navigation ────────────────────────────────────────────────────────
  {
    key: "app.welcome",
    group: "navigation",
    label: "Welcome",
    description: "When a child's library opens after picking a profile",
    ttsDefault: "أهلًا بك! هيا نبدأ رحلة ممتعة",
  },
  {
    key: "child.picked",
    group: "navigation",
    label: "Child picked",
    description: "When a child card is tapped on the children page",
    ttsDefault: "أهلًا!",
  },
  {
    key: "nav.category",
    group: "navigation",
    label: "Category opened",
    description: "When a category page opens",
    ttsDefault: "اختر رحلتك",
  },
  {
    key: "nav.roadmap",
    group: "navigation",
    label: "Roadmap opened",
    description: "When a roadmap's journey map opens",
    ttsDefault: "هيا بنا!",
  },
  {
    key: "nav.stage",
    group: "navigation",
    label: "Stage opened",
    description: "When a stage's activity list opens",
    ttsDefault: "إلى المرحلة التالية!",
  },
  {
    key: "nav.activity",
    group: "navigation",
    label: "Activity opened",
    description: "When an activity opens",
    ttsDefault: "يلا نلعب!",
  },
  {
    key: "nav.back",
    group: "navigation",
    label: "Back",
    description: "When the back button is tapped",
    ttsDefault: "رجوعًا",
  },
  {
    key: "nav.locked",
    group: "navigation",
    label: "Locked stage tapped",
    description: "When a locked stage is tapped (with the gentle hint)",
    ttsDefault: "أكمل المرحلة السابقة أولًا",
  },
  {
    key: "nav.rewards",
    group: "navigation",
    label: "Rewards opened",
    description: "When the rewards screen opens",
    ttsDefault: "جوائزك تنتظرك!",
  },
  {
    key: "nav.next",
    group: "navigation",
    label: "Next",
    description: "When التالي is tapped after an activity",
    ttsDefault: "رائع! نكمل",
  },
  // ── feedback ──────────────────────────────────────────────────────────
  {
    key: "answer.correct",
    group: "feedback",
    label: "Correct answer",
    description: "On a correct answer, with the celebration",
    ttsDefault: "أحسنت! عمل رائع",
  },
  {
    key: "answer.retry",
    group: "feedback",
    label: "Try again",
    description: "Gently, when the answer was not correct",
    ttsDefault: "لنجرب مرة أخرى، أنت تستطيع",
  },
  {
    key: "stage.complete",
    group: "feedback",
    label: "Stage complete",
    description: "When every activity in a stage is completed",
    ttsDefault: "رائع! أكملت المرحلة كاملة",
  },
  {
    key: "badge.earned",
    group: "feedback",
    label: "Badge earned",
    description: "When a new badge is earned with an answer",
    ttsDefault: "وسام جديد!",
  },
  {
    key: "assessment.done",
    group: "feedback",
    label: "Diagnostic finished",
    description: "When the diagnostic assessment is completed",
    ttsDefault: "انتهيت! أحسنت",
  },
  // ── rewards ───────────────────────────────────────────────────────────
  {
    key: "shop.purchase",
    group: "rewards",
    label: "Shop purchase",
    description: "When a shop item is bought",
    ttsDefault: "هدية جديدة لك!",
  },
  {
    key: "shop.equip",
    group: "rewards",
    label: "Item equipped",
    description: "When an owned item is equipped on the owl",
    ttsDefault: "رائع! البومة ترتديه الآن",
  },
  // ── system ────────────────────────────────────────────────────────────
  {
    key: "system.goodnight",
    group: "system",
    label: "Screen-time goodnight",
    description: "On the goodnight screen when the daily limit is reached",
    ttsDefault: "انتهى وقت اللعب، تصبح على خير",
  },
  {
    key: "system.error",
    group: "system",
    label: "Something went wrong",
    description: "On gentle in-app error screens (never harsh)",
    ttsDefault: "حدث خطأ بسيط، حاول مرة أخرى",
  },
];

export type SoundEventKey = (typeof SOUND_EVENTS)[number]["key"];

export function isSoundEventKey(key: string): key is SoundEventKey {
  return SOUND_EVENTS.some((event) => event.key === key);
}

export function soundEventDef(key: string): SoundEventDef | undefined {
  return SOUND_EVENTS.find((event) => event.key === key);
}
