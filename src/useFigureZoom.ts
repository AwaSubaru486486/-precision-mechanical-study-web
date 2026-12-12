import { useRef } from "react";

// Animate the image only. The SVG drawing surface keeps its final geometry, so
// an immediate pen stroke maps to exactly the same coordinates as a later one.
export function useFigureZoom() {
  const dialog=useRef<HTMLDialogElement>(null);
  const thumbnail=useRef<HTMLButtonElement>(null);
  const motion=useRef<Animation>();
  const closing=useRef(false);
  function interrupt(){
    if(!closing.current) motion.current?.cancel();
  }
  function change(out:boolean) {
    const panel=dialog.current;
    if(!panel || closing.current) return;
    interrupt();
    if(!out) panel.showModal();
    const picture=panel.querySelector<HTMLElement>(".ink-paper img");
    const start=thumbnail.current?.querySelector("img")?.getBoundingClientRect();
    const end=picture?.getBoundingClientRect();
    if(!picture || !start?.width || !end?.width || !end.height || !start.height ||
      !picture.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if(out)panel.close();
      return;
    }
    const dx=start.x+start.width/2-end.x-end.width/2;
    const dy=start.y+start.height/2-end.y-end.height/2;
    const scale=Math.min(start.width/end.width,start.height/end.height);
    const small={transform:"translate("+dx+"px,"+dy+"px) scale("+scale+")",opacity:.48};
    const large={transform:"none",opacity:1};
    closing.current=out;
    if(out) panel.dataset.closing="";
    const sequence=picture.animate(out?[large,small]:[small,large],{
      id:"figure-zoom",duration:out?170:320,easing:out?"ease-in":"cubic-bezier(.18,.82,.18,1)",
    });
    motion.current=sequence;
    sequence.onfinish=()=>{
      if(out) {
        panel.close();
        delete panel.dataset.closing;
        closing.current=false;
      }
    };
  }
  return {dialog,thumbnail,open:()=>change(false),close:()=>change(true),interrupt};
}
