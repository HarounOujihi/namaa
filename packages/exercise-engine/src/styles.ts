import type { CSSProperties } from "react";

/**
 * Inline-style theme (no CSS framework, no external stylesheet): the engine
 * renders fully self-contained — white cards on soft blue-grey lines, navy
 * ink, blue accents and a green confirm, matching the Rafik child app and
 * looking the same inside the admin preview.
 *
 * Reading content (prompts, letters, words, tiles) uses the host's
 * `--exercise-font` (Noto Naskh Arabic in the child app) and falls back to
 * the inherited font elsewhere. Values stay plain (no clamp/min/logical
 * properties): inline styles are not lowered for old browsers.
 */
export const COLORS = {
  ink: "#1f2a44",
  inkSoft: "#55617d",
  card: "#ffffff",
  surface: "#f3f6fc",
  border: "#dfe6f2",
  blue: "#1b9ae0",
  blueDeep: "#0c76ba",
  blueSoft: "#e1f2fd",
  blueLine: "#a9d8f6",
  green: "#17c48f",
  greenDeep: "#0c9d70",
} as const;

const READ_FONT = "var(--exercise-font, inherit)";
const BLUE_GRADIENT = `linear-gradient(180deg, #39b6f2 0%, ${COLORS.blueDeep} 100%)`;
const GREEN_GRADIENT = `linear-gradient(180deg, #2bd69e 0%, ${COLORS.greenDeep} 100%)`;
/** A soft "3D" lip under white tiles plus a blue-tinted float shadow. */
const TILE_SHADOW = `0 5px 0 ${COLORS.border}, 0 10px 20px rgba(41, 64, 135, 0.1)`;

export const playerRoot: CSSProperties = {
  direction: "rtl",
  display: "flex",
  flexDirection: "column",
  alignItems: "stretch",
  gap: 18,
  width: "100%",
  fontFamily: "inherit",
  color: COLORS.ink,
};

export const stack: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 18,
  width: "100%",
};

export const card: CSSProperties = {
  background: COLORS.card,
  border: `2px solid ${COLORS.border}`,
  borderRadius: 26,
  padding: "18px 16px",
  boxShadow: "0 8px 20px rgba(41, 64, 135, 0.08)",
};

export const promptCard: CSSProperties = {
  ...card,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 14,
};

export const promptText: CSSProperties = {
  margin: 0,
  fontFamily: READ_FONT,
  fontSize: "2rem",
  fontWeight: 700,
  lineHeight: 1.9,
  textAlign: "center",
  color: COLORS.ink,
  overflowWrap: "anywhere",
  whiteSpace: "pre-wrap",
};

export const instructionText: CSSProperties = {
  margin: 0,
  fontSize: "1.2rem",
  fontWeight: 700,
  lineHeight: 1.6,
  color: COLORS.inkSoft,
  textAlign: "center",
};

export const optionGrid: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(96px, 1fr))",
  gap: 14,
  width: "100%",
};

export const optionButton: CSSProperties = {
  minHeight: 96,
  padding: "12px 12px",
  borderRadius: 24,
  background: COLORS.card,
  border: `2px solid ${COLORS.border}`,
  boxShadow: TILE_SHADOW,
  color: COLORS.ink,
  fontFamily: READ_FONT,
  fontSize: "2.6rem",
  fontWeight: 700,
  lineHeight: 1.5,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  cursor: "pointer",
};

export const optionButtonDisabled: CSSProperties = {
  ...optionButton,
  opacity: 0.55,
  boxShadow: "none",
  cursor: "default",
};

export const optionImage: CSSProperties = {
  width: "100%",
  height: 110,
  objectFit: "contain",
  borderRadius: 16,
};

export const promptImage: CSSProperties = {
  maxWidth: "100%",
  maxHeight: 180,
  objectFit: "contain",
  borderRadius: 18,
};

export const playButton: CSSProperties = {
  flexShrink: 0,
  width: 84,
  height: 84,
  borderRadius: "50%",
  background: BLUE_GRADIENT,
  border: "4px solid #ffffff",
  boxShadow: "0 10px 22px rgba(12, 118, 186, 0.35)",
  color: "#ffffff",
  fontFamily: "inherit",
  fontSize: "2.2rem",
  lineHeight: 1,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
};

/** Confirm (تحقق, استمع للترتيب): the green pill of the app's forms. */
export const primaryButton: CSSProperties = {
  minHeight: 64,
  padding: "10px 34px",
  borderRadius: 999,
  background: GREEN_GRADIENT,
  border: "none",
  color: "#ffffff",
  fontFamily: "inherit",
  fontSize: "1.4rem",
  fontWeight: 800,
  lineHeight: 1.2,
  cursor: "pointer",
  boxShadow: "0 6px 0 #087a56, 0 12px 22px rgba(12, 157, 112, 0.26)",
};

