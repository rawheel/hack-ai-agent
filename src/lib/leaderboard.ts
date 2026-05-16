export type LeaderboardEntry = {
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

type Store = { entries: LeaderboardEntry[] };

// Module-level in-memory store. Persists for the lifetime of the server
// process — perfect for a live workshop, reset when the server restarts.
declare global {
  // eslint-disable-next-line no-var
  var __hackAgentLeaderboard: Store | undefined;
}

const store: Store = (globalThis.__hackAgentLeaderboard ??= { entries: [] });

const MAX_ENTRIES = 100;

export function addEntry(entry: Omit<LeaderboardEntry, "id" | "createdAt">) {
  const full: LeaderboardEntry = {
    ...entry,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
  };
  store.entries.push(full);
  store.entries.sort((a, b) => b.simulatedTokens - a.simulatedTokens);
  if (store.entries.length > MAX_ENTRIES) {
    store.entries.length = MAX_ENTRIES;
  }
  return full;
}

export function listEntries(): LeaderboardEntry[] {
  return store.entries.slice();
}

export function resetLeaderboard() {
  store.entries.length = 0;
}
