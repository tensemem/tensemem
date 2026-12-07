"use client";

import { useState } from "react";
import { api, type ContextResult, type Freshness, type SearchHit } from "@/lib/api";
import { ScopeBar } from "../scope";

type Retrieved = { hits: SearchHit[]; freshness: Freshness; packed: ContextResult };

function freshnessLine(freshness: Freshness): string {
  const parts = [
    `as-of seq ${freshness.as_of_seq} / latest ${freshness.latest_seq}`,
    `pending ${freshness.pending}`,
    `failed ${freshness.failed}`,
  ];
  return `${freshness.is_current ? "current" : "behind"} · ${parts.join(" · ")}`;
}

export default function LabPage() {
  const [user, setUser] = useState("studio-demo");
  const [query, setQuery] = useState("which GST return do we file now");
  const [historyOn, setHistoryOn] = useState(false);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [retrieved, setRetrieved] = useState<Retrieved | null>(null);
  const [retrieveBusy, setRetrieveBusy] = useState(false);
  const [compareBusy, setCompareBusy] = useState(false);
  const [err, setErr] = useState("");

  return (
    <>
      <h1>Retrieval + stale-act compare</h1>
      <p className="lead">
        Same question through TenseMem, concat, and token-overlap. Stale values the baselines still treat as current are
        highlighted.
      </p>
      <ScopeBar onUser={setUser} />
      <div className="card row" style={{ marginTop: "1rem" }}>
        <input value={query} onChange={(event) => setQuery(event.target.value)} style={{ flex: 1 }} />
        <label>
          <input type="checkbox" checked={historyOn} onChange={(event) => setHistoryOn(event.target.checked)} /> history
        </label>
        <button
          type="button"
          disabled={retrieveBusy}
          onClick={async () => {
            setErr("");
            setRetrieveBusy(true);
            try {
              const [hits, packed] = await Promise.all([
                api.search(user, query),
                api.context(user, query, historyOn),
              ]);
              setRetrieved({ hits: hits.hits, freshness: hits.freshness, packed });
            } catch (error) {
              setErr(error instanceof Error ? error.message : "failed");
            } finally {
              setRetrieveBusy(false);
            }
          }}
        >
          {retrieveBusy ? "Retrieving…" : "Retrieve"}
        </button>
        <button
          className="primary"
          type="button"
          disabled={compareBusy}
          onClick={async () => {
            setErr("");
            setCompareBusy(true);
            try {
              setResult(await api.compare(user, query, historyOn));
            } catch (error) {
              setErr(error instanceof Error ? error.message : "failed");
            } finally {
              setCompareBusy(false);
            }
          }}
        >
          {compareBusy ? "Comparing…" : "Compare"}
        </button>
      </div>
      {err ? <p className="err">{err}</p> : null}
      {retrieved ? (
        <>
          <div className="card" style={{ marginTop: "1rem" }}>
            <strong>Retrieval tester</strong>
            <p className={`badge ${retrieved.freshness.is_current ? "act" : "stop"}`} style={{ marginTop: "0.6rem" }}>
              freshness: {freshnessLine(retrieved.freshness)}
            </p>
            {retrieved.hits.length ? (
              <div className="table-wrap" style={{ marginTop: "0.6rem" }}>
                <table className="facts">
                  <thead>
                    <tr>
                      <th className="col-kind">Kind</th>
                      <th className="col-predicate">Predicate</th>
                      <th className="col-status">Status</th>
                      <th className="col-score">Score</th>
                      <th className="col-text">Text</th>
                    </tr>
                  </thead>
                  <tbody>
                    {retrieved.hits.map((hit) => (
                      <tr key={hit.id}>
                        <td className="col-kind">{hit.kind}</td>
                        <td className="col-predicate">{hit.predicate ?? "—"}</td>
                        <td className="col-status">
                          {hit.status ? (
                            <span className="status">
                              <span className={`dot ${hit.status === "ACTIVE" ? "now" : "was"}`} />
                              {hit.status}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="col-score">{hit.score.toFixed(3)}</td>
                        <td className="col-text">{hit.text}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p style={{ marginTop: "0.6rem" }}>No hits.</p>
            )}
          </div>
          <div className="card" style={{ marginTop: "1rem" }}>
            <strong>Packed context</strong>
            <p style={{ marginTop: "0.6rem" }}>
              {retrieved.packed.facts_used.length} facts · {retrieved.packed.token_count} tokens
            </p>
            <pre className="mono" style={{ marginTop: "0.6rem" }}>
              {retrieved.packed.text}
            </pre>
          </div>
        </>
      ) : null}
      {result ? (
        <div className="cmp" style={{ marginTop: "1rem" }}>
          {(["tensemem", "concat", "similarity"] as const).map((name) => {
            const block = result[name] as Record<string, unknown>;
            const stale = (block.stale_present as string[]) ?? [];
            return (
              <div className="card" key={name}>
                <strong>{name}</strong>
                {stale.length ? <p className="badge stop">stale: {stale.join(", ")}</p> : <p className="badge act">no stale leak</p>}
                <pre className="mono">{String(block.text)}</pre>
              </div>
            );
          })}
        </div>
      ) : null}
    </>
  );
}
