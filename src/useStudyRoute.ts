import { readPlace, type ReadingPlace } from "./readingPlace";
import { flushSync } from "react-dom";
import { useEffect, useState } from "react";
import { readChapter } from "./courseFiles";
import type { CourseIndex } from "./courseIndex";
import { loadPage, type Page } from "./pages";

type Origin = { x: number; y: number; fontSize: number; text: string };
export type Navigation = {
  route: string;
  from: string;
  origin?: Origin;
  place?: ReadingPlace;
  bookmark?:string;
  view?: Page;
};
const currentRoute = () => location.hash.slice(1) || "home";

export function useStudyRoute(index?: CourseIndex) {
  const [navigation, setNavigation] = useState<Navigation>(() => ({ route: currentRoute(), from: "" }));
  useEffect(() => {
    if (!index) return;
    const course = index;
    const restore=window.history.scrollRestoration;
    window.history.scrollRestoration="manual";
    let visible=currentRoute();
    const positions = new Map<string,ReadingPlace>();
    const historyPlaces = new Map<number,ReadingPlace>();
    let visibleKey = 0, serial = Date.now();
    let turn: ViewTransition | undefined;
    let controller: AbortController | undefined;
    let clicked: HTMLAnchorElement | null = null;
    let point: {x:number; y:number} | undefined;
    function remember(event: MouseEvent) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      clicked?.removeAttribute("data-opening");
      point = event.detail ? {x:event.clientX, y:event.clientY} : undefined;
      clicked = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
      // Following a finder link on the current page produces no hashchange.
      const bookmark = clicked?.dataset.bookmark;
      if (bookmark && clicked?.hash === location.hash && currentRoute() === visible) {
        event.preventDefault();
        clicked = null;
        // Let the native dialog close and restore its trigger first.
        const here = visible;
        requestAnimationFrame(() => {
          if (currentRoute() === here)
            setNavigation(old=>({...old,from:here,origin:undefined,place:undefined,bookmark}));
        });
      }
    }
    async function change() {
      turn?.skipTransition();
      controller?.abort();
      const request = new AbortController();
      controller = request;
      const route = currentRoute();
      const link = clicked?.hash.slice(1) === route ? clicked : null;
      let view: Page;
      try {
        link?.setAttribute("data-opening", "");
        view = await loadPage(route, course, chapter => readChapter(chapter, request.signal));
      } catch {
        view = {kind: "error"};
      } finally {
        link?.removeAttribute("data-opening");
      }
      if (request.signal.aborted) return;
      const bookmark=link?.dataset.bookmark;
      const label = link?.querySelector("strong") ?? (link?.closest(".mast nav") ? link : null);
      const range = document.createRange();
      if (label) range.selectNodeContents(label);
      const rect = label && range.getBoundingClientRect();
      const origin = label && rect && rect.bottom > 0 && rect.top < innerHeight ? {
        x: rect.left, y: rect.top, fontSize: parseFloat(getComputedStyle(label).fontSize),
        text: label.textContent?.trim() ?? "",
      } : undefined;
      clicked = null;
      const target=route.split("/")[0];
      const source=visible.split("/")[0];
      const returning=source==="lab" ||
        (["read","review","exercise"].includes(source) && ["library","exercises"].includes(target));
      const previousKey = history.state?.studyKey;
      const key = previousKey ?? ++serial;
      if (!previousKey) history.replaceState({...history.state, studyKey:key},"");
      const place = historyPlaces.get(key) ??
        (returning && !link?.closest(".mast") ? positions.get(route) : undefined);
      const enter = () => {
        if (visibleKey) {
          const last = readPlace(link);
          positions.set(visible,last);
          historyPlaces.set(visibleKey,last);
        }
        visibleKey=key;
        visible=route;
        setNavigation(old => ({route,from:old.route===route?old.from:old.route,view,origin,place,bookmark}));
      };
      // Snapshot only after the chapter is ready. Repeated navigation supersedes a pending turn.
      if (!(source==="cram" && target==="cram") && (link || source==="lab") && document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        // Pointer entries open at the press. Keyboard entries originate at the selected title.
        const x = point?.x ?? origin?.x ?? innerWidth/2;
        const y = point?.y ?? origin?.y ?? innerHeight/2;
        document.documentElement.style.setProperty("--entry-point", x+"px "+y+"px");
        turn = document.startViewTransition(() => {
          if (!request.signal.aborted) flushSync(enter);
        });
        // A second click can cancel the snapshot before the browser paints it.
        void turn.ready.catch(error => {
          // Rotating a phone or resizing the viewport may invalidate the snapshot.
          // The route has already updated, so the ordinary DOM remains interactive.
          if (error.name !== "AbortError" && error.name !== "InvalidStateError") throw error;
        });
      } else enter();
    }
    document.addEventListener("click", remember, true);
    window.addEventListener("hashchange", change);
    void change();
    return () => {
      turn?.skipTransition();
      controller?.abort();
      window.history.scrollRestoration=restore;
      document.removeEventListener("click", remember, true);
      window.removeEventListener("hashchange", change);
    };
  }, [index]);
  return navigation;
}
