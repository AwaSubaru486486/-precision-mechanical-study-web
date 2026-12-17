export interface Progress {
  last: string;
  completed: Record<string, boolean>;
  answers: Record<string, string>;
  mistakes?: Record<string, boolean>;
  highlights?: Record<string, boolean>;
  notes?: Record<string, string>;
  noteCopies?: Record<string, string[]>;
}
export type InkStroke = {
  tool: "arrow" | "pen";
  points: [number, number][];
};
export type StudyBackup = {
  format: "precision-mechanical-study-backup";
  version: 1;
  progress: Progress;
  ink: Record<string, InkStroke[]>;
};
const storageKey =
  "precision-study/v1/" + import.meta.env.BASE_URL + "/" + import.meta.env.MODE;
const inkStoragePrefix = ["precision-ink", "v1", import.meta.env.MODE, import.meta.env.BASE_URL].join("/") + "/";
type Issue = "unavailable" | "damaged";
type Snapshot = {
  progress: Progress; issue?: Issue; raw?: string;
  revision?: number;
  localNotes?: Extract<Change, {type:"notes"}>[];
};
const empty = (): Progress => ({last: "", completed: {}, answers: {}});
const validRecordKey = (key: string) => !Object.hasOwn(Object.prototype, key);

function dictionary<T extends "boolean" | "string">(value: unknown, type: T) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([key, item]) =>
    validRecordKey(key) && typeof item === type)) as Record<string, T extends "boolean" ? boolean : string>;
}

function copies(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const valid = Object.entries(value).filter(([key, entries]) =>
    validRecordKey(key) && Array.isArray(entries) && entries.length && entries.every(t => typeof t === "string"));
  return valid.length ? {noteCopies:Object.fromEntries(valid)} : {};
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function assertKeys(value: Record<string, unknown>, allowed: string[], label: string) {
  const unexpected = Object.keys(value).find(key => !allowed.includes(key));
  if (unexpected) throw new TypeError(`Unexpected ${label} field: ${unexpected}`);
}

function strictDictionary<T extends "boolean" | "string">(value: unknown, type: T, label: string) {
  if (!isRecord(value) || Object.entries(value).some(([key, item]) => !validRecordKey(key) || typeof item !== type))
    throw new TypeError(`Invalid ${label} field`);
  return value as Record<string, T extends "boolean" ? boolean : string>;
}

function strictProgress(value: unknown): Progress {
  if (!isRecord(value)) throw new TypeError("Invalid progress field");
  assertKeys(value, ["last", "completed", "answers", "mistakes", "highlights", "notes", "noteCopies"], "progress");
  if (typeof value.last !== "string") throw new TypeError("Invalid progress.last field");
  const result: Progress = {
    last: value.last,
    completed: strictDictionary(value.completed, "boolean", "progress.completed"),
    answers: strictDictionary(value.answers, "string", "progress.answers"),
  };
  for (const field of ["mistakes", "highlights"] as const) {
    if (value[field] !== undefined) result[field] = strictDictionary(value[field], "boolean", `progress.${field}`);
  }
  if (value.notes !== undefined) result.notes = strictDictionary(value.notes, "string", "progress.notes");
  if (value.noteCopies !== undefined) {
    if (!isRecord(value.noteCopies) || Object.entries(value.noteCopies).some(([key, entries]) =>
      !validRecordKey(key) || !Array.isArray(entries) || entries.length === 0 || entries.some(entry => typeof entry !== "string")))
      throw new TypeError("Invalid progress.noteCopies field");
    result.noteCopies = value.noteCopies as Record<string, string[]>;
  }
  return result;
}

function strictInk(value: unknown): Record<string, InkStroke[]> {
  if (!isRecord(value)) throw new TypeError("Invalid ink field");
  const result: Record<string, InkStroke[]> = {};
  for (const [key, strokes] of Object.entries(value)) {
    if (!key.startsWith(inkStoragePrefix) || key.length === inkStoragePrefix.length ||
        !Array.isArray(strokes) || !strokes.every(stroke =>
          isRecord(stroke) && Object.keys(stroke).every(field => field === "tool" || field === "points") &&
          (stroke.tool === "arrow" || stroke.tool === "pen") && Array.isArray(stroke.points) &&
          stroke.points.every(point => Array.isArray(point) && point.length === 2 &&
            point.every(coordinate => typeof coordinate === "number" && Number.isFinite(coordinate) && coordinate >= 0 && coordinate <= 1))
        )) throw new TypeError(`Invalid ink entry: ${key}`);
    result[key] = strokes as InkStroke[];
  }
  return result;
}

export function readStudyInk(): Record<string, InkStroke[]> {
  const ink: Record<string, InkStroke[]> = {};
  for (let index = 0; index < localStorage.length; index++) {
    const key = localStorage.key(index);
    if (!key?.startsWith(inkStoragePrefix)) continue;
    let value: unknown;
    try {
      value = JSON.parse(localStorage.getItem(key) ?? "");
    } catch {
      throw new TypeError(`Cannot read saved ink: ${key}`);
    }
    ink[key] = strictInk({ [key]: value })[key];
  }
  return ink;
}

export function exportStudyBackup(progress: Progress, ink: Record<string, InkStroke[]>): string {
  return JSON.stringify({
    format: "precision-mechanical-study-backup",
    version: 1,
    progress: strictProgress(progress),
    ink: strictInk(ink),
  } satisfies StudyBackup, null, 2);
}

export function importStudyBackup(raw: string): StudyBackup {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new TypeError("备份文件不是有效的 JSON。");
  }
  if (!isRecord(value)) throw new TypeError("备份文件格式无效。");
  assertKeys(value, ["format", "version", "progress", "ink"], "backup");
  if (value.format !== "precision-mechanical-study-backup" || value.version !== 1)
    throw new TypeError("备份版本不受支持。");
  return {
    format: value.format,
    version: 1,
    progress: strictProgress(value.progress),
    ink: strictInk(value.ink),
  };
}

