import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import drawing from "./assets/drawing.webp";
import train from "./assets/train.webp";
import coverDetail from "./assets/cover-detail.webp";
import { reflections } from "./reflections";
import "./opening-loader.css";

const pending = {
  drawing:false, train:false, metal:false, lights:false,
  catalog:false, fonts:false, poster:false, plates:false,
};
type Stage = "scan" | "metal" | "handoff";
type Part = keyof typeof pending;
type OpeningProps = {
  mounted: boolean;
  failed: boolean;
  replay: boolean;
  finish: (timeout: boolean) => void;
};

// The poster may switch to the detail render on a high-DPI resize. Only
// confirm the source that survived decode. A missing file waits for timeout.
async function decode(image: HTMLImageElement) {
  while (image.isConnected) {
    const src = image.src;
    try { await image.decode(); }
    catch (error) { if (src === image.src) throw error; }
    if (src === image.src) return;
  }
}

// Keep rejected loads pending until the safety timeout. A route change or
// a reduced-motion switch can retire the whole set while a decode is in flight.
function watch(resources: Partial<Record<Part, Promise<unknown>>>, confirm: (part: Part) => void) {
  let active = true;
  for (const part of Object.keys(resources) as Part[]) {
    void resources[part]!.then(() => { if (active) confirm(part); }, () => {});
  }
  return () => { active = false; };
}