export const primaryButtonDisabled: CSSProperties = {
  ...primaryButton,
  opacity: 0.45,
  cursor: "default",
  boxShadow: "none",
};

/** Answer choices made of interface words (متشابهان, البداية…): blue pills. */
export const secondaryButton: CSSProperties = {
  ...primaryButton,
  background: BLUE_GRADIENT,
  boxShadow: "0 6px 0 #0a5d93, 0 12px 22px rgba(12, 118, 186, 0.25)",
};

export const secondaryButtonDisabled: CSSProperties = {
  ...secondaryButton,
  opacity: 0.45,
  cursor: "default",
  boxShadow: "none",
};

export const answerRow: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: 14,
  width: "100%",
};

export const phonemeChip: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  minWidth: 84,
  minHeight: 84,
  padding: "0 22px",
  borderRadius: 24,
  background: COLORS.blueSoft,
  border: `2px solid ${COLORS.blueLine}`,
  color: COLORS.blueDeep,
  fontFamily: READ_FONT,
  fontSize: "2.8rem",
  fontWeight: 700,
  lineHeight: 1.4,
};

export const sequenceGrid: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(96px, 1fr))",
  gap: 14,
  width: "100%",
};

export const sequenceCard: CSSProperties = {
  position: "relative",
  minHeight: 104,
  padding: "12px 8px",
  borderRadius: 24,
  background: COLORS.card,
  border: `2px solid ${COLORS.border}`,
  boxShadow: TILE_SHADOW,
  color: COLORS.ink,
  fontFamily: READ_FONT,
  fontSize: "2.1rem",
  fontWeight: 700,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  cursor: "pointer",
};

/** Face-down recall card: a blue card back, flipped to white once placed. */
export const sequenceCardFaceDown: CSSProperties = {
  ...sequenceCard,
  background: BLUE_GRADIENT,
  border: "2px solid #ffffff",
  boxShadow: "0 5px 0 #0a5d93, 0 10px 20px rgba(12, 118, 186, 0.25)",
  color: "#ffffff",
};

export const sequenceCardSelected: CSSProperties = {
  ...sequenceCard,
  background: COLORS.blueSoft,
  borderColor: COLORS.blue,
  boxShadow: `0 5px 0 ${COLORS.blueLine}`,
};

export const sequenceCardText: CSSProperties = {
  lineHeight: 1.6,
  overflowWrap: "anywhere",
};

export const sequenceCardBack: CSSProperties = {
  fontSize: "2.2rem",
  fontWeight: 800,
  opacity: 0.9,
};

/** Order number on a card; the player is always RTL, so the start is the right. */
export const positionBadge: CSSProperties = {
  position: "absolute",
  top: -12,
  right: -10,
  width: 38,
  height: 38,
  borderRadius: "50%",
  background: BLUE_GRADIENT,
  border: "3px solid #ffffff",
  boxShadow: "0 4px 10px rgba(12, 118, 186, 0.3)",
  color: "#ffffff",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  // the card around it reads in --exercise-font; the number is interface text
  fontFamily: "var(--font-ui, inherit)",
  fontSize: "1.1rem",
  fontWeight: 800,
  lineHeight: 1,
};

export const pairRow: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: 14,
  width: "100%",
};

export const wordCard: CSSProperties = {
  ...card,
  flex: "1 1 140px",
  minWidth: 0,
  padding: "16px 12px",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 10,
};

export const wordText: CSSProperties = {
  margin: 0,
  fontFamily: READ_FONT,
  fontSize: "2.1rem",
  fontWeight: 700,
  lineHeight: 1.7,
};

export const slotsRow: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "center",
  gap: 12,
  width: "100%",
};

export const slotTile: CSSProperties = {
  minHeight: 84,
  minWidth: 80,
  padding: "8px 16px",
  borderRadius: 22,
  background: COLORS.surface,
  border: `2px dashed ${COLORS.blueLine}`,
  color: COLORS.ink,
  fontFamily: READ_FONT,
  fontSize: "2.3rem",
  fontWeight: 700,
  lineHeight: 1.5,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

export const slotTileFilled: CSSProperties = {
  ...slotTile,
  background: COLORS.blueSoft,
  border: `2px solid ${COLORS.blue}`,
  cursor: "pointer",
};

export const poolGrid: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(84px, 1fr))",
  gap: 12,
  width: "100%",
};

export const poolTile: CSSProperties = {
  ...slotTile,
  background: COLORS.card,
  border: `2px solid ${COLORS.border}`,
  boxShadow: TILE_SHADOW,
  cursor: "pointer",
};

export const poolTileLocked: CSSProperties = {
  ...poolTile,
  opacity: 0.55,
  boxShadow: "none",
  cursor: "default",
};

export const poolTileUsed: CSSProperties = {
  ...poolTile,
  opacity: 0.3,
  borderStyle: "dashed",
  boxShadow: "none",
  cursor: "default",
};
