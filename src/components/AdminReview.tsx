"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { AdminQueueResponseSchema, type AdminQueueResponse } from "@/src/contracts/api";
import { apiFetch, postJson } from "./lib/api";
import { readStorage, writeStorage } from "./lib/hooks";
import { Scene } from "./Scene";

const TOKEN_KEY = "baremetal.admin.token";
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
    <Scene depth={8000} hideBug>
      <main className="plate mx-auto my-6 w-full max-w-[1100px] p-6">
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
          <label htmlFor="admin-token" className="text-sm text-ink-2">
            Admin token
          </label>
          <input
            id="admin-token"
            type="password"
            autoComplete="off"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={token ? "saved for this tab" : ""}
            className="min-w-0 flex-1 inset px-4 py-3"
          />
          <button type="submit" className="btn btn-sm">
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
              className="btn btn-sm"
            >
              Forget
            </button>
          ) : null}
        </form>
        {err ? (
          <p role="alert" className="mt-4 text-red">
            {err}
          </p>
        ) : null}
        {loading ? <p className="mt-4 text-ink-2">Loading…</p> : null}

        {data ? (
          <>
            <h2 className="mt-10 font-display text-xl text-ink">Pending ({data.items.length})</h2>
            {data.items.length === 0 ? <p className="mt-3 text-ink-2">Nothing to review.</p> : null}
            <ul className="mt-4 grid gap-4">
              {data.items.map((it) => (
                <QueueItem key={it.verdictId} item={it} onAct={act} />
              ))}
            </ul>

            <h2 className="mt-12 font-display text-xl text-ink">Frequent invalid answers</h2>
            {data.frequentInvalid.length === 0 ? (
              <p className="mt-3 text-ink-2">Nothing repeated.</p>
            ) : (
              <table className="mt-4 w-full text-left text-sm">
                <thead className="text-ink-2">
                  <tr>
                    <th className="py-2 pr-4 font-normal">Prompt</th>
                    <th className="py-2 pr-4 font-normal">Typed</th>
                    <th className="py-2 text-right font-normal">Count</th>
                  </tr>
                </thead>
                <tbody>
                  {data.frequentInvalid.map((f, i) => (
                    <tr key={`${f.promptId}-${f.raw}-${i}`} className="border-t border-plate-lo">
                      <td className="py-2 pr-4 text-ink-2">{f.promptText}</td>
                      <td className="py-2 pr-4 text-ink">{f.raw}</td>
                      <td className="py-2 text-right text-ink">{f.count}</td>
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
    <li className="border-t-[3px] border-plate-lo py-5">
      <p className="text-sm text-ink-2">
        {item.promptText} <span className="text-xs">({item.promptId})</span>
      </p>
      <p className="mt-1 text-xl text-ink">{item.raw}</p>
      <p className="mt-1 text-sm text-ink-2">
        LLM: <span className="text-ink">{item.verdict}</span> · confidence {item.confidence.toFixed(2)} · {item.reason}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button disabled={busy} type="button" onClick={() => void run("approve")} className="btn btn-sm">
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
            className="max-w-56 inset px-3 py-2"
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
            className="btn btn-sm"
          >
            Merge into
          </button>
        </span>
        <button disabled={busy} type="button" onClick={() => void run("reject")} className="btn btn-sm">
          Reject
        </button>
      </div>
    </li>
  );
}
