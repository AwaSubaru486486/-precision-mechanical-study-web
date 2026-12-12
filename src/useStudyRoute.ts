import { flushSync } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { readData, type ChapterData, type CourseCatalog } from "./data";

type Origin = { x: number; y: number; fontSize: number; text: string };
type Navigation = {
  route: string;
  from: string;
  origin?: Origin;
  offset?: number;
  bookmark?:string;
  chapterState?: { value?: ChapterData; error?: boolean };
};
const currentRoute = () => location.hash.slice(1) || "home";

export function useStudyRoute(catalog?: CourseCatalog) {
  const [navigation, setNavigation] = useState<Navigation>(() => ({ route: currentRoute(), from: "" }));
  const chapters = useRef(new Map<string, ChapterData>());
  useEffect(() => {
    const restore=window.history.scrollRestoration;
    window.history.scrollRestoration="manual";
    let visible=currentRoute();
    const positions = new Map<string,number>();
    let turn: ViewTransition | undefined;
    let controller: AbortController | undefined;
    let clicked: HTMLAnchorElement | null = null;
    let point: {x:number; y:number} | undefined;
    function remember(event: MouseEvent) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      clicked?.removeAttribute("data-opening");
      point = event.detail ? {x:event.clientX, y:event.clientY} : undefined;
      clicked = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
    }
    async function change() {
      turn?.skipTransition();
      controller?.abort();
      const request = new AbortController();
      controller = request;
      const route = currentRoute();
      const link = clicked?.hash.slice(1) === route ? clicked : null;
      const [page, cid] = route.split("/");
      const file = ["review", "exercise", "read"].includes(page)
        ? catalog?.chapters.find(chapter => chapter.id === cid)?.file : undefined;
      let chapterState: Navigation["chapterState"];
      if (file) {
        try {
          link?.setAttribute("data-opening", "");
          const value = chapters.current.get(file) ?? await readData<ChapterData>(file, request.signal);
          if (request.signal.aborted) return;
          chapters.current.set(file, value);
          chapterState = { value };
        } catch {
          if (request.signal.aborted) return;
          chapterState = { error: true };
        } finally {
          link?.removeAttribute("data-opening");
        }
      }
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
      const offset=returning && !link?.closest(".mast") ? positions.get(route) : 0;
      const enter = () => {
        positions.set(visible, scrollY);
        visible=route;
        setNavigation(old => ({route,from:old.route===route?old.from:old.route,chapterState,origin,offset,bookmark}));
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
  }, [catalog]);
  return navigation;
}
