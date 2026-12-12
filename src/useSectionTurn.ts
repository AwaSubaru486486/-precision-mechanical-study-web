import { useRef, type PointerEvent } from "react";

// Only the title and its introduction accept a page turn. The browser keeps
// vertical scrolling, zoom, edge navigation and selection in the reading text.
export function useSectionTurn(previous?:string,next?:string) {
  const start=useRef<{x:number;y:number;at:number}>();
  const reset=(el:HTMLElement)=>{
    el.removeAttribute("data-turning");
    el.style.removeProperty("--shift");
    start.current=undefined;
  };
  return {
    onPointerDown(e:PointerEvent<HTMLDivElement>){
      if(!e.isPrimary){reset(e.currentTarget);return;}
      if(e.pointerType!=="touch" || e.clientX<28 || e.clientX>innerWidth-28) return;
      start.current={x:e.clientX,y:e.clientY,at:e.timeStamp};
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e:PointerEvent<HTMLDivElement>){
      if(!start.current || !e.isPrimary) return;
      const dx=e.clientX-start.current.x;
      if(Math.abs(e.clientY-start.current.y)>Math.max(12,Math.abs(dx)*.65)) {reset(e.currentTarget);return;}
      if(Math.abs(dx)<8 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const allowed=dx>0?previous:next;
      e.currentTarget.dataset.turning="";
      e.currentTarget.style.setProperty("--shift",(allowed ? .4 : .08)*dx+"px");
    },
    onPointerUp(e:PointerEvent<HTMLDivElement>){
      if(!start.current || !e.isPrimary) return;
      const dx=e.clientX-start.current.x;
      const dy=e.clientY-start.current.y;
      const speed=Math.abs(dx)/Math.max(1,e.timeStamp-start.current.at);
      const to=dx>0?previous:next;
      reset(e.currentTarget);
      if(to && Math.abs(dx)>Math.abs(dy)*1.65 && Math.abs(dx)>(speed>.55?42:85)) {
        // Use the same link as the accessible buttons, including the directional transition.
        e.currentTarget.closest("article")?.querySelector<HTMLAnchorElement>('.adjacent a[href="#'+to+'"]')?.click();
      }
    },
    onLostPointerCapture(e:PointerEvent<HTMLDivElement>){reset(e.currentTarget);},
  };
}
