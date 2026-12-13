import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Copy, Highlighter, PenLine, X } from "lucide-react";
import type { Progress, UpdateProgress } from "../course/data";
import { restoreMarks, selectedProse } from "./readingMarks";
import "./readingSelection.css";

function place(box:HTMLElement,range:Range,editing:boolean) {
  const rect=range.getBoundingClientRect();
  const view=window.visualViewport;
  const x=view?.offsetLeft ?? 0, y=view?.offsetTop ?? 0;
  const right=x+(view?.width ?? innerWidth), bottom=y+(view?.height ?? innerHeight);
  box.style.visibility=!editing && (rect.bottom<y || rect.top>bottom) ? "hidden" : "";
  const gap=matchMedia("(pointer:coarse)").matches?30:9;
  const above=rect.top-box.offsetHeight-gap;
  const below=rect.bottom+gap;
  const top=above>y && (gap===9 || below+box.offsetHeight>bottom) ? above : below;
  box.style.left=Math.max(x+8,Math.min(right-box.offsetWidth-8,rect.left+(rect.width-box.offsetWidth)/2))+"px";
  box.style.top=Math.max(y+8,Math.min(bottom-box.offsetHeight-8,top))+"px";
}

type Props={pages:RefObject<HTMLElement>;noteKey:string;progress:Progress;update:UpdateProgress};
export function ReadingSelection({pages,noteKey,progress,update}:Props) {
  const [selection,setSelection]=useState<ReturnType<typeof selectedProse>>();
  const [marks,setMarks]=useState<ReturnType<typeof restoreMarks>>([]);
  const [draft,setDraft]=useState<string>();
  const [message,setMessage]=useState("");
  const box=useRef<HTMLDivElement>(null);
  const editing=draft!==undefined;
  const marked=selection && progress.highlights?.[selection.key];
  const previous=progress.notes?.[noteKey] ?? "";

  useEffect(()=>{
    const items=restoreMarks(pages.current!,noteKey,progress.highlights);
    setMarks(items);
    if (!CSS.highlights || typeof Highlight==="undefined") return;
    const highlight=new Highlight(...items.flatMap(item=>item.range?[item.range]:[]));
    CSS.highlights.set("study-mark",highlight);
    return ()=>{CSS.highlights.delete("study-mark");};
  },[pages,noteKey,progress.highlights]);

  function dismiss() {
    setDraft(undefined);
    setSelection(undefined);
    window.getSelection()?.removeAllRanges();
  }
  useEffect(()=>{
    let frame=0;
    function read() {
      if (editing || box.current?.contains(document.activeElement)) return;
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>setSelection(pages.current && !document.querySelector("dialog[open]")
        ? selectedProse(pages.current,noteKey) : undefined));
    }
    function keydown(event:KeyboardEvent) {
      if (!box.current || document.querySelector("dialog[open]")) return;
      if (event.key==="Escape") dismiss();
      if (event.key==="Tab" && !editing && !box.current.contains(document.activeElement)) {
        event.preventDefault();
        box.current.querySelector("button")?.focus({preventScroll:true});
      }
    }
    document.addEventListener("selectionchange",read);
    document.addEventListener("keydown",keydown);
    return ()=>{
      cancelAnimationFrame(frame);
      document.removeEventListener("selectionchange",read);
      document.removeEventListener("keydown",keydown);
    };
  },[pages,noteKey,editing]);

  useLayoutEffect(()=>{
    if (!selection) return;
    const reposition=()=>{if (box.current) place(box.current,selection.range,editing);};
    reposition();
    const resize=new ResizeObserver(reposition);
    resize.observe(box.current!);
    const view=window.visualViewport;
    window.addEventListener("scroll",reposition,{passive:true});
    window.addEventListener("resize",reposition);
    view?.addEventListener("resize",reposition);
    view?.addEventListener("scroll",reposition);
    return ()=>{
      resize.disconnect();
      window.removeEventListener("scroll",reposition);
      window.removeEventListener("resize",reposition);
      view?.removeEventListener("resize",reposition);
      view?.removeEventListener("scroll",reposition);
    };
  },[selection,editing]);

  useEffect(()=>{
    if (!message) return;
    const timer=setTimeout(()=>setMessage(""),1800);
    return ()=>clearTimeout(timer);
  },[message]);

  function save() {
    if (!selection) return;
    const text=[previous,"「"+selection.text+"」",draft?.trim()].filter(Boolean).join("\n");
    update({type:"notes",key:noteKey,text,previous});
    setMessage("已加入小节笔记");
    dismiss();
  }
  async function copy() {
    if (!selection) return;
    try {
      await navigator.clipboard.writeText(selection.text);
      setMessage("已复制");
      dismiss();
    } catch {setMessage("请使用系统复制功能");}
  }
  function jump(range:Range) {
    window.scrollBy({top:range.getBoundingClientRect().top-innerHeight*.38});
    const selection=window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range.cloneRange());
  }

  return <>
    {!!marks.length && <details className="reading-marks">
      <summary>本节标记 · {marks.length}</summary>
      {marks.map(({key,text,range})=><div key={key}>
        {range ? <button onClick={()=>jump(range)}>{text}</button> : <span>{text}（原文已调整）</span>}
        <button aria-label="删除标记" onClick={()=>update({type:"highlights",key,checked:false})}><X size={16}/></button>
      </div>)}
    </details>}
    {createPortal(<>
      {selection && <div ref={box} className="selection-tools" role="group" aria-label="选中文字">
        {editing ? <form onSubmit={e=>{e.preventDefault();save();}}>
          <blockquote>{selection.text}</blockquote>
          <textarea aria-label="摘录笔记" placeholder="记下想法，或直接保存摘录" autoFocus value={draft} onChange={e=>setDraft(e.target.value)}/>
          <button type="button" onClick={dismiss}>取消</button>
          <button type="submit">保存到笔记</button>
        </form> : <div onMouseDown={e=>e.preventDefault()}>
          <button onClick={()=>setDraft("")}><PenLine size={16}/>记笔记</button>
          <button onClick={()=>{
            update({type:"highlights",key:selection.key,checked:!marked});
            setMessage(marked?"已取消标记":"已加入本节标记");
            dismiss();
          }}><Highlighter size={16}/>{marked?"取消标记":"标记"}</button>
          <button onClick={copy}><Copy size={16}/>复制</button>
        </div>}
      </div>}
      {message && <div role="status" className="selection-message">{message}</div>}
    </>,document.body)}
  </>;
}
