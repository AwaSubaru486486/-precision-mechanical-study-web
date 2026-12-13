import { useId, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowUpRight, Check, ChevronDown, ChevronRight, CornerDownRight } from "lucide-react";
import { chapterLabel, type ChapterData, type ChapterSummary, type Progress, type UpdateProgress } from "../course/data";
import { exercisePath, readingPath } from "../course/courseIndex";
import { useChapter } from "../course/useFile";
import { InlineMath } from "../reading/InlineMath";
import { useRoundSession } from "./RoundSession";
import { QuickRound } from "./QuickRound";
import { Formulas, Practice, ReviewChecks } from "./Recall";
import "./cram.css";

const titles={focus:"重点",formulas:"公式",types:"题型",checks:"易错",mine:"我的"};
type Tab = keyof typeof titles;
const two=(n:number)=>String(n).padStart(2,"0");

function ChapterPicker({chapters,current}:{chapters:ChapterSummary[];current:ChapterSummary}) {
  const [open,setOpen]=useState(false);
  const panelId=useId();
  const trigger=useRef<HTMLButtonElement>(null);
  const panel=useRef<HTMLElement>(null);
  function dismiss() {
    setOpen(false);
    trigger.current?.focus({preventScroll:true});
  }
  useLayoutEffect(()=>{
    if(!open) return;
    const list=panel.current!;
    const active=list.querySelector<HTMLAnchorElement>("[aria-current]")!;
    list.scrollTop=active.offsetTop-(list.clientHeight-active.offsetHeight)/2;
    active.focus({preventScroll:true});
    function outside(event:Event) {
      if(event.target instanceof Node && !list.parentElement?.contains(event.target)) setOpen(false);
    }
    const close=()=>setOpen(false);
    document.addEventListener("pointerdown",outside);
    window.addEventListener("hashchange",close);
    return ()=>{
      document.removeEventListener("pointerdown",outside);
      window.removeEventListener("hashchange",close);
    };
  },[open]);
  return <div className="chapter-picker"
    onBlur={e=>{if(e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);}}
    onKeyDown={e=>{
      if(open && e.key==="Escape") { e.preventDefault(); dismiss(); return; }
      if(!["ArrowDown","ArrowUp","Home","End"].includes(e.key)) return;
      if(!open && (e.key==="Home" || e.key==="End")) return;
      e.preventDefault();
      if(!open) { setOpen(true); return; }
      const links=Array.from(panel.current!.querySelectorAll("a"));
      const i=links.findIndex(link=>link===document.activeElement);
      const next=e.key==="Home"?0:e.key==="End"?links.length-1:i+(e.key==="ArrowDown"?1:-1);
      links[(next+links.length)%links.length].focus();
    }}>
    <button ref={trigger} type="button" aria-expanded={open} aria-controls={open?panelId:undefined}
      aria-label={"选择速览章节，当前为"+chapterLabel(current,true)} onClick={()=>setOpen(!open)}>
      <span>{chapterLabel(current)}</span><ChevronDown size={17} aria-hidden="true"/>
    </button>
    {open && <nav id={panelId} ref={panel} aria-label="速览章节">
      {chapters.map(c=>{
        const selected=c.id===current.id;
        return <a key={c.id} href={"#cram/"+c.id} aria-label={chapterLabel(c,true)}
          aria-current={selected?"page":undefined}
          onClick={event=>{
            if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            if(selected) event.preventDefault();
            dismiss();
          }}>
          <em aria-hidden="true">{two(c.number??0)}</em>
          <span>{c.title}</span>
          {selected && <Check size={19} strokeWidth={2.5} aria-hidden="true"/>}
        </a>;
      })}
    </nav>}
  </div>;
}

