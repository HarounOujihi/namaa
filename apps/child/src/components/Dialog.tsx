import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import type { ArtName } from "../art";
import { Art } from "./Art";

interface DialogProps {
  title: string;
  /** 3D picture before the title (the design's «🌟 …» heading). */
  icon?: ArtName;
  /** Wider card for rows of choices (the character picker). */
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function Dialog({ title, icon, wide = false, onClose, children }: DialogProps) {
  const dialogRef = useRef<HTMLElement | null>(null);

  // Escape closes. Focus moves into the card itself (not onto a control, so no
  // focus ring greets a child): keyboard users continue from inside the dialog
  // instead of behind the overlay.
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>): void => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  return (
    <div className="dialog-backdrop" onClick={handleBackdropClick}>
      <section
        ref={dialogRef}
        className={wide ? "dialog is-wide" : "dialog"}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
      >
        <header className="dialog-header">
          <h2 className="dialog-title">
            {icon !== undefined ? <Art name={icon} /> : null}
            {title}
          </h2>
          <button type="button" className="dialog-close" aria-label="إغلاق" onClick={onClose}>
            ✕
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
