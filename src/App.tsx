import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Compass,
  LibraryBig,
  NotebookPen,
  Check,
  HardDrive,
} from "lucide-react";
import {
  chapterLabel,
  readData,
  loadProgress,
  saveProgress,
  type ChapterData,
  type CourseCatalog,
} from "./data";
import { Study, Missing, readingPath, exercisePath } from "./Study";
import { useStudyRoute } from "./useStudyRoute";
import { ChapterReview } from "./ChapterReview";
import { AssemblyHero } from "./assembly/AssemblyHero";

function useFile<T extends CourseCatalog | ChapterData>(path?: string) {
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
const sample = import.meta.env.MODE === "sample";
function Header({ page }: { page: string }) {
  return (
    <header className="mast">
      <div className="wrap mast-inner">
        <a className="brand" href="#home">
          <Compass size={26} />
          机械研习室
        </a>
        <nav aria-label="主导航">
          {(
            [
              ["home", "学习总览"],
              ["library", "章节目录"],
              ["exercises", "习题册"],
            ] as const
          ).map(([link, title]) => (
            <a
              key={link}
              aria-current={page === link ? "page" : undefined}
              href={"#" + link}
            >
              {title}
            </a>
          ))}
        </nav>
        <span className="device">
          <HardDrive size={15} />
          本机学习
        </span>
      </div>
    </header>
  );
}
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
    const heading = surface.current?.querySelector("main h1");
    if (heading instanceof HTMLElement) {
      window.scrollTo({ top: 0, behavior: "instant" });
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
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      focused.current = navigation;
    }
  }, [navigation, from, origin, chapterState, catalogState]);
  const finished = lessons.filter(
    (s) => progress.completed[s.ch.id + "/" + s.id],
  ).length;
  const first = lessons[0];
  const home = page === "home";
  const directory = (
    <section className="directory">
      <h2>{home ? "课程目录" : "章节目录"}</h2>
      {chapters.map((c) => (
        <div className="chapter-row" key={c.id}>
          <div className="chapter-number" aria-hidden="true">
            {c.number === null ? <BookOpen size={32} /> : String(c.number).padStart(2, "0")}
          </div>
          <div className="chapter-copy">
            <h3 aria-label={chapterLabel(c, true)}>{c.title}</h3>
            {c.sections.map((s) => (
              <a href={"#" + readingPath(c.id, s.id)} key={s.id}>
                <BookOpen size={15} />
                <span className="directory-section"><strong>{s.title}</strong>{s.goal && <small>{s.goal}</small>}</span>
                {progress.completed[c.id + "/" + s.id] ? (
                  <Check size={15} />
                ) : (
                  <ArrowUpRight size={15} />
                )}
              </a>
            ))}
            {c.hasReview && <a className="review-entry" href={"#review/" + c.id}>
              <LibraryBig size={16}/><strong>章末复习</strong><ArrowUpRight size={15}/>
            </a>}
          </div>
        </div>
      ))}
      {!chapters.length && <p>章节将在教材与课件核对后加入。</p>}
    </section>
  );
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
          <section className="journal">
            <h2>学习记录</h2>
            <div className="count">
              {finished}
              <span> / {lessons.length}</span>
            </div>
            <p>已学完的小节</p>
            <progress
              value={finished}
              max={lessons.length || 1}
              aria-label="小节完成进度"
            />
            <a href="#exercises">
              <NotebookPen size={17} />
              打开习题册 <ArrowRight size={16} />
            </a>
          </section>
        </div>
      </main>
    );
  else if (route === "library")
    body = (
      <main key={route} id="main" className="wrap listing">
        <h1><span className="route-title">章节目录</span></h1>
        <p>
          已收录 {lessons.length} 个小节
        </p>
        {directory}
      </main>
    );
  else if (route === "exercises")
    body = (
      <main key={route} id="main" className="wrap listing">
        <h1><span className="route-title">习题册</span></h1>
        <p>共 {exercises.length} 道习题</p>
        {chapters
          .filter((c) => c.questions.length)
          .map((c) => (
            <section key={c.id}>
              <h2>
                {chapterLabel(c, true)}
              </h2>
              {exercises
                .filter((q) => q.ch.id === c.id)
                .map((q) => (
                  <a className="entry" href={"#" + q.path} key={q.id}>
                    <span>习题 {q.number}</span>
                    <small>
                      {progress.answers[c.id + "/" + q.id]
                        ? "已有记录"
                        : "待作答"}
                    </small>
                    <ArrowRight size={17} />
                  </a>
                ))}
            </section>
          ))}
        {!exercises.length && <p>习题将在课程资料核对后加入。</p>}
      </main>
    );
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
      <Header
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
        {sample && <span>试用样例 · 合成数据</span>}
      </footer>
      <div ref={edges} className="scroll-edges" aria-hidden="true" />
    </>
  );
}
export default App;