function Selector({tabs,selected,base}:{tabs:Tab[];selected:Tab;base:string}) {
  const held=useRef<{x:number;index:number}>();
  const [preview,set]=useState<number>();
  const active=tabs.indexOf(selected);
  const showing=preview??active;
  function move(e:PointerEvent<HTMLButtonElement>){
    if(!held.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const from=held.current;
    const step=e.currentTarget.clientWidth/(tabs.length+1);
    set(Math.min(tabs.length-1,Math.max(0,from.index+Math.round((e.clientX-from.x)/step))));
  }
  function go(i:number){
    location.hash=base+tabs[(i+tabs.length)%tabs.length];
  }
  return <button className="selector" aria-label={"切换速览栏目，当前为"+titles[selected]+"，点击下一栏或左右拖动"}
    onKeyDown={e=>{
      if(e.key==="ArrowRight"||e.key==="ArrowLeft"){
        e.preventDefault();
        go(active+(e.key==="ArrowRight"?1:-1));
      }
    }}
    onPointerDown={e=>{
      if(!e.isPrimary||e.button!==0)return;
      held.current={x:e.clientX,index:active};
      e.currentTarget.setPointerCapture(e.pointerId);
    }}
    onPointerMove={move}
    onPointerCancel={()=>{held.current=undefined;set(undefined);}}
    onClick={e=>{
      const dragged=held.current && e.detail && Math.abs(held.current.x-e.clientX)>7;
      go(dragged?showing:active+1);
      held.current=undefined;
      set(undefined);
    }}>
    <svg viewBox="-120 -120 240 240" aria-hidden="true">
      <g style={{transform:"rotate("+((showing-(tabs.length-1)/2)*48)+"deg)"}}>
        {Array.from({length:120},(_,i)=><path key={i} transform={"rotate("+i*3+")"}
          d={"M0 -112v"+(i%8===0?19:i%2===0?11:5)} stroke="currentColor" strokeWidth={i%8===0?2:1}/>)}
        <circle r="83" stroke="currentColor" strokeOpacity=".4" strokeWidth=".7" fill="none"/>
        <path d="M-6 -116L0 -90L6 -116Z" fill="#ffd394"/>
      </g>
    </svg>
    <span key={showing}>{two(showing+1)}<small>{titles[tabs[showing]]}</small></span>
  </button>;
}

function Personal({data,progress}:{data:ChapterData;progress:Progress}) {
  const lessons=data.sections.map(s=>({
    title:s.title, path:readingPath(data.id,s.id), note:progress.notes?.[data.id+"/"+s.id],
    complete:progress.completed[data.id+"/"+s.id], check:s.learning?.check.question,
  }));
  const exercises=data.questions.map(q=>({
    title:"习题 "+q.number, path:exercisePath(data.id,q.id), note:progress.answers[data.id+"/"+q.id],
    check:undefined,
  }));
  const all=[...lessons,...exercises];
  const mistakes=all.filter(r=>progress.mistakes?.[r.path]);
  const notes=all.filter(r=>r.note?.trim());
  const unfinished=lessons.filter(r=>!r.complete);
  return <section className="personal">
    <h2>待订正 <em>{mistakes.length}</em></h2>
    {mistakes.length===0 && <p>本章没有待订正的题。自测答错或在习题里点「加入错题」后，就能从这里回看。</p>}
    {mistakes.map(row=><a data-bookmark={row.check?"check":"answer"} href={"#"+row.path} key={row.path}>
      <span><strong>{row.title}</strong>{row.check && <span><InlineMath text={row.check}/></span>}</span><ArrowUpRight size={17}/>
    </a>)}
    <h2>笔记与解题记录 <em>{notes.length}</em></h2>
    {!notes.length && <p>你在本机写的笔记和解题记录会按小节与题号排列。</p>}
    {notes.map(row=><a data-bookmark={row.path.startsWith("read/")?"note":"answer"} href={"#"+row.path} key={row.path}>
      <span><strong>{row.title}</strong><span className="note-preview">{row.note}</span></span><ArrowUpRight size={17}/>
    </a>)}
    <h2>尚未标记学完 <em>{unfinished.length}</em></h2>
    {!unfinished.length && <p>本章各节都已标记学完。</p>}
    {unfinished.map(row=><a href={"#"+row.path} key={row.path}>{row.title}<ChevronRight size={17}/></a>)}
  </section>;
}

function Sheet({data,tab,progress}:{data:ChapterData;tab:Tab;progress:Progress}){
  const review=data.review;
  if(tab==="mine")return <Personal data={data} progress={progress}/>;
  if(tab==="formulas" && review?.formulas) return <Formulas items={review.formulas}/>;
  if(tab==="types") return <Practice chapter={data}/>;
  if(tab==="checks")return <section>
    {review && <><h2>易错点自检</h2><ReviewChecks items={review.checks}/></>}
    <h2>逐节辨析</h2>
    {data.sections.map(s=>s.learning && <details key={s.id}>
      <summary><InlineMath text={s.learning.check.question}/></summary>
      <p><InlineMath text={s.learning.check.explanation}/></p>
      <a href={"#"+readingPath(data.id,s.id)}>回到{s.title}<ArrowUpRight size={15}/></a>
    </details>)}
  </section>;
  return <section className="cram-focus">
    <h2>这一章，抓住什么？</h2>
    {data.sections.map((s,i)=>{
      const item=review?.roadmap.find(r=>r.sectionId===s.id);
      const core=item?.emphasis==="core";
      return <a href={"#"+readingPath(data.id,s.id)} key={s.id}>
        <em>{two(i+1)}</em>
        <span><strong>{s.title}</strong>
          {core && <b>重点</b>}
          <span><InlineMath text={item?.takeaway??s.learning?.keyIdea??s.learning?.goal??""}/></span>
        </span>
        <ArrowUpRight size={18}/>
      </a>;
    })}
  </section>;
}

type Records = {progress: Progress; update: UpdateProgress};

function Folio({data,progress,update,section}:Records & {data:ChapterData;section?:string}){
  const tabs:Tab[]=["focus"];
  if(data.review?.formulas) tabs.push("formulas");
  if(data.review?.practice) tabs.push("types");
  if(data.review?.checks || data.sections.some(s=>s.learning)) tabs.push("checks");
  tabs.push("mine");
  const tab=tabs.find(t=>t===section)??"focus";
  const base="cram/"+data.id+"/";
  return <div className="folio-desk">
    <aside>
      <Selector tabs={tabs} selected={tab} base={base}/>
      <div><p>{chapterLabel(data)}</p>{data.number!==null && <h2>{data.title}</h2>}
        <div className="cram-links">
          {data.review && <a href={"#review/"+data.id}><CornerDownRight size={15}/>章末复习</a>}
          <QuickRound data={data} update={update}/>
        </div>
      </div>
    </aside>
    <div className="folio-column">
      <nav aria-label="速览栏目">{tabs.map(t=><a href={"#"+base+t} key={t} aria-current={tab===t?"page":undefined}>
        {titles[t]}{t==="mine" && Object.keys(progress.mistakes??{}).some(k=>k.split("/")[1]===data.id) && <i/>}
      </a>)}</nav>
      <article key={tab}><Sheet data={data} progress={progress} tab={tab}/></article>
    </div>
  </div>;
}

export function Cram({chapters,progress,update,id,section}:Records & {chapters:ChapterSummary[];id?:string;section?:string}){
  const { saved } = useRoundSession();
  const [initial] = useState(() => saved?.origin === location.hash ? saved.chapterId : progress.last.split("/")[1]);
  const current=chapters.find(c=>c.id===(id||initial))??chapters.find(c=>c.number!==null)??chapters[0];
  const state=useChapter(current);
  return <main id="main" className="wrap cram">
    <header><h1><span className="route-title">考前速览</span></h1>
      {current && <ChapterPicker chapters={chapters} current={current}/>}
    </header>
    {!current?<p>当前还没有可复习的章节。</p>:state.value?
      <Folio key={current.id} data={state.value} progress={progress} update={update} section={section}/>:
      state.error?<p role="alert">本章读取失败。<button onClick={state.retry}>重新读取</button></p>:<p role="status">正在读取本章…</p>}
  </main>;
}
