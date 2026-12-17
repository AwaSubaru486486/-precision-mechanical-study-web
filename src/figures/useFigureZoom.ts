import { useLayoutEffect, useRef } from "react";

// A fixed copy inside the modal can cross the scroll frame's clip. Keep the
// live annotation surface at its final coordinates, even on the first stroke.
export function useFigureZoom() {
  const dialog = useRef<HTMLDialogElement>(null);
  const thumbnail = useRef<HTMLButtonElement>(null);
  const pending = useRef<(finish: boolean) => void>();
  useLayoutEffect(() => () => pending.current?.(false), []);

  function interrupt() {
    if (!dialog.current?.hasAttribute("data-closing")) pending.current?.(true);
  }
  function change(out:boolean) {
    const panel = dialog.current;
    const trigger = thumbnail.current;
    if (!panel || !trigger || panel.open !== out || panel.hasAttribute("data-closing")) return;
    interrupt();
    const start = trigger.querySelector("img")?.getBoundingClientRect();
    if (!out) panel.showModal();

    const picture = panel.querySelector<HTMLImageElement>(".ink-paper img");
    const frame = panel.querySelector(".ink-frame")?.getBoundingClientRect();
    const end = picture?.getBoundingClientRect();
    const copy = panel.querySelector<HTMLElement>(".zoom-copy");
    function finish() {
      if (out) {
        panel!.close();
        trigger!.focus({preventScroll:true});
      }
    }
    if (!copy?.animate || !picture || !start?.width || !start.height || !end?.width || !end.height ||
        !frame || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    const dx = start.left + start.width/2 - end.left - end.width/2;
    const dy = start.top + start.height/2 - end.top - end.height/2;
    const scale = Math.min(start.width/end.width, start.height/end.height);
    const clip = [frame.top-end.top,end.right-frame.right,end.bottom-frame.bottom,frame.left-end.left]
      .map(x=>Math.max(0,x)+"px").join(" ");
    const small = {transform:"translate("+dx+"px,"+dy+"px) scale("+scale+")",clipPath:"inset(0px round 6px)"};
    const large = {transform:"none",clipPath:"inset("+clip+" round 3px)"};

    Object.assign(copy.style, {
      backgroundImage:"url("+JSON.stringify(picture.currentSrc || picture.src)+")",
      top:end.top+"px", left:end.left+"px", width:end.width+"px", height:end.height+"px",
    });
    copy.toggleAttribute("data-vector", /\.svg$|^data:image\/svg/.test(picture.src));
    panel.dataset.flying = "";
    if (out) panel.dataset.closing = "";
    const animation = copy.animate(out?[large,small]:[small,large], {
      id:"figure-zoom",duration:out?205:290,easing:out?"cubic-bezier(.48,0,.38,1)":"cubic-bezier(.19,.8,.22,1)",
    });
    const complete = () => settle(true);
    function settle(shouldFinish: boolean) {
      if (pending.current !== settle) return;
      pending.current = undefined;
      window.removeEventListener("resize",complete);
      animation.onfinish = animation.oncancel = null;
      animation.cancel();
      copy!.removeAttribute("style");
      delete panel!.dataset.flying;
      delete panel!.dataset.closing;
      if (shouldFinish) finish();
    }
    pending.current = settle;
    animation.onfinish = animation.oncancel = complete;
    window.addEventListener("resize",complete,{once:true});
  }
  return {dialog,thumbnail,open:()=>change(false),close:()=>change(true),interrupt};
}
