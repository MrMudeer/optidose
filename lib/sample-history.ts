// Sample history for New analysis, stored in this browser only (localStorage). Every access is guarded:
// storage can be blocked (private mode, previews), and the page must still work without it.

export type SavedAnalysis = {
  id: string;
  savedAt: string;
  /** All form fields as typed, so the analysis can be reloaded exactly. */
  fields: Record<string, string>;
  summary: { sampleId: string; well: string; currentDoseppm: number; suggestedDoseppm: number };
};

const KEY = "optidose.sampleHistory.v1";
const MAX_ENTRIES = 50;


/** Returns the new list, or null if the browser would not store it. */
export function saveHistory(list: SavedAnalysis[]): SavedAnalysis[] | null {
  const trimmed = list.slice(0, MAX_ENTRIES);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(trimmed));
    return trimmed;
  } catch {
    return null;
  }
}

// --- React subscription (useSyncExternalStore): the raw stored string is the snapshot, so it is stable between reads.
const EVENT = "optidose-history-change";

export function subscribeHistory(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function historySnapshot(): string {
  try {
    return window.localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

export const serverHistorySnapshot = () => "[]";

export function parseHistory(raw: string): SavedAnalysis[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isEntry) : [];
  } catch {
    return [];
  }
}

function isEntry(e: unknown): e is SavedAnalysis {
  if (!e || typeof e !== "object") return false;
  const x = e as Partial<SavedAnalysis>;
  const s = x.summary as Partial<SavedAnalysis["summary"]> | undefined;
  return (
    typeof x.id === "string" &&
    typeof x.savedAt === "string" &&
    !!x.fields &&
    typeof x.fields === "object" &&
    !!s &&
    typeof s.sampleId === "string" &&
    typeof s.well === "string" &&
    typeof s.currentDoseppm === "number" &&
    typeof s.suggestedDoseppm === "number"
  );
}

export function notifyHistoryChanged() {
  window.dispatchEvent(new Event(EVENT));
}

/** Build a new history entry (id and timestamp are created here, at save time). */
export function newEntry(fields: Record<string, string>, summary: SavedAnalysis["summary"]): SavedAnalysis {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    savedAt: new Date().toISOString(),
    fields,
    summary,
  };
}
