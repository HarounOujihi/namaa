import { useState } from "react";
import type { FormEvent } from "react";
import { Dialog } from "./Dialog";
import "./parent-gate.css";

interface Question {
  a: number;
  b: number;
}

/** Two factors from 3 to 9: easy for a grown-up, not for a five-year-old. */
function newQuestion(): Question {
  return { a: 3 + Math.floor(Math.random() * 7), b: 3 + Math.floor(Math.random() * 7) };
}

interface ParentGateProps {
  onPass: () => void;
  onCancel: () => void;
}

/** "Grown-ups only": a small multiplication before the parents' area opens. A miss just asks another one. */
export function ParentGate({ onPass, onCancel }: ParentGateProps) {
  const [question, setQuestion] = useState<Question>(newQuestion);
  const [answer, setAnswer] = useState("");
  const [missed, setMissed] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (Number.parseInt(answer.trim(), 10) === question.a * question.b) {
      onPass();
      return;
    }
    setMissed(true);
    setAnswer("");
    setQuestion(newQuestion());
  };

  return (
    <Dialog title="للكبار فقط" icon="ui-shield" onClose={onCancel}>
      <form className="form parent-gate" onSubmit={handleSubmit}>
        <p className="dialog-text">أجب عن السؤال لتدخل منطقة الوالدين</p>
        <label className="parent-gate-row">
          <span className="parent-gate-question" dir="ltr" aria-hidden="true">
            {question.a} × {question.b} =
          </span>
          <input
            className="parent-gate-input"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            dir="ltr"
            autoComplete="off"
            maxLength={3}
            aria-label={`كم يساوي ${question.a} × ${question.b}؟`}
            value={answer}
            onChange={(event) => setAnswer(event.target.value.replace(/[^0-9]/g, ""))}
            required
          />
        </label>
        {missed ? (
          <p className="parent-gate-note" role="status">
            ليست الإجابة الصحيحة، جرّب هذا السؤال
          </p>
        ) : null}
        <div className="dialog-actions">
          <button type="submit" className="big-button confirm">
            دخول
          </button>
          <button type="button" className="big-button neutral" onClick={onCancel}>
            إلغاء
          </button>
        </div>
      </form>
    </Dialog>
  );
}
