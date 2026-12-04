"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { AdminQueueResponseSchema, type AdminQueueResponse } from "@/src/contracts/api";
import { apiFetch, postJson } from "./lib/api";
import { readStorage, writeStorage } from "./lib/hooks";
import { Scene } from "./Scene";

const TOKEN_KEY = "trench.admin.token";
const OkSchema = z.object({ ok: z.boolean() });

type Item = AdminQueueResponse["items"][number];

/** Admin review queue: low-confidence verdicts waiting for a human. */
export function AdminReview() {
  const [token, setToken] = useState("");
  const [draft, setDraft] = useState("");
  const [data, setData] = useState<AdminQueueResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (t: string) => {
    if (!t) return;
    setLoading(true);
    const r = await apiFetch("/api/admin/review", AdminQueueResponseSchema, { headers: { authorization: `Bearer ${t}` } });
    setLoading(false);
    if (r.ok) {
      setData(r.data);
      setErr(null);
    } else {
      setData(null);
      setErr(r.status === 401 ? "Wrong token." : r.error);
    }
  }, []);

  useEffect(() => {
    const t = readStorage("session", TOKEN_KEY);
    if (t) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore the session token once
      setToken(t);
      void load(t);
    }
  }, [load]);

  const act = async (item: Item, action: "approve" | "merge" | "reject", canonicalId?: string) => {
    const r = await postJson(
      "/api/admin/review",
      OkSchema,
      { verdictId: item.verdictId, action, ...(canonicalId ? { canonicalId } : {}) },
      { authorization: `Bearer ${token}` },
    );
    if (!r.ok) {
      setErr(r.error);
      return;
    }
    setData((d) => (d ? { ...d, items: d.items.filter((i) => i.verdictId !== item.verdictId) } : d));
  };

  return (
    <Scene depthM={8000}>
      <main className="mx-auto w-full max-w-[1100px] px-4 pt-10 pb-16 sm:px-8">
        <h1 className="font-display text-3xl font-bold text-ink">Review queue</h1>
        <form
          className="mt-6 flex flex-wrap items-center gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const t = draft.trim();
            setToken(t);
            writeStorage("session", TOKEN_KEY, t || null);
            void load(t);
          }}
        >
          <label htmlFor="admin-token" className="text-sm text-ink-dim">
            Admin token
          </label>
          <input
            id="admin-token"
            type="password"
            autoComplete="off"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={token ? "saved for this tab" : ""}
            className="min-w-0 flex-1 rounded-lg border border-ink-dim/30 bg-black/30 px-3 py-2 font-mono text-ink"
          />
          <button type="submit" className="rounded-lg bg-cyan px-4 py-2 font-semibold text-[#03201d]">
            Load
          </button>
          {token ? (
            <button
              type="button"
              onClick={() => {
                setToken("");
                setData(null);
                writeStorage("session", TOKEN_KEY, null);
              }}
              className="rounded-lg px-3 py-2 text-ink-dim hover:text-ink"
            >
              Forget
            </button>
          ) : null}
        </form>
        {err ? (
          <p role="alert" className="mt-4 text-coral">
            {err}
          </p>
        ) : null}
        {loading ? <p className="mt-4 text-ink-dim">Loading…</p> : null}

        {data ? (
          <>
            <h2 className="mt-10 font-display text-xl font-semibold text-ink">Pending ({data.items.length})</h2>
            {data.items.length === 0 ? <p className="mt-3 text-ink-dim">Inbox zero. Go outside.</p> : null}
            <ul className="mt-4 grid gap-4">
              {data.items.map((it) => (
                <QueueItem key={it.verdictId} item={it} onAct={act} />
              ))}
            </ul>

            <h2 className="mt-12 font-display text-xl font-semibold text-ink">Frequent invalid answers</h2>
            {data.frequentInvalid.length === 0 ? (
              <p className="mt-3 text-ink-dim">Nothing repeated.</p>
            ) : (
              <table className="mt-4 w-full text-left text-sm">
                <thead className="text-ink-dim">
                  <tr>
                    <th className="py-2 pr-4 font-normal">Prompt</th>
                    <th className="py-2 pr-4 font-normal">Typed</th>
                    <th className="py-2 text-right font-normal">Count</th>
                  </tr>
                </thead>
                <tbody>
                  {data.frequentInvalid.map((f, i) => (
                    <tr key={`${f.promptId}-${f.raw}-${i}`} className="border-t border-ink-dim/15">
                      <td className="py-2 pr-4 text-ink-dim">{f.promptText}</td>
                      <td className="py-2 pr-4 font-mono text-ink">{f.raw}</td>
                      <td className="py-2 text-right font-mono text-ink">{f.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        ) : null}
      </main>
    </Scene>
  );
}

function QueueItem({ item, onAct }: { item: Item; onAct: (i: Item, a: "approve" | "merge" | "reject", c?: string) => Promise<void> }) {
  const [canon, setCanon] = useState(item.canonicals[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const run = async (a: "approve" | "merge" | "reject", c?: string) => {
    setBusy(true);
    await onAct(item, a, c);
    setBusy(false);
  };
  return (
    <li className="rounded-2xl border border-[#2b3160]/80 bg-[#0a0d22]/80 p-5">
      <p className="text-sm text-ink-dim">
        {item.promptText} <span className="font-mono text-xs">({item.promptId})</span>
      </p>
      <p className="mt-1 font-mono text-xl text-ink">{item.raw}</p>
      <p className="mt-1 text-sm text-ink-dim">
        LLM: <span className="text-ink">{item.verdict}</span> · confidence {item.confidence.toFixed(2)} · {item.reason}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button disabled={busy} type="button" onClick={() => void run("approve")} className="rounded-lg bg-cyan px-3 py-1.5 text-sm font-semibold text-[#03201d] disabled:opacity-50">
          Approve as new
        </button>
        <span className="flex items-center gap-2">
          <label className="sr-only" htmlFor={`merge-${item.verdictId}`}>
            Merge into
          </label>
          <select
            id={`merge-${item.verdictId}`}
            value={canon}
            onChange={(e) => setCanon(e.target.value)}
            className="max-w-56 rounded-lg border border-ink-dim/30 bg-[#0a0d22] px-2 py-1.5 text-sm text-ink"
          >
            {item.canonicals.map((c) => (
              <option key={c.id} value={c.id}>
                {c.display}
              </option>
            ))}
          </select>
          <button
            disabled={busy || !canon}
            type="button"
            onClick={() => void run("merge", canon)}
            className="rounded-lg border border-cyan/60 px-3 py-1.5 text-sm text-cyan disabled:opacity-50"
          >
            Merge into
          </button>
        </span>
        <button disabled={busy} type="button" onClick={() => void run("reject")} className="rounded-lg border border-coral/60 px-3 py-1.5 text-sm text-coral disabled:opacity-50">
          Reject
        </button>
      </div>
    </li>
  );
}
