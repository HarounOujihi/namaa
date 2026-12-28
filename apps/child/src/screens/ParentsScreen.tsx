import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ApiError, listChildren } from "../api";
import { loadActiveChildId, persistActiveChildId } from "../auth";
import { useSignedIn } from "../auth-context";
import { AddChildDialog } from "../components/AddChildDialog";
import { Art } from "../components/Art";
import { Avatar } from "../components/Avatar";
import { EditChildDialog } from "../components/EditChildDialog";
import { HubNotice } from "../components/HubScreen";
import { InviteCodeDialog } from "../components/InviteCodeDialog";
import { PageHeader } from "../components/PageHeader";
import { ParentGate } from "../components/ParentGate";
import { RedeemInviteDialog } from "../components/RedeemInviteDialog";
import { backState, backToOf, useBack } from "../navigation";
import { CHILDREN_PATH, PARENTS_PATH, PLAY_PATH } from "../play-views";
import { playSoundEvent } from "../sound-player";
import type { Child } from "../types";
import "./parents.css";

type ParentsDialog =
  | { kind: "none" }
  | { kind: "add" }
  | { kind: "invite"; code: string }
  | { kind: "redeem" }
  | { kind: "edit"; child: Child };

function gatePassedOf(state: unknown): boolean {
  return typeof state === "object" && state !== null && "gatePassed" in state && state.gatePassed === true;
}

/**
 * `/parents`: the grown-ups' area behind «منطقة الوالدين». Opened through the
 * grown-up question (a direct visit asks it here); holds everything a child
 * should not reach by accident: the children's profiles, results, settings,
 * new children, specialist codes, switching child and signing out.
 */
export function ParentsScreen() {
  const { auth, expire: onAuthExpired, signOut } = useSignedIn();
  const navigate = useNavigate();
  const location = useLocation();
  const parent = backToOf(location) ?? CHILDREN_PATH;
  const back = useBack(parent);
  const [unlocked, setUnlocked] = useState(() => gatePassedOf(location.state));
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<ParentsDialog>({ kind: "none" });
  const isParent = auth.user.role === "PARENT";
  const activeChildId = loadActiveChildId();

  const refreshChildren = useCallback(async (): Promise<void> => {
    setLoading(true);
    setLoadError(null);
    try {
      setChildren(await listChildren(auth.accessToken));
      setLoading(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onAuthExpired();
        return;
      }
      setLoading(false);
      setLoadError(err instanceof ApiError ? err.message : "تعذر تحميل الأطفال، حاول مرة أخرى");
    }
  }, [auth.accessToken, onAuthExpired]);

  useEffect(() => {
    if (unlocked) {
      void refreshChildren();
    }
  }, [unlocked, refreshChildren]);

  if (!unlocked) {
    return (
      <main className="screen parents-screen">
        <PageHeader title="منطقة الوالدين" parent={parent} />
        <ParentGate onPass={() => setUnlocked(true)} onCancel={back} />
      </main>
    );
  }

  const play = (child: Child): void => {
    playSoundEvent("child.picked");
    persistActiveChildId(child.id);
    void navigate(PLAY_PATH, { state: backState(PARENTS_PATH) });
  };

  return (
    <main className="screen parents-screen">
      <PageHeader title="منطقة الوالدين" subtitle={auth.user.fullName} parent={parent} />

      <section className="card parents-section" aria-label="الأطفال">
        <h2 className="parents-title">
          <Art name="ui-shield" />
          الأطفال
        </h2>
        {loading ? <p className="status-text">جارٍ التحميل…</p> : null}
        {!loading && loadError !== null ? (
          <HubNotice art="ui-owl" text={loadError} action={{ label: "إعادة المحاولة", onClick: () => void refreshChildren() }} />
        ) : null}
        {!loading && loadError === null && children.length === 0 ? (
          <p className="status-text">لا يوجد أطفال بعد، أضف طفلًا للبدء.</p>
        ) : null}
        {!loading && loadError === null && children.length > 0 ? (
          <ul className="parents-children">
            {children.map((child) => (
              <li key={child.id} className={child.id === activeChildId ? "parents-child is-active" : "parents-child"}>
                <Avatar child={child} />
                <span className="parents-child-copy">
                  <span className="parents-child-name">{child.fullName}</span>
                  {child.gradeLevel !== null && child.gradeLevel !== "" ? (
                    <span className="parents-child-grade">{child.gradeLevel}</span>
                  ) : null}
                </span>
                <span className="parents-child-actions">
                  <button
                    type="button"
                    className="pill-button parents-action"
                    onClick={() =>
                      void navigate(`/children/${encodeURIComponent(child.id)}/results`, {
                        state: backState(PARENTS_PATH),
                      })
                    }
                  >
                    <Art name="ui-chart" />
                    النتائج
                  </button>
                  {isParent ? (
                    <button
                      type="button"
                      className="pill-button parents-action"
                      onClick={() => setDialog({ kind: "edit", child })}
                    >
                      <Art name="ui-gear" />
                      الإعدادات
                    </button>
                  ) : null}
                  <button type="button" className="big-button confirm parents-play" onClick={() => play(child)}>
                    العب
                  </button>
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        {isParent ? (
          <button type="button" className="big-button neutral parents-add" onClick={() => setDialog({ kind: "add" })}>
            ＋ إضافة طفل
          </button>
        ) : null}
      </section>

      <section className="card parents-section" aria-label="الحساب">
        <h2 className="parents-title">
          <Art name="ui-key" />
          الحساب
        </h2>
        <div className="parents-account">
          {isParent ? (
            <button type="button" className="pill-button parents-action" onClick={() => setDialog({ kind: "redeem" })}>
              <Art name="ui-key" />
              لديك رمز من مختص؟
            </button>
          ) : null}
          <button
            type="button"
            className="pill-button parents-action"
            onClick={() => void navigate(CHILDREN_PATH, { state: backState(PARENTS_PATH) })}
          >
            <Art name="ui-masks" />
            تبديل الطفل
          </button>
          <button
            type="button"
            className="pill-button parents-action"
            onClick={() => {
              signOut();
              void navigate("/");
            }}
          >
            <Art name="ui-door" />
            تسجيل الخروج
          </button>
        </div>
      </section>

      {dialog.kind === "add" ? (
        <AddChildDialog
          token={auth.accessToken}
          onAuthExpired={onAuthExpired}
          onCancel={() => setDialog({ kind: "none" })}
          onCreated={(result) => {
            setDialog(result.inviteCode === null ? { kind: "none" } : { kind: "invite", code: result.inviteCode });
            void refreshChildren();
          }}
        />
      ) : null}
      {dialog.kind === "invite" ? <InviteCodeDialog code={dialog.code} onClose={() => setDialog({ kind: "none" })} /> : null}
      {dialog.kind === "redeem" ? (
        <RedeemInviteDialog
          token={auth.accessToken}
          onAuthExpired={onAuthExpired}
          onCancel={() => setDialog({ kind: "none" })}
          onRedeemed={() => {
            setDialog({ kind: "none" });
            void refreshChildren();
          }}
        />
      ) : null}
      {dialog.kind === "edit" ? (
        <EditChildDialog
          token={auth.accessToken}
          child={dialog.child}
          onAuthExpired={onAuthExpired}
          onCancel={() => setDialog({ kind: "none" })}
          onSaved={() => {
            setDialog({ kind: "none" });
            void refreshChildren();
          }}
        />
      ) : null}
    </main>
  );
}
