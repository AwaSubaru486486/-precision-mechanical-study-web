import { useEffect, useLayoutEffect, useRef } from "react";
import { restorePlace } from "./readingPlace";
import { observeViewport } from "./observeViewport";
import type { Navigation } from "./useStudyRoute";

export function usePageEffects(navigation: Navigation) {
  const { from, origin } = navigation;
  const surface = useRef<HTMLDivElement>(null);
  const edges = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = document.documentElement;
    // Reserve only a real scrollbar when the dialog locks the document.
    // An unconditional stable gutter leaves a stripe on overlay scrollbars.
    const resize = new ResizeObserver(() => {
      if (!document.querySelector("dialog[open]"))
        root.toggleAttribute("data-gutter", innerWidth > root.clientWidth);
    });
    resize.observe(root);
    return () => resize.disconnect();
  }, []);
  useEffect(() => {
    const overlay = edges.current!;
    const mast = document.querySelector(".mast")!;
    const footer = document.querySelector("footer")!;
    return observeViewport([mast, footer], entries => {
      for (const item of entries) {
        overlay.toggleAttribute(item.target === mast ? "data-above" : "data-below", !item.isIntersecting);
      }
    });
  }, []);
  const focused = useRef<Navigation>();
  useLayoutEffect(() => {
    if (!from || focused.current === navigation) return;
    if(from.startsWith("cram") && navigation.route.startsWith("cram")){
      const nav=surface.current?.querySelector(".folio-column nav");
      if(nav && nav.getBoundingClientRect().top<=0)
        surface.current?.querySelector(".folio-desk")?.scrollIntoView({block:"start",behavior:"instant"});
      return;
    }
    const heading = surface.current?.querySelector("main h1");
    if (heading instanceof HTMLElement) {
      const place = navigation.place;
      if (!place) window.scrollTo({ top: 0, behavior: "instant" });
      const label = heading.querySelector<HTMLElement>(".route-title");
      if (label && origin && origin.text === label.textContent?.trim() &&
          !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const rect = label.getBoundingClientRect();
        const scale = origin.fontSize / parseFloat(getComputedStyle(label).fontSize);
        label.animate([
          { transform: `translate(${origin.x - rect.left}px, ${origin.y - rect.top}px) scale(${scale})` },
          { transform: "none" },
        ], { id: "directory-title-arrives", duration: 340, easing: "cubic-bezier(.22,.75,.22,1)" });
      }
      const bookmark=navigation.bookmark;
      const section = bookmark?.startsWith("heading-") ? Number(bookmark.slice(8)) : undefined;
      const selector = bookmark==="note" ? ".lesson-notes" : bookmark==="check" ? ".lesson-check" :
        bookmark==="answer" ? ".answer" : null;
      const target = section !== undefined ? surface.current?.querySelectorAll<HTMLElement>(".lesson-heading")[section]
        : selector ? surface.current?.querySelector<HTMLElement>(selector) : undefined;
      focused.current = navigation;
      if (target instanceof HTMLDetailsElement) {
        // A closed details subtree is not focusable until its opening layout.
        target.dataset.direct = "";
        target.open=true;
        target.scrollIntoView({block:"center",behavior:"instant"});
        const frame = requestAnimationFrame(()=>{
          if (target.open) target.querySelector("textarea")?.focus({preventScroll:true});
          delete target.dataset.direct;
        });
        return ()=>{ cancelAnimationFrame(frame); delete target.dataset.direct; };
      }
      if (target && section === undefined) target.scrollIntoView({block:"center",behavior:"instant"});
      const focus=target || heading;
      focus.tabIndex = -1;
      focus.focus({ preventScroll: true });
      if (section !== undefined && target) {
        return restorePlace(surface.current!,{offset:0,anchor:{kind:"heading",index:section,top:88}});
      }
      if (place && !target) return restorePlace(surface.current!,place);
    }
  }, [navigation, from, origin]);
  return { surface, edges };
}
