import { useEffect, useState } from "react";
import { readCatalog, readChapter } from "./courseFiles";
import type { ChapterSummary } from "./data";

export function useFile<K, T>(key: K | undefined, load: (key: K, signal: AbortSignal) => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: K; value?: T; error?: boolean }>();
  useEffect(() => {
    if (key === undefined) return;
    const ctrl = new AbortController();
    load(key, ctrl.signal).then(
      value => { if (!ctrl.signal.aborted) setResult({ key, value }); },
      () => { if (!ctrl.signal.aborted) setResult({ key, error: true }); },
    );
    return () => ctrl.abort();
  }, [key, load, attempt]);
  return {
    ...(result?.key === key ? result : undefined),
    retry() { setResult(undefined); setAttempt(n => n + 1); },
  };
}

const catalog = (_: string, signal: AbortSignal) => readCatalog(signal);
export function useCatalog() {
  return useFile("catalog", catalog);
}
export function useChapter(chapter?: ChapterSummary) {
  return useFile(chapter, readChapter);
}
