import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { indexCourse } from "./course/courseIndex";
import { usePageEffects } from "./navigation/usePageEffects";
import { Navigation } from "./navigation/Navigation";
import { Missing } from "./Missing";
import { LibraryBig, RotateCcw } from "lucide-react";
import { Directory } from "./library/Library";
import { useCatalog } from "./course/useFile";
import { createProgressStore } from "./progress";
import { useStudyRoute } from "./navigation/useStudyRoute";
import { AssemblyHero } from "./assembly/AssemblyHero";
import { OpeningLoader } from "./assembly/OpeningLoader";

const sample = import.meta.env.MODE === "sample";

function App() {
  const catalogState = useCatalog();
  const catalog = catalogState.value;
  const index = useMemo(() => catalog && indexCourse(catalog), [catalog]);
  const navigation = useStudyRoute(index);
  const { route, from, view } = navigation;
  const { surface, edges } = usePageEffects(navigation);
  const [store] = useState(createProgressStore);
  const { progress, issue } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const page = route.split("/")[0];
  const chapters = catalog?.chapters ?? [];
  const [opening, setOpening] = useState<"first" | "replay" | null>(
    () => document.documentElement.dataset.intro && route === "home" ? "first" : null,
  );
  const [expired, setExpired] = useState(false);
  const [take, setTake] = useState(0);
  const finish = useCallback((timeout: boolean) => {
    setOpening(null);
    setExpired(timeout);
    delete document.documentElement.dataset.intro;
  }, []);
  function replay() {
    window.scrollTo({ top: 0, behavior: "instant" });
    setTake(value => value + 1);
    setOpening("replay");
  }
  useEffect(() => {
    if (view?.kind === "study" || view?.kind === "review")
      store.update({ type: "visit", path: route });
  }, [view, route, store]);

  const previousLesson = index?.position.get(from);
  const currentLesson = index?.position.get(route);
  const entry = previousLesson !== undefined && currentLesson !== undefined
    ? currentLesson < previousLesson ? "previous" : "next"
    : from ? "open" : "initial";
  const first = index?.lessons[0];
  const last = index?.resumable.has(progress.last) ? progress.last : undefined;
  const directory = <Directory chapters={chapters} planned={catalog?.planned} progress={progress} home={page === "home"}/>;
  let body;
  if (catalogState.error || view?.kind === "error" || (expired && !catalog))
    body = (
      <main id="main" className="wrap notice">
        <h1>课程文件读取失败</h1>
        <button className="action" onClick={() => {
          if (view?.kind === "error") window.location.reload();
          else { setExpired(false); catalogState.retry(); }
        }}>
          重新读取
        </button>
      </main>
    );
  else if (opening && !view)
    body = null;
  else if (!catalog || !index || !view)
    body = (
      <main id="main" className="wrap notice" role="status">
        正在读取课程…
      </main>
    );
  else if (view.kind === "cram")
    body = <view.Page chapters={chapters} progress={progress} update={store.update} id={view.cid} section={view.tab}/>;
  else if (view.kind === "lab")
    body = <view.Page chapter={view.chapter} key={route} plan={view.plan}
      back={from==="home" || from.startsWith("read/") || from.startsWith("review/") ? from : "library"}/>;
  else if (view.kind === "review")
    body = <view.Page key={route} chapter={view.data} review={view.review} />;
  else if (view.kind === "study") {
    body = <view.Page key={route} data={view.data} sections={index.lessons} experiment={view.experiment} plate={view.guide}
      id={view.id} exercise={view.exercise}
      progress={progress} update={store.update} />;
  } else if (view.kind === "home")
    body = (
      <main id="main">
        <AssemblyHero key={take} opening={!!opening} href={"#" + (last ?? first?.path ?? "library")}
          action={last ? "继续学习" : first ? "开始研读" : "查看目录"} />
        <div className="wrap dashboard">
          {directory}
        </div>
      </main>
    );
  else if (view.kind === "library")
    body = <main key={route} id="main" className="wrap listing">
      {directory}
      {!!catalog.editions.length && <details className="edition-info">
        <summary>教材说明</summary>
        {catalog.editions.map(ed => <p key={ed.id}>《{ed.title}》 {ed.edition}</p>)}
      </details>}
    </main>;
  else if (view.kind === "exercises")
    body = <view.Page chapters={chapters} progress={progress} initial={navigation.place?.workbook}/>;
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
          (page === "read" || page === "review") ? "library" : page === "exercise" ? "exercises" : page
        }
      />
      {issue && (
        <p role="status" className="wrap">{issue === "damaged"
          ? "无法读取本机学习记录。已保留原数据，本次记录仅在当前页面保留。"
          : "浏览器存储不可用，本次记录仅在当前页面保留。"}</p>
      )}
      <div ref={surface} className="route-content" data-entry={entry}>{body}</div>
      <footer className="wrap" style={{visibility:opening ? "hidden" : undefined}}>
        <span>
          <LibraryBig size={15} />
          精密机械设计
        </span>
        {view?.kind === "home" && <button className="intro-replay" type="button" onClick={replay}>
          <RotateCcw size={16}/>重播开屏
        </button>}
        {sample ? <span>试用样例 · 合成数据</span> : <span className="edition-stamp">V4</span>}
      </footer>
      <div ref={edges} className="scroll-edges" aria-hidden="true" />
      {opening && <OpeningLoader mounted={view?.kind === "home"} replay={opening === "replay"}
        failed={!!catalogState.error || view?.kind === "error"} finish={finish}/>}
    </>
  );
}
export default App;