export function OpeningLoader({ mounted, failed, replay, finish }: OpeningProps) {
  const [motion] = useState(() => matchMedia("(prefers-reduced-motion: reduce)"));
  const [reduced, setReduced] = useState(motion.matches);
  const [stage, setStage] = useState<Stage>("scan");
  const [ready, setReady] = useState(pending);
  const loaded = Object.values(ready);
  const target = loaded.filter(Boolean).length / loaded.length;
  const frame = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const progress = useRef(0);
  const lastTick = useRef(0);
  const confirm = useCallback((part: Part) => {
    if (part === "drawing") lastTick.current = performance.now() + 55;
    setReady(old => ({...old, [part]:true}));
  }, []);

  const done = useCallback(() => {
    const key = document.documentElement.dataset.intro;
    if (key) { try { sessionStorage.setItem(key, "1"); } catch { /* Ephemeral session. */ } }
    if (replay) {
      const heading = document.querySelector<HTMLElement>(".assembly-pin h1");
      if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
    }
    finish(false);
  }, [finish, replay]);

  useLayoutEffect(() => {
    const timer = window.setTimeout(() => finish(true), 8000);
    const cancel = () => finish(false);
    const scroll = () => { if (window.scrollY > 0) cancel(); };
    // Once motion is disabled, finish this take statically.
    const change = () => { if (motion.matches) setReduced(true); };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Tab" || event.key === "Escape" || event.ctrlKey || event.metaKey || event.altKey) cancel();
    };
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("hashchange", cancel);
    window.addEventListener("keydown", key, true);
    motion.addEventListener("change", change);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("hashchange", cancel);
      window.removeEventListener("keydown", key, true);
      motion.removeEventListener("change", change);
    };
  }, [motion, finish]);

  // Four film passes load independently of the catalog. Start the drawing
  // as soon as it can be painted, even on a slow first visit.
  useLayoutEffect(() => {
    const still = (selector: string) => frame.current!.querySelector<HTMLImageElement>(selector)!;
    const lights = frame.current!.querySelectorAll<HTMLImageElement>(".opening-light");
    return watch({
      drawing:decode(still(".opening-drawing img")),
      train:decode(still(".opening-train")),
      metal:decode(still(".opening-metal img")),
      lights:Promise.all([...lights].map(decode)),
    }, confirm);
  }, [reduced, confirm]);

  useLayoutEffect(() => {
    if (failed) { finish(false); return; }
    if (!mounted) return;
    const poster = document.querySelector<HTMLImageElement>(".assembly-window img")!;
    const plates = [...document.querySelectorAll<HTMLImageElement>(".directory .plate-art img")]
      .filter((image, i) => i < 2 || image.getBoundingClientRect().top < innerHeight);
    // Force layout before reading FontFaceSet.ready. Leave the rest of the book lazy.
    poster.getBoundingClientRect();
    confirm("catalog");
    for (const image of plates) image.loading = "eager";
    return watch({
      fonts:document.fonts.ready,
      poster:decode(poster),
      plates:Promise.all(plates.map(decode)),
    }, confirm);
  }, [mounted, failed, finish, confirm]);

  useLayoutEffect(() => {
    if (reduced) {
      if (target === 1) done();
      return;
    }
    if (!ready.drawing || !ready.train || stage !== "scan") return;
    const scan = frame.current!.querySelector<HTMLElement>(".opening-scan")!;
    // Interpolate only up to confirmed work. No idle animation frames while
    // the network stalls, and no shortcut through the drawing on a cache hit.
    let tick = 0;
    function advance(now: number) {
      const elapsed = Math.max(0, Math.min(50, now - lastTick.current));
      lastTick.current = Math.max(lastTick.current, now);
      const value = progress.current = Math.min(target, progress.current + elapsed / 300);
      scan.style.setProperty("--opening-cut", (13 + value * 74) + "%");
      bar.current!.style.transform = "scaleX(" + value + ")";
      readout.current!.textContent = String(Math.floor(value * 100)).padStart(2, "0");
      if (value === 1) setStage("metal");
      else if (value < target) tick = requestAnimationFrame(advance);
    }
    tick = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(tick);
  }, [target, ready.drawing, ready.train, stage, reduced, done]);

  useLayoutEffect(() => {
    if (stage !== "handoff") return;
    const housing = document.querySelector<HTMLElement>(".assembly-window")!;
    const poster = housing.querySelector("img")!;
    const source = frame.current!;
    const flight = source.querySelector<HTMLElement>(".opening-flight")!;
    function align() {
      // The window defines the optical centre. The mobile poster has its
      // own scale, so measure the rendered image for the final magnification.
      const from = source.getBoundingClientRect();
      const to = housing.getBoundingClientRect();
      const dx = to.left + to.width / 2 - from.left - from.width / 2;
      const dy = to.top + to.height / 2 - from.top - from.height / 2;
      const scale = poster.getBoundingClientRect().width / from.width;
      flight.style.setProperty("--landing", `translate3d(${dx}px,${dy}px,0) scale(${scale})`);
    }
    align();
    const observer = new ResizeObserver(align);
    observer.observe(housing);
    observer.observe(source);
    window.addEventListener("resize", align);
    return () => { observer.disconnect(); window.removeEventListener("resize", align); };
  }, [stage]);

  return <div className="opening" role="status" aria-label="正在载入精密机械设计"
    data-stage={stage} data-outlined={ready.drawing || undefined}
    onAnimationEnd={event => {
      if (event.animationName === "develop-metal") setStage("handoff");
      if (event.animationName === "land-assembly") done();
    }}>
    <div className="opening-studio" aria-hidden="true"/>
    <div className="opening-frame" aria-hidden="true" ref={frame}
      style={{"--silhouette": `url(${drawing})`} as CSSProperties}>
      <div className="opening-flight">
        <div className="opening-scan">
          <div className="opening-drawing">
            <img alt="" src={drawing} fetchPriority="high" decoding="async"/>
          </div>
          <img className="opening-train" alt="" src={train} fetchPriority="high" decoding="async"/>
          <div className="opening-metal">
            <img alt="" src={coverDetail} decoding="async"/>
            {!reduced && reflections.map(({src, angle}) =>
              <img className="opening-light" data-angle={angle} alt="" key={src} src={src} decoding="async"/>)}
          </div>
          <div className="opening-beam"/>
        </div>
      </div>
    </div>
    <div className="opening-credit" aria-hidden="true">
      <span className="opening-name" style={{opacity:ready.fonts ? 1 : 0}}>精密机械设计</span>
      <span className="opening-count" ref={readout}>00</span>
      <span className="opening-track"><span ref={bar}/></span>
    </div>
  </div>;
}
