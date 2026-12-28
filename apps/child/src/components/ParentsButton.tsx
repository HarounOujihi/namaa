import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { pathOf } from "../navigation";
import { PARENTS_PATH } from "../play-views";
import { Art } from "./Art";
import { ParentGate } from "./ParentGate";

/** Navigation state of the parents' area: where it was opened from, and that the grown-up question was passed. */
export interface ParentsState {
  backTo: string;
  gatePassed: true;
}

/** «منطقة الوالدين»: asks the grown-up question, then opens the parents' area (back returns here). */
export function ParentsButton() {
  const [asking, setAsking] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  return (
    <>
      <button
        type="button"
        className="pill-button parents-button"
        aria-label="منطقة الوالدين"
        onClick={() => setAsking(true)}
      >
        <Art name="ui-shield" />
        <span className="parents-label">منطقة الوالدين</span>
      </button>
      {asking ? (
        <ParentGate
          onCancel={() => setAsking(false)}
          onPass={() => {
            setAsking(false);
            const state: ParentsState = { backTo: pathOf(location), gatePassed: true };
            void navigate(PARENTS_PATH, { state });
          }}
        />
      ) : null}
    </>
  );
}
