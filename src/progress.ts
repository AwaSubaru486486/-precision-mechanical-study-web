export interface Progress {
  last: string;
  completed: Record<string, boolean>;
  answers: Record<string, string>;
  mistakes?: Record<string, boolean>;
  highlights?: Record<string, boolean>;
  notes?: Record<string, string>;
  noteCopies?: Record<string, string[]>;
}
const storageKey =
  "precision-study/v1/" + import.meta.env.BASE_URL + "/" + import.meta.env.MODE;
type Issue = "unavailable" | "damaged";
type Snapshot = {
  progress: Progress; issue?: Issue; raw?: string;
  revision?: number;
  localNotes?: Extract<Change, {type:"notes"}>[];
};
const empty = (): Progress => ({last: "", completed: {}, answers: {}});

function dictionary<T extends "boolean" | "string">(value: unknown, type: T) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([, item]) => typeof item === type)) as Record<string, T extends "boolean" ? boolean : string>;
}

function copies(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const valid = Object.entries(value).filter(([, entries]) =>
    Array.isArray(entries) && entries.length && entries.every(t => typeof t === "string"));
  return valid.length ? {noteCopies:Object.fromEntries(valid)} : {};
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
      return { raw, revision:Number.isSafeInteger(parsed.revision) ? parsed.revision : 0, progress: {
        last: typeof parsed.last === "string" ? parsed.last : "",
        completed: dictionary(parsed.completed, "boolean"),
        answers: dictionary(parsed.answers, "string"),
        mistakes: dictionary(parsed.mistakes, "boolean"),
        notes: dictionary(parsed.notes, "string"),
        ...(parsed.highlights ? {highlights:dictionary(parsed.highlights, "boolean")} : {}),
        ...copies(parsed.noteCopies),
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

function persist(progress: Progress, base?: Snapshot, edits: Change[] = []): Snapshot {
  try {
    const revision = (base?.revision ?? 0) + 1;
    const raw = JSON.stringify({...progress,revision});
    localStorage.setItem(storageKey, raw);
    return { progress, raw, revision, localNotes:edits.filter(e => e.type==="notes") };
  } catch {
    return { progress, issue: "unavailable" };
  }
}

export function saveProgress(progress: Progress) {
  return !persist(progress).issue;
}

type Change =
  | { type: "visit"; path: string }
  | { type: "notes"; key: string; text: string; previous?: string; resolved?: string[] }
  | { type: "answers"; key: string; text: string }
  | { type: "completed" | "mistakes" | "highlights"; key: string; checked: boolean };
export type UpdateProgress = (change: Change) => void;

function apply(progress: Progress, change: Change): Progress {
  if (change.type === "visit") return progress.last === change.path ? progress : { ...progress, last: change.path };

  if ("checked" in change) {
    const items = { ...progress[change.type] };
    if (change.checked) items[change.key] = true;
    else delete items[change.key];
    return { ...progress, [change.type]: items };
  }
  if (change.type === "notes" && change.previous !== undefined) {
    const {key, text, previous, resolved} = change;
    const saved = progress.notes?.[key] ?? "";
    // Never discard an unseen revision, even if another editor changes the
    // note between opening the comparison and confirming a choice.
    const alternatives = new Set(progress.noteCopies?.[key]);
    if (resolved) {
      alternatives.delete(previous);
      for (const copy of resolved) alternatives.delete(copy);
    }
    if (saved !== previous && saved) alternatives.add(saved);
    alternatives.delete(text);
    if (alternatives.size || progress.noteCopies?.[key]) {
      const noteCopies = {...progress.noteCopies};
      if (alternatives.size) noteCopies[key] = [...alternatives];
      else delete noteCopies[key];
      progress = {...progress,noteCopies};
    }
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
  // Serialize the read/merge/write step across tabs where Web Locks are
  // available. Keep typing synchronous in React while waiting for the lock.
  const pending: Change[] = [];
  function flush() {
    if (!pending.length) return;
    const edits = pending.splice(0);
    const latest = readSnapshot();
    if (latest.issue) return publish({...current,issue:latest.issue});
    const progress = edits.reduce(apply,latest.progress);
    publish(progress === latest.progress ? latest : persist(progress,latest,edits));
  }
  function receive(event: StorageEvent) {
    if (pending.length) return;
    if ((event.key === storageKey || event.key === null) && !current.issue) {
      const latest = readSnapshot(current);
      if (latest === current) return;
      // After Web Locks hands off, another renderer can still see the old
      // localStorage value. Two distinct writes of the same revision are
      // siblings. Reapply only this tab's note edits through the normal merge.
      const lost = latest.revision && latest.revision === current.revision ? current.localNotes : undefined;
      publish(latest.issue ? { ...current, issue: latest.issue } : latest);
      lost?.forEach(update);
    }
  }
  function update(change: Change) {
    if (!current.issue && typeof window !== "undefined" && window.navigator.locks) {
      pending.push(change);
      publish({progress:apply(current.progress,change)});
      if (pending.length === 1) void window.navigator.locks.request(storageKey,flush).catch(flush);
      return;
    }
    const latest = current.issue ? current : readSnapshot(current);
    const base = latest.issue ? current.progress : latest.progress;
    const progress = apply(base, change);
    if (latest.issue) publish({ progress, issue: latest.issue });
    else publish(progress === base ? latest : persist(progress,latest,[change]));
  }
  return {
    getSnapshot: () => current,
    subscribe(listener: () => void) {
      if (!listeners.size) {
        window.addEventListener("storage", receive);
        window.addEventListener("pagehide", flush);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (!listeners.size) {
          window.removeEventListener("storage", receive);
          window.removeEventListener("pagehide", flush);
        }
      };
    },
    update,
  };
}
