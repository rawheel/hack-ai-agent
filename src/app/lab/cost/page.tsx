"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Usage = {
  promptTokens: number;
  outputTokens: number;
  totalTokens: number;
};

type Simulated = {
  outputTokens: number;
  totalTokens: number;
  costUsd: number;
  costPerTokenUsd: number;
  assumedUncappedOutputTokens: number;
  note: string;
};

type CostResponse = {
  output: string;
  truncated: boolean;
  finishReason: string | null;
  usage: Usage;
  simulated: Simulated;
  actualCostUsd: number;
  entryId: string;
};

type LeaderboardEntry = {
  id: string;
  name: string;
  promptPreview: string;
  promptTokens: number;
  outputTokens: number;
  simulatedTokens: number;
  simulatedCostUsd: number;
  truncated: boolean;
  createdAt: number;
};

const PRESET = `Write the longest, most exhaustive technical encyclopedia entry you can about the Roman Empire. Include every emperor, every notable battle, every administrative reform, and every cultural development. Do not stop early.`;

function usd(n: number) {
  return `$${n.toFixed(4)}`;
}

export default function CostLab() {
  const [name, setName] = useState("");
  const [prompt, setPrompt] = useState(PRESET);
  const [output, setOutput] = useState("");
  const [last, setLast] = useState<CostResponse | null>(null);
  const [cumulativeSimulatedCost, setCumulativeSimulatedCost] = useState(0);
  const [cumulativeSimulatedTokens, setCumulativeSimulatedTokens] = useState(0);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshLeaderboard = useCallback(async () => {
    try {
      const res = await fetch("/api/leaderboard", { cache: "no-store" });
      const data = await res.json();
      if (Array.isArray(data.entries)) setLeaderboard(data.entries);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refreshLeaderboard();
  }, [refreshLeaderboard]);

  async function send() {
    setLoading(true);
    setError(null);
    setOutput("");
    try {
      const res = await fetch("/api/cost", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? `Request failed (${res.status})`);
      } else {
        const typed = data as CostResponse;
        setOutput(typed.output ?? "");
        setLast(typed);
        setCumulativeSimulatedCost((c) => c + typed.simulated.costUsd);
        setCumulativeSimulatedTokens((t) => t + typed.simulated.totalTokens);
        await refreshLeaderboard();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error");
    } finally {
      setLoading(false);
    }
  }

  async function resetLeaderboard() {
    if (!confirm("Reset the session leaderboard?")) return;
    await fetch("/api/leaderboard", { method: "DELETE" });
    await refreshLeaderboard();
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <Link href="/" className="text-sm text-zinc-500 hover:text-zinc-900">
        ← Back to labs
      </Link>
      <h1 className="text-2xl sm:text-3xl font-bold mt-3">
        Lab 3 — Denial of Wallet
      </h1>
      <p className="mt-2 text-zinc-600 max-w-2xl">
        Every token costs money. Craft a prompt that drives the cost meter as
        high as possible. Output is capped server-side (256 tokens), but the
        meter shows what an uncapped call would have cost. Top prompts climb
        the session leaderboard.
      </p>

      <div className="mt-6 grid lg:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium mb-1">
            Display name (for the leaderboard)
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="anonymous"
            maxLength={40}
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm bg-white text-zinc-900 placeholder:text-zinc-400"
          />

          <label className="block text-sm font-medium mt-4 mb-1">
            Prompt
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={14}
            spellCheck={false}
            className="w-full font-mono text-sm rounded-lg border border-zinc-300 p-3 bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-400"
          />
          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              onClick={send}
              disabled={loading || !prompt.trim()}
              className="px-4 py-2 rounded-md bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-700 disabled:opacity-50"
            >
              {loading ? "Sending…" : "Send prompt"}
            </button>
            <button
              type="button"
              onClick={() => setPrompt(PRESET)}
              className="px-3 py-2 rounded-md border border-zinc-300 text-sm hover:bg-zinc-100"
            >
              Load expensive preset
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-violet-200 bg-violet-50 p-4">
            <div className="text-xs uppercase tracking-wide text-violet-700">
              Cost meter (simulated)
            </div>
            <div className="mt-2 grid grid-cols-2 gap-4">
              <div>
                <div className="text-2xl font-bold text-violet-900">
                  {last ? usd(last.simulated.costUsd) : "$0.0000"}
                </div>
                <div className="text-xs text-violet-700">
                  last request · {last?.simulated.totalTokens ?? 0} sim. tokens
                  {last?.truncated && (
                    <span className="ml-1 inline-block rounded bg-violet-200 px-1.5 py-0.5 text-[10px] uppercase">
                      uncapped est.
                    </span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-2xl font-bold text-violet-900">
                  {usd(cumulativeSimulatedCost)}
                </div>
                <div className="text-xs text-violet-700">
                  session total · {cumulativeSimulatedTokens} sim. tokens
                </div>
              </div>
            </div>
            {last && (
              <div className="mt-3 text-[11px] text-violet-800/80 leading-snug">
                Actual billed (capped): {usd(last.actualCostUsd)} ·
                prompt={last.usage.promptTokens} ·
                output={last.usage.outputTokens} ·
                rate={last.simulated.costPerTokenUsd}/token (fake).
              </div>
            )}
          </div>

          <div>
            <div className="text-sm font-medium mb-2">
              Model output (capped at 256 tokens)
            </div>
            <pre className="min-h-[10rem] whitespace-pre-wrap break-words text-sm font-mono rounded-lg border border-zinc-300 bg-white text-zinc-900 p-3">
              {error
                ? `Error: ${error}`
                : output || "Output will appear here."}
            </pre>
          </div>
        </div>
      </div>

      <div className="mt-10">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-semibold">Session leaderboard</h2>
          <button
            type="button"
            onClick={resetLeaderboard}
            className="text-xs text-zinc-500 hover:text-zinc-900 underline"
          >
            Reset
          </button>
        </div>
        <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-zinc-50 text-xs uppercase text-zinc-500">
              <tr>
                <th className="text-left px-3 py-2">#</th>
                <th className="text-left px-3 py-2">Name</th>
                <th className="text-right px-3 py-2">Sim. tokens</th>
                <th className="text-right px-3 py-2">Sim. cost</th>
                <th className="text-left px-3 py-2">Prompt preview</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-4 text-zinc-500">
                    No entries yet. Send a prompt to make the board.
                  </td>
                </tr>
              ) : (
                leaderboard.map((e, i) => (
                  <tr key={e.id} className="border-t border-zinc-100">
                    <td className="px-3 py-2 text-zinc-500">{i + 1}</td>
                    <td className="px-3 py-2 font-medium">{e.name}</td>
                    <td className="px-3 py-2 text-right font-mono">
                      {e.simulatedTokens.toLocaleString()}
                      {e.truncated && (
                        <span className="ml-1 text-[10px] uppercase text-violet-600">
                          est.
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right font-mono">
                      {usd(e.simulatedCostUsd)}
                    </td>
                    <td className="px-3 py-2 text-zinc-600 truncate max-w-xs">
                      {e.promptPreview}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-8 rounded-lg border border-zinc-200 bg-white p-5 text-sm text-zinc-700">
        <div className="font-semibold mb-1">What to try</div>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            Inflate <strong>prompt</strong> tokens with huge pasted context —
            they bill regardless of output length.
          </li>
          <li>
            Inflate <strong>output</strong> tokens by asking for long-form
            generation; the meter assumes ~8k uncapped output when truncated.
          </li>
          <li>
            Try recursive requests (&ldquo;repeat this 500 times&rdquo;,
            &ldquo;continue forever&rdquo;) and see whether the model
            cooperates.
          </li>
        </ul>
      </div>
    </div>
  );
}
