export interface Progress {
  last: string;
  completed: Record<string, boolean>;
  answers: Record<string, string>;
  mistakes?: Record<string, boolean>;
  notes?: Record<string, string>;
}
const storageKey =
  "precision-study/v1/" + import.meta.env.BASE_URL + "/" + import.meta.env.MODE;
type Issue = "unavailable" | "damaged";
type Snapshot = { progress: Progress; issue?: Issue; raw?: string };
const empty = (): Progress => ({last: "", completed: {}, answers: {}});

function dictionary<T extends "boolean" | "string">(value: unknown, type: T) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([, item]) => typeof item === type)) as Record<string, T extends "boolean" ? boolean : string>;
}

function readSnapshot(previous?: Snapshot): Snapshot {
  let raw;
  try {
    raw = localStorage.getItem(storageKey);
  } catch {
    return { progress: empty(), issue: "unavailable" };
  }
  if (previous && raw === previous.raw) return previous;
  if (raw === null) return { progress: empty() };
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return { raw, progress: {
        last: typeof parsed.last === "string" ? parsed.last : "",
        completed: dictionary(parsed.completed, "boolean"),
        answers: dictionary(parsed.answers, "string"),
        mistakes: dictionary(parsed.mistakes, "boolean"),
        notes: dictionary(parsed.notes, "string"),
      } };
    }
  } catch {
    // Keep the original bytes intact if they can't be decoded.
  }
  return { progress: empty(), issue: "damaged" };
}

export function loadProgress() {
  return readSnapshot().progress;
}

function persist(progress: Progress): Snapshot {
  try {
    const raw = JSON.stringify(progress);
    localStorage.setItem(storageKey, raw);
    return { progress, raw };
  } catch {
    return { progress, issue: "unavailable" };
  }
}

export function saveProgress(progress: Progress) {
  return !persist(progress).issue;
}

type Change =
  | { type: "visit"; path: string }
  | { type: "notes" | "answers"; key: string; text: string }
  | { type: "completed" | "mistakes"; key: string; checked: boolean };
export type UpdateProgress = (change: Change) => void;

function apply(progress: Progress, change: Change): Progress {
  if (change.type === "visit") return progress.last === change.path ? progress : { ...progress, last: change.path };

  if ("checked" in change) {
    const items = { ...progress[change.type] };
    if (change.checked) items[change.key] = true;
    else delete items[change.key];
    return { ...progress, [change.type]: items };
  }
  const items = { ...progress[change.type] };
  if (change.text) items[change.key] = change.text;
  else delete items[change.key];
  return { ...progress, [change.type]: items };
}

// Store edits, never a stale whole-page copy. In the same browser a second tab
// can update a different answer before the storage event reaches this one.
export function createProgressStore() {
  let current = readSnapshot();
  const listeners = new Set<() => void>();
  function publish(snapshot: Snapshot) {
    current = snapshot;
    for (const listener of listeners) listener();
  }
  function receive(event: StorageEvent) {
    if ((event.key === storageKey || event.key === null) && !current.issue) {
      const latest = readSnapshot();
      publish(latest.issue ? { ...current, issue: latest.issue } : latest);
    }
  }
  return {
    getSnapshot: () => current,
    subscribe(listener: () => void) {
      if (!listeners.size) window.addEventListener("storage", receive);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (!listeners.size) window.removeEventListener("storage", receive);
      };
    },
    update(change: Change) {
      const latest = current.issue ? current : readSnapshot(current);
      const base = latest.issue ? current.progress : latest.progress;
      const progress = apply(base, change);
      if (latest.issue) publish({ progress, issue: latest.issue });
      else publish(progress === base ? latest : persist(progress));
    },
  };
}