function mergeProgress(current: Progress, incoming: Progress): Progress {
  const mergeMap = <T,>(saved: Record<string, T> | undefined, added: Record<string, T> | undefined) =>
    ({ ...added, ...saved });
  const noteCopies = { ...incoming.noteCopies, ...current.noteCopies };
  for (const [key, values] of Object.entries(incoming.noteCopies ?? {})) {
    noteCopies[key] = [...new Set([...(current.noteCopies?.[key] ?? []), ...values])];
  }
  return {
    last: current.last || incoming.last,
    completed: mergeMap(current.completed, incoming.completed),
    answers: mergeMap(current.answers, incoming.answers),
    mistakes: mergeMap(current.mistakes, incoming.mistakes),
    highlights: mergeMap(current.highlights, incoming.highlights),
    notes: mergeMap(current.notes, incoming.notes),
    ...(Object.keys(noteCopies).length ? { noteCopies } : {}),
  };
}

function validInkValue(value: unknown): value is InkStroke[] {
  try {
    strictInk({ [inkStoragePrefix + "figure"]: value });
    return true;
  } catch {
    return false;
  }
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

export async function mergeStudyBackup(backup: StudyBackup): Promise<number> {
  const progress = strictProgress(backup.progress);
  const incoming = strictInk(backup.ink);
  function merge() {
    const base = readSnapshot();
    if (base.issue) throw new Error("学习记录存储不可用，未导入备份。");
    const changes: { key: string; before: string | null; after: string }[] = [];
    for (const [key, strokes] of Object.entries(incoming)) {
      const before = localStorage.getItem(key);
      const existing: unknown = before === null ? [] : parseInk(before);
      if (!validInkValue(existing)) continue;
      const combined = [...existing];
      const known = new Set(combined.map(stroke => JSON.stringify(stroke)));
      for (const stroke of strokes) {
        const signature = JSON.stringify(stroke);
        if (!known.has(signature)) {
          combined.push(stroke);
          known.add(signature);
        }
      }
      if (combined.length !== existing.length) changes.push({ key, before, after: JSON.stringify(combined) });
    }
    let written = 0;
    try {
      for (const { key, after } of changes) {
        localStorage.setItem(key, after);
        written++;
      }
      if (persist(mergeProgress(base.progress, progress), base).issue) throw new Error("Progress write failed");
    } catch {
      // localStorage is atomic per key. Restore earlier keys if a later write
      // fails, provided another tab has not replaced the value in the meantime.
      let restored = true;
      for (const { key, before, after } of changes.slice(0, written).reverse()) {
        try {
          if (localStorage.getItem(key) !== after) continue;
          if (before === null) localStorage.removeItem(key);
          else localStorage.setItem(key, before);
        } catch {
          restored = false;
        }
      }
      throw new Error(restored
        ? "学习记录存储不可用，未导入备份。"
        : "导入未完成，部分题图笔迹可能已经合并。");
    }
    if (typeof window !== "undefined") {
      for (const { key } of changes) window.dispatchEvent(new StorageEvent("storage", { key }));
      window.dispatchEvent(new StorageEvent("storage", { key: storageKey }));
    }
    return changes.length;
  }
  const locks = typeof window !== "undefined" ? window.navigator.locks : undefined;
  return locks ? locks.request(storageKey, merge) : merge();
}

function parseInk(raw: string): unknown {
  try { return JSON.parse(raw); }
  catch { return undefined; }
}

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
    if (!current.issue && (event.key === storageKey || event.key === null) &&
        (event.storageArea == null || event.storageArea === localStorage)) {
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
