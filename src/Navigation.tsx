import { useLayoutEffect, useEffect, useRef, useState } from "react";
import { ArrowUpRight, BookOpen, Check, History, NotebookPen, Search, X } from "lucide-react";
import { chapterLabel, type ChapterSummary, type Progress } from "./data";
import { exercisePath, readingPath } from "./courseIndex";
import "./navigation.css";

function Wheel() {
  return <svg viewBox="-20 -20 40 40" width="36" height="36" aria-hidden="true" fill="currentColor">
    {Array.from({ length: 14 }, (_, i) => (
      <path key={i} transform={`rotate(${360*i/14})`} d="M-3.9-19H1L4-8H.1Z"/>
    ))}
    <circle r="4.6"/>
  </svg>;
}

function entries(chapters: ChapterSummary[], progress: Progress) {
  return chapters.flatMap(ch => {
    const chapter = chapterLabel(ch);
    const sections = ch.sections.map(s => ({
      path: readingPath(ch.id, s.id), title: s.title, context: chapter, detail: s.goal,
      status: progress.mistakes?.[readingPath(ch.id,s.id)] ? "自测待订正" :
        progress.notes?.[ch.id+"/"+s.id]?.trim() ? "有笔记" : progress.completed[ch.id + "/" + s.id] ? "已学完" : "",
    }));
    const questions = ch.questions.map(q => ({
      path: exercisePath(ch.id, q.id), title: "习题 " + q.number,
      context: ch.sections.find(s => s.id === q.sectionId)?.title || chapter,
      detail: chapter, status: progress.mistakes?.[exercisePath(ch.id,q.id)] ? "错题" :
        progress.answers[ch.id + "/" + q.id]?.trim() ? "已有记录" : "",
    }));
    const review = ch.hasReview ? [{ path: "review/" + ch.id, title: "章末复习", context: chapterLabel(ch, true), status: "", detail: "" }] : [];
    return [...sections, ...review, ...questions];
  });
}

export function Navigation({ page, chapters, progress }: {
  page: string; chapters: ChapterSummary[]; progress: Progress;
}) {
  const index = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const cursor = index.current!;
    const nav = cursor.parentElement!;
    const position = (el: HTMLElement | null) => {
      cursor.style.transform = el ? `translateX(${el.offsetLeft}px) scaleX(${el.offsetWidth/100})` : "scaleX(0)";
    };
    const reset = () => position(nav.querySelector("[aria-current]"));
    const hover = (event:PointerEvent) => {
      if (event.pointerType === "mouse" && event.target instanceof HTMLAnchorElement) position(event.target);
    };
    reset();
    const frame = requestAnimationFrame(() => cursor.setAttribute("data-ready",""));
    const size = new ResizeObserver(reset);
    size.observe(nav);
    nav.addEventListener("pointerover",hover);
    nav.addEventListener("pointerleave",reset);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      nav.removeEventListener("pointerover",hover);
      nav.removeEventListener("pointerleave",reset);
    };
  },[page]);
  const panel = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"history" | "search" | null>(null);
  const history = mode === "history";
  const [query, setQuery] = useState("");
  const home = page === "home";
  function open(records: boolean) {
    setMode(records ? "history" : "search");
    setQuery("");
  }
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        open(false);

      }
    }
    const close = () => panel.current?.close();
    window.addEventListener("keydown", shortcut);
    window.addEventListener("hashchange", close);
    return () => {
      window.removeEventListener("keydown", shortcut);
      window.removeEventListener("hashchange", close);
    };
  }, []);
  useEffect(() => {
    if (mode) panel.current?.showModal();
    if (mode === "search") input.current?.focus();
  }, [mode]);
  const all = mode ? entries(chapters, progress) : [];
  const matches = history
    ? all.filter(s => s.status || s.path === progress.last).sort((a,b) =>
      Number(b.path === progress.last) - Number(a.path === progress.last))
    : all.filter(s => [s.title, s.context, s.detail].join(" ").includes(query.trim()));
  return <>
    <header className={"mast" + (home ? " cover-mast" : "")}>
      <div className="wrap mast-inner">
        <a className="brand" href="#home" aria-label="Precision Mechanical Design">
          <Wheel/><span lang="en">Precision Mechanical Design</span>
        </a>
        <nav aria-label="主导航">
          {[["home","学习总览"],["library","章节目录"],["exercises","习题册"],["cram","考前速览"]].map(([link,title]) =>
            <a key={link} aria-current={page === link ? "page" : undefined} href={"#" + link}>{title}</a>)}
          <i ref={index} aria-hidden="true" className="nav-index"/>
        </nav>
        <div className="tools">
          <button type="button" aria-label="搜索课程" title="搜索课程 (Ctrl / ⌘ K)" onClick={() => open(false)}>
            <Search size={20}/><kbd>⌘ K</kbd>
          </button>
          <button type="button" aria-label="学习记录" onClick={() => open(true)}>
            <History size={20}/><span>学习记录</span>
          </button>
        </div>
      </div>
    </header>
    <dialog ref={panel} onClose={() => setMode(null)} className="finder" aria-label={history ? "学习记录" : "搜索课程"}
      onClick={e => { if (e.target === panel.current) panel.current.close(); }}>
      {mode && <div>
        <header>
          {history ? <><History/><h2>学习记录</h2></> : <><Search/><input autoFocus ref={input} type="search" aria-label="搜索课程"
            value={query} placeholder="搜索小节、知识点或题号" onChange={e => setQuery(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.nativeEvent.isComposing) panel.current?.querySelector("a")?.click(); }}/></>}
          <button aria-label="关闭" onClick={() => panel.current?.close()}><X size={20}/></button>
        </header>
        <div className="finder-list">
          <p role="status">{history ? "本机保存的学习进度与解题记录" : matches.length + " 个结果"}</p>
          {matches.map(item => <a href={"#" + item.path} key={item.path} onClick={() => panel.current?.close()}>
            {item.path.startsWith("exercise/") ? <NotebookPen size={18}/> : <BookOpen size={18}/>}
            <span><strong>{item.title}</strong><small>{item.context}</small></span>
            {item.path === progress.last ? <em>上次学习</em> : item.status && <em><Check size={14}/>{item.status}</em>}
            <ArrowUpRight size={17}/>
          </a>)}
          {!matches.length && <p>{history ? "开始研读后，可以从这里回到上次的位置。" : "没有找到相关内容，试试「力」或「1-3」。"}</p>}
        </div>
      </div>}
    </dialog>
  </>;
}
