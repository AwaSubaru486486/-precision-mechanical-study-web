import { useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from "lucide-react";
import { chapterLabel, type ChapterSummary } from "../course/data";
import { Projection } from "./Projection";
import type { Scene } from "../chapters";
import "./studio.css";

// The document scroll offset is the single playhead. Stopping the motor leaves the
// illustration exactly where it is, and any ordinary user input releases it.
function useSequence(end:number) {
  const rail=useRef<HTMLElement>(null);
  const [t,paint]=useState(0);
  const [playing,play]=useState(false);
  const jump=useRef<(index:number)=>void>(()=>{});
  useLayoutEffect(()=>{
    const box=rail.current!;
    const surface=box.firstElementChild as HTMLElement;
    const simple=matchMedia("(prefers-reduced-motion: reduce)");
    let origin=0, distance=1, draw=0, motor=0;
    const run=()=>Math.max(0,Math.min(end,(scrollY-origin)*end/distance));
    function render(){
      draw=0;
      const at=run();
      paint(simple.matches?Math.round(at):Math.round(at*300)/300);
    }
    function schedule(){ if(!draw) draw=requestAnimationFrame(render); }
    function measure(){
      origin=box.getBoundingClientRect().top+scrollY;
      distance=Math.max(1,box.offsetHeight-surface.offsetHeight);
      render();
    }
    function stop(){
      cancelAnimationFrame(motor);
      motor=0;
      play(false);
    }
    function seek(value:number){
      scrollTo({top:origin+value*distance/end,behavior:"instant"});
    }
    function go(to:number){
      stop();
      const auto=to===-1;
      if (auto && run()>end-.04) seek(0);
      const from=run();
      if (!auto && simple.matches) { seek(to); return; }
      if (auto) play(true);
      const start=performance.now();
      const duration=auto?(end-from)*3600:Math.min(740,250+Math.abs(from-to)*145);
      function tick(now:number){
        const r=Math.min(1,(now-start)/duration);
        if(auto) {
          const raw=from+(end-from)*r;
          const part=raw%1;
          // Pause on each labelled result before the next transformation.
          const startPart=Math.floor(raw)===Math.floor(from)?from%1:0;
          const ease=Math.max(0,Math.min(1,(part-startPart)/(1-startPart)/.65));
          const pos=Math.floor(raw)+startPart+(1-startPart)*ease*ease*(3-2*ease);
          seek(simple.matches?Math.round(pos):pos);
        } else {
          seek(from+(to-from)*r*r*(3-2*r));
        }
        if (r<1) motor=requestAnimationFrame(tick);
        else {seek(auto?end:to); stop();}
      }
      motor=requestAnimationFrame(tick);
    }
    jump.current=(index)=>index===-2?stop():go(index);
    measure();
    const observer=new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(surface);
    const events=["wheel","pointerdown","touchstart","keydown","pagehide"];
    for (const name of events) window.addEventListener(name,stop,{passive:true});
    const visibility=()=>{ if(document.hidden)stop(); };
    document.addEventListener("visibilitychange",visibility);
    simple.addEventListener("change",measure);
    window.addEventListener("scroll",schedule,{passive:true});
    return ()=>{
      observer.disconnect();
      cancelAnimationFrame(draw);
      cancelAnimationFrame(motor);
      for (const name of events) window.removeEventListener(name,stop);
      document.removeEventListener("visibilitychange",visibility);
      window.removeEventListener("scroll",schedule);
      simple.removeEventListener("change",measure);
    };
  },[end]);
  return {t,playing,rail,jump:(i:number)=>jump.current(i)};
}

export function Studio({chapter,plan,back}: {chapter:ChapterSummary;plan:Scene;back:string}) {
  const end=plan.frames.length-1;
  const {rail,t,playing,jump}=useSequence(end);
  const index=Math.round(t);
  const section=chapter.sections.find(s=>s.id===plan.lesson);
  return <main ref={rail} className="studio" id="main">
    <div className="studio-page wrap">
      <header>
        <a href={"#"+back}><ArrowLeft size={18}/>返回{back==="home"?"学习总览":back.startsWith("read/")?"正文":back.startsWith("review/")?"章末复习":"章节目录"}</a>
        <span>{chapterLabel(chapter)}　/　{plan.name}</span>
        <a href={section?"#read/"+chapter.id+"/"+section.id:"#library"}>进入研读<ArrowRight size={18}/></a>
      </header>
      <div className="studio-content">
        <div className="studio-text">
          <h1>{plan.subtitle}</h1>
          <div className="step-narrative" key={index} aria-live="polite">
            <h2><em>{String(index+1).padStart(2,"0")}</em>{plan.frames[index][0]}</h2>
            <p>{plan.frames[index][1]}</p>
          </div>
        </div>
        <div className="studio-object">
          <span className="studio-glyph" aria-hidden="true" style={{opacity:Math.max(0,1-t*1.45)}}>{plan.glyph}</span>
          <Projection t={t} plan={plan}/>
        </div>
      </div>
      <nav aria-label="演示步骤">
        <div className="studio-keys">
          <button className="studio-play" aria-label={playing?"暂停演示":index===end?"重新演示":"自动演示"}
            onPointerDown={e=>e.stopPropagation()} onTouchStart={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()}
            onClick={()=>jump(playing?-2:-1)}>
            {playing?<Pause size={18}/>:index===end?<RotateCcw size={18}/>:<Play size={18}/>}
          </button>
          <span>{playing?"演示中":index===end?"重新演示":<><ArrowDown size={15}/>滚动或播放</>}</span>
          <button disabled={!index} aria-label="上一步" onClick={()=>jump(index-1)}><ChevronLeft/></button>
          <button disabled={index===end} aria-label="下一步" onClick={()=>jump(index+1)}><ChevronRight/></button>
        </div>
        <div className="studio-steps">{plan.frames.map(([title],i)=>
          <button aria-current={i===index?"step":undefined} onClick={()=>jump(i)} aria-label={title} key={title}>
            <b>{String(i+1).padStart(2,"0")}</b><span>{title}</span>
          </button>)}</div>
      </nav>
    </div>
  </main>;
}
