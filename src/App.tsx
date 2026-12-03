import { useEffect, useState } from "react";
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
  readData,
  loadProgress,
  saveProgress,
  type ChapterData,
  type CourseCatalog,
} from "./data";
import { Study, Missing, readingPath, exercisePath } from "./Study";
import cover from "./assets/micrometer.webp";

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
const locationPath = () => window.location.hash.slice(1) || "home";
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
  const [route, setRoute] = useState(locationPath);
  const [progress, setProgress] = useState(loadProgress);
  const [memoryOnly, setMemoryOnly] = useState(false);
  useEffect(() => {
    const change = () => {
      setRoute(locationPath());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    setMemoryOnly(!saveProgress(progress));
  }, [progress]);
  const [page, cid, id, extra] = route.split("/");
  const catalogState = useFile<CourseCatalog>("catalog.json");
  const catalog = catalogState?.value;
  const chapters = catalog?.chapters ?? [];
  const detail = page === "read" || page === "exercise";
  const chapter = chapters.find((c) => c.id === cid);
  const chapterState = useFile<ChapterData>(detail ? chapter?.file : undefined);
  const lessons = chapters.flatMap((c) =>
    c.sections.map((s) => ({ ...s, ch: c, path: readingPath(c.id, s.id) })),
  );
  const exercises = chapters.flatMap((c) =>
    c.questions.map((q) => ({ ...q, ch: c, path: exercisePath(c.id, q.id) })),
  );
  const last = [...lessons, ...exercises].find(
    (item) => item.path === progress.last,
  );
  const validDetail =
    detail &&
    !extra &&
    (page === "read" ? lessons : exercises).some((s) => s.path === route);
  useEffect(() => {
    if (validDetail && chapterState?.value)
      setProgress((old) =>
        old.last === route ? old : { ...old, last: route },
      );
  }, [validDetail, route, chapterState?.value]);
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
          <div className="chapter-number" aria-label={"第 " + c.number + " 章"}>
            {String(c.number).padStart(2, "0")}
          </div>
          <div className="chapter-copy">
            <small>章节</small>
            <h3>{c.title}</h3>
            {c.sections.map((s) => (
              <a href={"#" + readingPath(c.id, s.id)} key={s.id}>
                <BookOpen size={15} />
                {s.title}
                {progress.completed[c.id + "/" + s.id] ? (
                  <Check size={15} />
                ) : (
                  <ArrowUpRight size={15} />
                )}
              </a>
            ))}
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
  else if (!catalog || (detail && chapter && !chapterState))
    body = (
      <main id="main" className="wrap notice" role="status">
        正在读取课程…
      </main>
    );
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
        <section className="cover">
          <div className="wrap spread">
            <div className="cover-type">
              <h1>
                精密机械
                <br />
                设计<span>（上）</span>
              </h1>
              <div className="translation" lang="en">
                Precision Mechanical Design
              </div>
              <p>
                {sample
                  ? "试读「" +
                    (first?.title ?? "课程样例") +
                    "」，在图上改变参数，再用一道练习检验理解。"
                  : "按章节研读机构、公式与图解，随手记下解题过程。"}
              </p>
              <a
                className="action"
                href={"#" + (last?.path ?? first?.path ?? "library")}
              >
                {last ? "继续学习" : first ? "开始研读" : "查看目录"}
                <ArrowRight size={18} />
              </a>
            </div>
            <div className="cover-image">
              <img src={cover} alt="" fetchPriority="high" />
            </div>
          </div>
        </section>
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
      <main id="main" className="wrap listing">
        <h1>章节目录</h1>
        <p>
          {chapters.length} 章 · {lessons.length} 个小节
        </p>
        {directory}
      </main>
    );
  else if (route === "exercises")
    body = (
      <main id="main" className="wrap listing">
        <h1>习题册</h1>
        <p>共 {exercises.length} 道习题</p>
        {chapters
          .filter((c) => c.questions.length)
          .map((c) => (
            <section key={c.id}>
              <h2>
                第 {c.number} 章 · {c.title}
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
          page === "read" ? "library" : page === "exercise" ? "exercises" : page
        }
      />
      {memoryOnly && (
        <p role="status">浏览器存储不可用，本次记录仅在当前页面保留。</p>
      )}
      {body}
      <footer className="wrap">
        <span>
          <LibraryBig size={15} />
          精密机械设计（上）
        </span>
        {sample && <span>试用样例 · 合成数据</span>}
      </footer>
    </>
  );
}
export default App;
