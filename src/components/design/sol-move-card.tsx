"use client";

/**
 * Deals Sol put up to move to another stage (domain/design/sol-moves.ts; 4 Dec 2026, Martin: "he needs to be able to
 * complete requests like this"): how many, which, and the rule they were found by; nothing moves until the person who
 * asked presses Move, and once moved the card can put them back.
 */
import { useEffect, useState } from "react";
import { ArrowRightLeft } from "lucide-react";
import type { MoveView } from "@/lib/domain/design/sol-moves";
import { ask } from "@/lib/services/crm";

const BTN = "rounded-full px-3 py-1.5 text-[12.5px] font-medium transition disabled:opacity-50";
const MAIN = `${BTN} bg-primary text-primary-ink hover:brightness-110`;
const QUIET = `${BTN} ring-1 ring-line text-ink hover:bg-surface-2`;

type Got = Awaited<ReturnType<typeof ask<{ move: MoveView; mine: boolean }>>>;
const load = (id: string): Promise<Got> => ask(`/api/design/sol-moves/${id}`);
const act = (id: string, what: "move" | "undo" | "drop"): Promise<Got> =>
  ask(`/api/design/sol-moves/${id}`, { method: "POST", body: { do: what } });

const n = (x: number) => x.toLocaleString("en-AU");

export function SolMoveCard({ id }: { id: string }) {
  const [m, setM] = useState<MoveView | null>(null);
  const [mine, setMine] = useState(false);
  const [gone, setGone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void load(id).then((got) => {
      if (!live) return;
      if (!got.ok) return setGone(true);
      setM(got.move);
      setMine(got.mine);
    });
    return () => {
      live = false;
    };
  }, [id]);

  if (gone || !m) return null;

  const run = async (what: "move" | "undo" | "drop") => {
    setBusy(true);
    setProblem(null);
    const got = await act(id, what);
    setBusy(false);
    if (!got.ok) return setProblem(got.message);
    setM(got.move);
    // The pipeline and the deals' pages read again.
    window.dispatchEvent(new Event("renuabl:deals-changed"));
  };

  const more = m.count - m.names.length;
  return (
    <div className="mt-2 max-w-sm rounded-xl bg-surface-2 p-3 text-[13px] text-ink ring-1 ring-line">
      <p className="flex items-center gap-2 font-semibold">
        <ArrowRightLeft className="size-4 text-sun-line" aria-hidden />
        {m.state === "moved"
          ? `${n(m.moved)} ${m.moved === 1 ? "deal" : "deals"} moved to ${m.toLabel}`
          : m.state === "undone"
            ? `Put back where they were`
            : m.state === "dropped"
              ? `Left as they were`
              : `Move ${n(m.count)} ${m.count === 1 ? "deal" : "deals"} to ${m.toLabel}?`}
      </p>
      <p className="mt-1 text-[12px] text-muted">{m.why || m.rule}</p>
      {m.why && m.why !== m.rule && <p className="text-[12px] text-muted">{m.rule}</p>}
      {m.count > 0 && (
        <p className="mt-2 text-[12.5px] text-ink-2">
          {m.names.join(", ")}
          {more > 0 ? `, and ${n(more)} more` : ""}
        </p>
      )}
      {m.count === 0 && <p className="mt-2 text-[12.5px] text-ink-2">No deals match.</p>}
      {problem && <p className="mt-2 text-[12px] text-danger">{problem}</p>}
      {mine && m.state === "asked" && m.count > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={MAIN} disabled={busy} onClick={() => void run("move")}>
            {busy ? "Moving…" : `Move ${n(m.count)} to ${m.toLabel}`}
          </button>
          <button type="button" className={QUIET} disabled={busy} onClick={() => void run("drop")}>
            Not now
          </button>
        </div>
      )}
      {mine && m.state === "moved" && m.moved > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={QUIET} disabled={busy} onClick={() => void run("undo")}>
            {busy ? "Putting them back…" : "Put them back"}
          </button>
        </div>
      )}
      {!mine && m.state === "asked" && <p className="mt-2 text-[12px] text-muted">Only the person who asked Sol can move them.</p>}
    </div>
  );
}
