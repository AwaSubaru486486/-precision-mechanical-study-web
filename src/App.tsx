import { Cram } from "./Cram";
import { Studio } from "./studio/Studio";
import { planFor } from "./studio/plans";
import { Navigation } from "./Navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LibraryBig } from "lucide-react";
import { Directory, Workbook } from "./Library";
import { useFile } from "./useFile";
import {
  loadProgress,
  saveProgress,
  type CourseCatalog,
} from "./data";
import { Study, Missing, readingPath, exercisePath } from "./Study";
import { useStudyRoute } from "./useStudyRoute";
import { ChapterReview } from "./ChapterReview";
import { AssemblyHero } from "./assembly/AssemblyHero";

const sample = import.meta.env.MODE === "sample";

function App() {
  const catalogState = useFile<CourseCatalog>("catalog.json");
  const catalog = catalogState?.value;
  const navigation = useStudyRoute(catalog);
  const { route, from, chapterState, origin } = navigation;
  const surface = useRef<HTMLDivElement>(null);
  const edges = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const overlay = edges.current!;
    const mast = document.querySelector(".mast")!;
    const footer = document.querySelector("footer")!;
    const observer = new IntersectionObserver(entries => {
      for (const item of entries) {
        overlay.toggleAttribute(item.target === mast ? "data-above" : "data-below", !item.isIntersecting);
      }
    });
    observer.observe(mast);
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);
  const focused = useRef<typeof navigation>();
  const [progress, setProgress] = useState(loadProgress);
  const [memoryOnly, setMemoryOnly] = useState(false);
  useEffect(() => {
    setMemoryOnly(!saveProgress(progress));
  }, [progress]);
  const [page, cid, id, extra] = route.split("/");
  const chapters = catalog?.chapters ?? [];
  const detail = page === "read" || page === "exercise";
  const chapter = chapters.find((c) => c.id === cid);
  const plan = page==="lab" && !id && chapter ? planFor(chapter.id) : undefined;
  const reviewPage = route === "review/" + cid;
  const fetchChapter = detail || reviewPage;
  const lessons = chapters.flatMap((c) =>
    c.sections.map((s) => ({ ...s, ch: c, path: readingPath(c.id, s.id) })),
  );
  const exercises = chapters.flatMap((c) =>
    c.questions.map((q) => ({ ...q, ch: c, path: exercisePath(c.id, q.id) })),
  );
  const reviews = chapters.filter(c => c.hasReview).map(c => ({ path: "review/" + c.id }));
  const last = [...lessons, ...exercises, ...reviews].find(
    (item) => item.path === progress.last,
  );
  const validDetail =
    detail &&
    !extra &&
    (page === "read" ? lessons : exercises).some((s) => s.path === route);
  const validReview = reviewPage && Boolean(chapterState?.value?.review);
  useEffect(() => {
    if ((validDetail || validReview) && chapterState?.value)
      setProgress((old) =>
        old.last === route ? old : { ...old, last: route },
      );
  }, [validDetail, validReview, route, chapterState?.value]);
  const previousLesson = lessons.findIndex(item => item.path === from);
  const currentLesson = lessons.findIndex(item => item.path === route);
  let entry = from ? "open" : "initial";
  if (previousLesson >= 0 && currentLesson >= 0) {
    entry = currentLesson < previousLesson ? "previous" : "next";
  }
  useLayoutEffect(() => {
    if (!from || focused.current === navigation) return;
    if(from.startsWith("cram") && navigation.route.startsWith("cram")){
      const nav=surface.current?.querySelector(".folio-column nav");
      if(nav && nav.getBoundingClientRect().top<=0)
        surface.current?.querySelector(".folio-desk")?.scrollIntoView({block:"start",behavior:"instant"});
      return;
    }
    const heading = surface.current?.querySelector("main h1");
    if (heading instanceof HTMLElement) {
      window.scrollTo({ top: navigation.offset ?? 0, behavior: "instant" });
      const label = heading.querySelector<HTMLElement>(".route-title");
      if (label && origin && origin.text === label.textContent?.trim() &&
          !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const rect = label.getBoundingClientRect();
        const scale = origin.fontSize / parseFloat(getComputedStyle(label).fontSize);
        label.animate([
          { transform: `translate(${origin.x - rect.left}px, ${origin.y - rect.top}px) scale(${scale})` },
          { transform: "none" },
        ], { id: "directory-title-arrives", duration: 480, easing: "cubic-bezier(.22,.75,.22,1)" });
      }
      const bookmark=navigation.bookmark;
      const target=bookmark && surface.current?.querySelector<HTMLElement>(bookmark==="note"?".lesson-notes":
        bookmark==="check"?".lesson-check":".answer-page");
      if (target) {
        if(target instanceof HTMLDetailsElement) target.open=true;
        target.scrollIntoView({block:"center",behavior:"instant"});
      }
      const focus=target||heading;
      focus.tabIndex = -1;
      focus.focus({ preventScroll: true });
      focused.current = navigation;
    }
  }, [navigation, from, origin, chapterState, catalogState]);
  const first = lessons[0];
  const directory = <Directory chapters={chapters} progress={progress} home={page === "home"}/>;
  let body;
  if (catalogState?.error || chapterState?.error)
    body = (
      <main id="main" className="wrap notice">
        <h1>课程文件读取失败</h1>
        <button className="action" onClick={() => window.location.reload()}>
          重新读取
        </button>
      </main>
    );
  else if (!catalog || (fetchChapter && chapter && !chapterState))
    body = (
      <main id="main" className="wrap notice" role="status">
        正在读取课程…
      </main>
    );
  else if (page==="cram" && !extra && (!cid || chapter))
    body = <Cram chapters={chapters} progress={progress} update={setProgress} id={cid} section={id}/>;
  else if (plan && chapter)
    body = <Studio chapter={chapter} key={route} plan={plan}
      back={from==="home" || from.startsWith("read/") || from.startsWith("review/") ? from : "library"}/>;
  else if (reviewPage && chapterState?.value?.review)
    body = <ChapterReview key={route} chapter={chapterState.value} review={chapterState.value.review} />;
  else if (detail && validDetail && chapterState?.value && chapter) {
    const ed = catalog.editions.find((e) => e.id === chapter.editionId);
    body = (
      <Study
        key={route}
        data={chapterState.value}
        chapters={chapters}
        id={id}
        exercise={page === "exercise"}
        edition={[ed?.title, ed?.edition].filter(Boolean).join(" · ")}
        progress={progress}
        update={setProgress}
      />
    );
  } else if (route === "home")
    body = (
      <main id="main">
        <AssemblyHero href={"#" + (last?.path ?? first?.path ?? "library")}
          action={last ? "继续学习" : first ? "开始研读" : "查看目录"} />
        <div className="wrap dashboard">
          {directory}
        </div>
      </main>
    );
  else if (route === "library")
    body = <main key={route} id="main" className="wrap listing">{directory}</main>;
  else if (route === "exercises")
    body = <Workbook chapters={chapters} progress={progress}/>;
  else body = <Missing />;
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          const main = document.querySelector("main");
          main?.setAttribute("tabindex", "-1");
          main?.focus();
        }}
      >
        跳到正文
      </a>
      <Navigation chapters={chapters} progress={progress}
        page={
          (page === "read" || reviewPage) ? "library" : page === "exercise" ? "exercises" : page
        }
      />
      {memoryOnly && (
        <p role="status">浏览器存储不可用，本次记录仅在当前页面保留。</p>
      )}
      <div ref={surface} className="route-content" data-entry={entry}>{body}</div>
      <footer className="wrap">
        <span>
          <LibraryBig size={15} />
          精密机械设计
        </span>
        {sample ? <span>试用样例 · 合成数据</span> : <span className="edition-stamp">V4</span>}
      </footer>
      <div ref={edges} className="scroll-edges" aria-hidden="true" />
    </>
  );
}
export default App;
