import { usePlay } from "../screens/PlayLayout";
import { Art } from "./Art";

/** The child's coin balance as a white pill (deeper screens' header end). */
export function CoinChip() {
  const { rewards } = usePlay();
  const balance = rewards?.balance ?? null;
  return (
    <span className="pill-button coin-chip" role="img" aria-label={balance === null ? "نقاطي" : `نقاطي: ${balance}`}>
      <Art name="ui-coin" />
      <span aria-hidden="true">{balance ?? "…"}</span>
    </span>
  );
}
