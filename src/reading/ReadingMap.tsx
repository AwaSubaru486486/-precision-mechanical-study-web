import { useLayoutEffect, useRef, useState } from "react";
import { List, Minimize2, Maximize2 } from "lucide-react";

// The floating plate can preview another heading without moving the reading
// index. Measure actual rows because narrow columns wrap long headings.
function placePlate(list: HTMLOListElement) {
  const target = list.querySelector<HTMLElement>("[data-preview]") ?? list.querySelector<HTMLElement>("[aria-current]");
  if (!target?.offsetHeight) return;
  list.style.setProperty("--row-y", target.offsetTop + "px");
  list.style.setProperty("--row-height", target.offsetHeight + "px");
}

export function ReadingMap({ focus, toggle }: { focus: boolean; toggle: () => void }) {
  const rail = useRef<HTMLElement>(null);
  const [headings, setHeadings] = useState<HTMLElement[]>([]);
  const [current, setCurrent] = useState(0);
  const [preview, setPreview] = useState<number | null>(null);
  useLayoutEffect(() => {
    const article = rail.current!.parentElement!.querySelector(".lesson-pages")!;
    const anchors = Array.from(article.querySelectorAll<HTMLElement>("h2"));
    setHeadings(anchors);
    let frame = 0;
    function read() {
      frame = 0;
      const limit = Math.min(180, innerHeight * .32);
      let last = 0;
      for (const [i, el] of anchors.entries()) {
        if (el.getBoundingClientRect().top >= limit) break;
        last = i;
      }
      // This tracks the reading column, independent of manually completed lessons.
      const rect = article.getBoundingClientRect();
      const readHeight = Math.max(1, rect.height - innerHeight + limit);
      const progress = Math.min(1, Math.max(0, (limit - rect.top) / readHeight));
      const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      rail.current!.style.setProperty("--read", String(end ? 1 : progress));
      setCurrent(end ? anchors.length - 1 : Math.max(0, last));
    }
    const queue = () => { if (!frame) frame = requestAnimationFrame(read); };
    read();
    const size = new ResizeObserver(queue);
    size.observe(rail.current!.parentElement!);
    window.addEventListener("scroll", queue, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      size.disconnect();
    };
  }, []);
  useLayoutEffect(() => {
    const box = rail.current!;
    const list = box.querySelector("ol");
    const active = list?.querySelector<HTMLElement>("[aria-current]");
    if (focus || !list || !active) return;
    // Move the outline alone. scrollIntoView would also move the reading column.
    const follow = () => {
      if (!active.offsetHeight) return;
      list.style.setProperty("--index-y", active.offsetTop + active.offsetHeight / 2 + "px");
      placePlate(list);
      if (box.matches(":focus-within, :hover")) return;
      const top = active.getBoundingClientRect().top - box.getBoundingClientRect().top;
      const bottom = top + active.offsetHeight - box.clientHeight;
      if (top < 0 || bottom > 0) box.scrollTop += top < 0 ? top : bottom;
    };
    follow();
    const resize = new ResizeObserver(follow);
    resize.observe(box);
    resize.observe(list);
    box.addEventListener("pointerleave", follow);
    box.addEventListener("focusout", follow);
    return () => {
      resize.disconnect();
      box.removeEventListener("pointerleave", follow);
      box.removeEventListener("focusout", follow);
    };
  }, [current, headings, focus]);
  useLayoutEffect(() => {
    const list = rail.current!.querySelector("ol");
    if (list) placePlate(list);
  }, [preview]);

  function visit(i: number) {
    const el = headings[i];
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  return <aside ref={rail} className="reading-map" aria-label="本节导览">
    {headings.length > 0 && <>
      <h3>本节导览<span aria-hidden="true">{String(current+1).padStart(2,"0")} / {String(headings.length).padStart(2,"0")}</span></h3>
      <ol onPointerLeave={() => setPreview(null)} onBlur={() => setPreview(null)}>
        {headings.map((h,i) => <li key={i}>
          <button aria-current={current===i ? "location" : undefined} data-preview={preview===i || undefined}
            onPointerMove={e => { if (e.pointerType==="mouse" && i!==preview) setPreview(i); }}
            onFocus={e => { if (e.currentTarget.matches(":focus-visible")) setPreview(i); }}
            onClick={() => visit(i)}>
            <span>{String(i+1).padStart(2,"0")}</span><span>{h.textContent}</span>
          </button>
        </li>)}
      </ol>
      <label><List size={20}/><select aria-label="跳到本节内容" value={current} onChange={e => visit(Number(e.target.value))}>
        {headings.map((h,i) => <option key={i} value={i}>{h.textContent}</option>)}
      </select></label>
    </>}
    <button type="button" className="focus-switch" aria-pressed={focus} onClick={toggle}>
      {focus ? <Minimize2 size={16}/> : <Maximize2 size={16}/>}{focus ? "退出专注" : "专注阅读"}
    </button>
  </aside>;
}
