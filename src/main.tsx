import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { readData, type CourseCatalog } from "./data";

function Catalog() {
  const [catalog, setCatalog] = useState<CourseCatalog>();
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    readData<CourseCatalog>("catalog.json", controller.signal).then(setCatalog).catch(() => {
      if (!controller.signal.aborted) setError(true);
    });
    return () => controller.abort();
  }, []);
  return <main><h1>精密机械设计（上）</h1>{error ? "课程读取失败" : !catalog ? "正在读取目录…" :
    <ul>{catalog.chapters.map(chapter => <li key={chapter.id}>{chapter.title}</li>)}</ul>}</main>;
}
createRoot(document.getElementById("root")!).render(<Catalog />);
