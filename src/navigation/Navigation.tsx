import { Match, normalize, SearchPreview } from "./SearchPreview";
import { useLayoutEffect, useEffect, useRef, useState } from "react";
import { ArrowUpRight, BookOpen, Check, History, NotebookPen, Search, X } from "lucide-react";
import { chapterLabel, type ChapterSummary, type Progress } from "../course/data";
import { exercisePath, readingPath } from "../course/courseIndex";
import { exportStudyBackup, importStudyBackup, mergeStudyBackup, readStudyInk } from "../progress";
import { ThemeToggle } from "./ThemeToggle";
import "./navigation.css";

function Wheel() {
  return <svg viewBox="-20 -20 40 40" width="36" height="36" aria-hidden="true" fill="currentColor">
    {Array.from({ length: 14 }, (_, i) => (
      <path key={i} transform={`rotate(${360*i/14})`} d="M-3.9-19H1L4-8H.1Z"/>
    ))}
    <circle r="4.6"/>
  </svg>;
}

type Result = {
  path: string; title: string; context: string; detail?: string; status?: string;
  bookmark?: string; hasNote?: boolean;
};

function entries(chapters: ChapterSummary[], progress: Progress, query: string): Result[] {
  return chapters.flatMap(ch => {
    const chapter = chapterLabel(ch);
    const sections = ch.sections.map(s => ({
      path: readingPath(ch.id, s.id), title: s.title, context: chapter, detail: s.goal,
      hasNote: !!progress.notes?.[ch.id+"/"+s.id]?.trim(),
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
    const topics = query ? ch.sections.flatMap(s => (s.headings ?? []).flatMap((title,index) =>
      normalize(title).includes(query) ? [{
        path:readingPath(ch.id,s.id), title, bookmark:"heading-"+index,
        context:chapter+" / "+s.title+" / 第 "+String(index+1).padStart(2,"0")+" 段",
      }] : [])) : [];
    return [...sections, ...review, ...questions, ...topics];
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
      cursor.style.opacity = el ? "1" : "0";
      if (el) {
        const scale = el.offsetWidth / (cursor.offsetWidth || 1);
        cursor.style.transform = `translateX(${el.offsetLeft}px) scaleX(${scale})`;
      }
    };
    const reset = () => position(nav.querySelector("a:focus-visible") ?? nav.querySelector("[aria-current]"));
    const focus = (event: FocusEvent) => {
      if (event.target instanceof HTMLAnchorElement) position(event.target);
    };
    const hover = (event:PointerEvent) => {
      if (event.pointerType === "mouse" && event.target instanceof HTMLAnchorElement) position(event.target);
    };
    reset();
    const frame = requestAnimationFrame(() => cursor.setAttribute("data-ready",""));
    const size = new ResizeObserver(reset);
    size.observe(nav);
    nav.addEventListener("focusin",focus);
    nav.addEventListener("focusout",reset);
    nav.addEventListener("pointerover",hover);
    nav.addEventListener("pointerleave",reset);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      nav.removeEventListener("focusin",focus);
      nav.removeEventListener("focusout",reset);
      nav.removeEventListener("pointerover",hover);
      nav.removeEventListener("pointerleave",reset);
    };
  },[page]);
  const panel = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"history" | "search" | null>(null);
  const history = mode === "history";
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [backupStatus, setBackupStatus] = useState<{ text: string; error?: boolean }>();
  const backupFile = useRef<HTMLInputElement>(null);
  const home = page === "home";
  function open(records: boolean) {
    setMode(records ? "history" : "search");
    setQuery("");
    setActive(0);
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
    if (mode === "search") input.current?.focus({ preventScroll:true });
  }, [mode]);
  const term = history ? "" : normalize(query);
  const all = mode ? entries(chapters, progress, term) : [];
  function rank(item: Result) {
    const title = normalize(item.title);
    if (title === term || title === "习题"+term) return 0;
    return title.includes(term) ? 1 : 2;
  }
  const matches = history
    ? all.filter(s => s.status || s.path === progress.last).sort((a,b) =>
      Number(b.path === progress.last) - Number(a.path === progress.last))
    : all.filter(s => [s.title, s.context, s.detail].some(text=>text && normalize(text).includes(term)))
      .sort((a,b)=>rank(a)-rank(b));
  const current = matches[active];
  const preview = !history && !!term && current;
  function downloadBackup() {
    try {
      const backup = new Blob([exportStudyBackup(progress, readStudyInk())], { type: "application/json" });
      const url = URL.createObjectURL(backup);
      const link = document.createElement("a");
      link.href = url;
      link.download = "precision-study-backup.json";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setBackupStatus({ text: "学习记录备份已导出。" });
    } catch (error) {
      setBackupStatus({ text: error instanceof Error ? error.message : "无法导出学习记录。", error: true });
    }
  }
  async function uploadBackup(file?: File) {
    if (!file) return;
    try {
      if (file.size > 8 * 1024 * 1024) throw new Error("备份文件超过 8 MB 上限，无法导入。");
      const backup = importStudyBackup(await file.text());
      if (!window.confirm("将合并备份中的学习记录。已有笔记、答案和笔迹优先，不会删除现有内容。继续导入？")) return;
      const addedInk = await mergeStudyBackup(backup);
      setBackupStatus({ text: `备份已导入；新增 ${addedInk} 组题图笔迹，现有记录已保留。` });
    } catch (error) {
      setBackupStatus({ text: error instanceof Error ? error.message : "无法导入学习记录。", error: true });
    } finally {
      if (backupFile.current) backupFile.current.value = "";
    }
  }
  useLayoutEffect(()=>{
    if (mode==="search") panel.current?.querySelector<HTMLElement>(".finder-list")?.scrollTo(0,0);
  },[mode,term]);
  function move(index:number) {
    setActive(index);
    panel.current?.querySelectorAll(".finder-row")[index]?.scrollIntoView({block:"nearest"});
  }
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
          <ThemeToggle />
        </div>
      </div>
    </header>
    <dialog ref={panel} onClose={() => setMode(null)} className="finder" aria-label={history ? "学习记录" : "搜索课程"}
      onClick={e => { if (e.target === panel.current) panel.current.close(); }}>
      {mode && <div>
        <header>
          {history ? <><History/><h2>学习记录</h2></> : <><Search/><input autoFocus ref={input} type="search" aria-label="搜索课程"
            value={query} placeholder="搜索小节、知识点或题号" onChange={e => {setQuery(e.target.value);setActive(0);}}
            aria-controls="finder-results" aria-activedescendant={current ? "match-"+active : undefined}
            onKeyDown={e => {
              if (e.nativeEvent.isComposing || !matches.length || e.altKey || e.metaKey || e.ctrlKey) return;
              if (e.key === "Enter") {
                e.preventDefault();
                panel.current?.querySelector<HTMLAnchorElement>("#match-"+active)?.click();
              } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                move((active+(e.key==="ArrowDown"?1:-1)+matches.length)%matches.length);
              }
            }}/>
            {query && <button className="finder-clear" onClick={()=>{setQuery("");setActive(0);input.current?.focus();}}>清空</button>}</>}
          <button aria-label="关闭" onClick={() => panel.current?.close()}><X size={20}/></button>
        </header>
        <div className="finder-content" data-preview={preview?true:undefined}>
        <div className="finder-list" id="finder-results">
          <p role="status">{history ? "本机保存的学习进度与解题记录" : matches.length + " 个结果"}{!history && matches.length>0 && <span className="finder-hint">↑ ↓ 选择　↵ 打开</span>}</p>
          {history && <div className="finder-backup">
            <button type="button" onClick={downloadBackup}>导出记录</button>
            <button type="button" onClick={() => backupFile.current?.click()}>导入记录</button>
            <input ref={backupFile} type="file" accept="application/json,.json" aria-label="选择学习记录备份文件"
              onChange={event => void uploadBackup(event.currentTarget.files?.[0])}/>
            {backupStatus && <span role={backupStatus.error ? "alert" : "status"}>{backupStatus.text}</span>}
          </div>}
          {matches.map((item,i) => {
            const note = history && item.hasNote;
            const status = item.path === progress.last && !item.bookmark ? "上次学习" : item.status;
            return <div className="finder-row" key={item.path + (item.bookmark ?? "")}>
              <a id={"match-"+i} data-active={!history && i===active || undefined}
                onPointerMove={e=>{if(!history && e.pointerType==="mouse" && (e.movementY || e.movementX))setActive(i);}}
                onFocus={()=>{if(!history)setActive(i);}} href={"#" + item.path} data-bookmark={item.bookmark ?? "start"} onClick={() => panel.current?.close()}>
                {item.path.startsWith("exercise/") ? <NotebookPen size={18}/> : <BookOpen size={18}/>}
                <span><strong><Match text={item.title} term={term}/></strong><small><Match text={item.context} term={term}/></small>
                  {term && item.detail && normalize(item.detail).includes(term) &&
                    <small><Match text={item.detail} term={term}/></small>}
                </span>
                {status && !(note && status === "有笔记") && <em><Check size={14}/>{status}</em>}
                {!note && <ArrowUpRight size={17}/>}
              </a>
              {note && <a className="note-link" href={"#"+item.path} data-bookmark="note"
                onClick={()=>panel.current?.close()}><NotebookPen size={15}/>有笔记</a>}
            </div>;
          })}
          {!matches.length && <p>{history ? "开始研读后，可以从这里回到上次的位置。" : "没有找到相关内容，试试「力」或「1-3」。"}</p>}
        </div>
        {preview && <SearchPreview hit={preview} chapters={chapters} term={term}/>}
        </div>
      </div>}
    </dialog>
  </>;
}
