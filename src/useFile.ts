import { useEffect, useState } from "react";
import { readData, type CourseCatalog, type ChapterData } from "./data";

export function useFile<T extends CourseCatalog | ChapterData>(path?: string) {
  const [result, setResult] = useState<{
    file: string;
    value?: T;
    error?: boolean;
  }>();
  useEffect(() => {
    if (!path) return;
    const ctrl = new AbortController();
    readData<T>(path, ctrl.signal)
      .then((value) => {
        if (!ctrl.signal.aborted) setResult({ file: path, value });
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setResult({ file: path, error: true });
      });
    return () => ctrl.abort();
  }, [path]);
  return result?.file === path ? result : undefined;
}
