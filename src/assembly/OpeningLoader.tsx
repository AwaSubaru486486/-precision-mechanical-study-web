import { memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import coverDetail from "./assets/cover-detail.webp";
import "./opening-loader.css";

const channels = ["CATALOG", "FONTS", "ASSEMBLY", "PLATES"] as const;
type Channel = typeof channels[number];
type Stage = "measure" | "lock" | "reveal";
type OpeningProps = {
  mounted: boolean;
  failed: boolean;
  replay: boolean;
  finish: (timeout: boolean) => void;
};

function divisions(count: number, radius: number) {
  // A single engraved path per ring keeps the moving groups small.
  return Array.from({ length: count }, (_, i) => {
    const angle = i * Math.PI * 2 / count;
    const point = (r: number) => (Math.sin(angle)*r).toFixed(2) + " " + (-Math.cos(angle)*r).toFixed(2);
    return "M" + point(radius) + "L" + point(radius - (i % 15 === 0 ? 16 : i % 5 === 0 ? 10 : 5));
  }).join("");
}
const outer = divisions(180, 192);
const vernier = divisions(120, 152);
const blades = Array.from({length: 8}, (_, i) => i * 45);
function foil(angle: number) {
  return <g key={angle} transform={`rotate(${angle})`}>
    <g className="iris-shuttle"><use href="#iris-foil" className="iris-leaf"/></g>
  </g>;
}

const Iris = memo(function Iris() {
  return <svg className="iris" viewBox="-200 -200 400 400" fill="none" stroke="currentColor">
    <defs>
      <linearGradient id="blade-face" x1=".08" y1=".1" x2=".8" y2=".98">
        <stop stopColor="#08183e"/><stop offset=".46" stopColor="#153785"/>
        <stop offset=".82" stopColor="#244de1"/><stop offset="1" stopColor="#4d74ec"/>
      </linearGradient>
      <linearGradient id="iris-pin" x2=".65" y2="1">
        <stop stopColor="#ffe8c1"/><stop offset=".42" stopColor="#de9956"/>
        <stop offset=".7" stopColor="#9e501f"/><stop offset="1" stopColor="#efb470"/>
      </linearGradient>
      <clipPath id="iris-bore"><circle r="130"/></clipPath>
      <clipPath id="iris-lap"><path d="M0 0H-140V-140H0Z"/></clipPath>
      <path id="iris-leaf" d="M-155-155H150L133-40Q70-6 0-6Q-70-6-142-62Z"
        fill="url(#blade-face)" stroke="#07173f" strokeWidth="2"/>
      <g id="iris-foil">
        <use href="#iris-leaf"/>
        <path d="M-140-63Q-70-7 0-7T131-41" stroke="#a6caff" strokeWidth=".9"/>
        <path d="M-133-71Q-70-19 0-19" stroke="#8cafff" opacity=".35"/>
      </g>
    </defs>
    <g className="iris-scale"><g className="iris-index">
      <circle r="194" strokeOpacity=".46"/>
      <path d={outer}/>
      <circle r="156" strokeWidth=".75"/>
      {Array.from({length: 12}, (_,i) => <text key={i} transform={`rotate(${i*30})`}
        y="-163" textAnchor="middle" fill="currentColor" stroke="none">{String(i*30).padStart(3,"0")}</text>)}
    </g></g>
    <g className="iris-gear"><g className="iris-index">
      <path d={vernier} strokeWidth="1.5"/>
      <circle r="135" strokeWidth="4" strokeDasharray="2 4" pathLength="432"/>
      {blades.map(angle => <path key={angle} transform={`rotate(${angle})`}
        d="M-8-151H8L0-138Z" stroke="none" fill="var(--copper)"/>)}
    </g></g>
    <g className="iris-blades">
      {blades.map(foil)}
      {/* Wrap the first edge over the last foil to close the lap joint. */}
      <g clipPath="url(#iris-lap)">
        {blades.slice(0,3).map(foil)}
      </g>
    </g>
    <g className="iris-retainer">
      <circle r="129" stroke="var(--ink)" strokeWidth="5"/>
      <circle r="125" stroke="#d8e2f9" strokeOpacity=".68"/>
      <circle r="115" stroke="#c8dcff" strokeOpacity=".32" strokeDasharray="1 4"/>
      {blades.map(angle => <g key={angle} transform={`rotate(${angle}) translate(-80 -78)`}>
        <circle r="8" fill="#101c3f" stroke="#93acff" strokeWidth=".8"/>
        <circle r="5.5" fill="url(#iris-pin)" stroke="#ffdfae" strokeWidth=".65"/>
        <path d="M-2.6 2.6L2.6-2.6" stroke="#5e321d" strokeWidth="1.6"/>
      </g>)}
      <path d="M0-200V-171M0 200V186M-200 0h15M200 0h-15" stroke="var(--vermilion)" strokeWidth="2"/>
      <path d="M-6-199H6L0-189Z" fill="var(--vermilion)" stroke="none"/>
    </g>
  </svg>;
});

function Readings({ target, locked }: { target: number; locked: boolean }) {
  const [value, setValue] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    if (locked || !target || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    const start = performance.now(), previous = last.current;
    let frame = 0;
    function advance(now: number) {
      const fraction = Math.min(1, Math.max(0, (now - start) / 320));
      last.current = previous + (target - previous) * fraction;
      setValue(last.current);
      if (fraction < 1) frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [locked, target]);
  return <div className="intro-readings">
    <span>{locked ? "000.0" : (value * 360).toFixed(1).padStart(5, "0")}°</span>
    <span>{Math.floor(value * 100).toString().padStart(3, "0")}%</span>
  </div>;
}

export function OpeningLoader({ mounted, failed, replay, finish }: OpeningProps) {
  const [started] = useState(() => performance.now());
  const [ready, setReady] = useState<Channel[]>([]);
  const [stage, setStage] = useState<Stage>("measure");
  const [fast, setFast] = useState(false);
  const [motion] = useState(() => matchMedia("(prefers-reduced-motion: reduce)"));
  const [reduced, setReduced] = useState(motion.matches);
  const pivot = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLImageElement>(null);
  const progress = ready.length / channels.length;

  useLayoutEffect(() => {
    if (failed) { finish(false); return; }
    if (!mounted) return;
    const poster = document.querySelector<HTMLImageElement>(".assembly-window img")!;
    const plates = [...document.querySelectorAll<HTMLImageElement>(".directory .plate-art img")]
      .filter((image, i) => i < 2 || image.getBoundingClientRect().top < innerHeight);
    // Start layout before reading FontFaceSet.ready. Include the first spread
    // just below the fold, leaving the rest of the course lazy.
    poster.getBoundingClientRect();
    let active = true;
    function confirm(channel: Channel) {
      if (active) setReady(old => [...old, channel]);
    }
    async function decodePoster() {
      // A resize can switch between the standard and high-DPI posters while
      // decode is pending. A missing file still belongs to the timeout path.
      while (active) {
        const source = poster.src;
        try { await poster.decode(); return; }
        catch (error) { if (source === poster.src) throw error; }
      }
    }
    confirm("CATALOG");
    void document.fonts.ready.then(() => confirm("FONTS"));
    void Promise.all([decodePoster(), detail.current!.decode()]).then(() => confirm("ASSEMBLY"), () => {});
    void Promise.all(plates.map(image => {
      image.loading = "eager";
      return image.decode();
    })).then(() => confirm("PLATES"), () => {});
    return () => { active = false; };
  }, [mounted, failed, finish]);

  useEffect(() => {
    const timer = window.setTimeout(() => finish(true), 8000);
    const cancel = () => finish(false);
    // A footer replay also schedules a native scroll event back to zero.
    const scroll = () => { if (window.scrollY > 0) cancel(); };
    const change = () => setReduced(motion.matches);
    const key = (event: KeyboardEvent) => {
      if (event.key === "Tab" || event.key === "Escape" || event.ctrlKey || event.metaKey) cancel();
    };
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("hashchange", cancel);
    window.addEventListener("keydown", key);
    motion.addEventListener("change", change);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("hashchange", cancel);
      window.removeEventListener("keydown", key);
      motion.removeEventListener("change", change);
    };
  }, [motion, finish]);

  useEffect(() => {
    if (progress !== 1) return;
    const elapsed = performance.now() - started;
    const quick = !replay && !new URLSearchParams(location.search).has("intro") && elapsed < 400;
    setFast(quick);
    let timer = 0;
    function done() {
      const key = document.documentElement.dataset.intro;
      if (key) { try { sessionStorage.setItem(key, "1"); } catch { /* Ephemeral session. */ } }
      if (replay) {
        const heading = document.querySelector<HTMLElement>(".assembly-pin h1");
        if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
      }
      finish(false);
    }
    // A decoded frame must have had a paint opportunity before the shutter opens.
    const frame = requestAnimationFrame(() => {
      if (reduced) return done();
      timer = window.setTimeout(() => {
        setStage("lock");
        timer = window.setTimeout(() => {
          setStage("reveal");
          timer = window.setTimeout(done, quick ? 320 : 460);
        }, quick ? 180 : 260);
      }, Math.max(0, (quick ? 600 : 900) - (performance.now() - started)));
    });
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); };
  }, [finish, progress, reduced, replay, started]);

  return <div className="opening" role="status" aria-label="正在校准装配视图"
    data-stage={stage} data-fast={fast || undefined} data-image={ready.includes("ASSEMBLY") || undefined}
    style={{"--travel": progress} as CSSProperties}
    onPointerMove={event => {
      if (event.pointerType !== "mouse" || reduced || !pivot.current || stage !== "measure" ||
          !matchMedia("(hover:hover) and (pointer:fine)").matches) return;
      pivot.current.style.transform = `perspective(900px) rotateX(${(0.5-event.clientY/innerHeight)*5}deg) rotateY(${(event.clientX/innerWidth-.5)*5}deg)`;
    }}>
    <img hidden ref={detail} src={coverDetail} alt="" decoding="async"/>
    <div className="intro-sheet" aria-hidden="true"/>
    <div className="intro-grid" aria-hidden="true"/>
    <div className="intro-frame" aria-hidden="true">
      {["north", "south", "east", "west"].map(side => <i key={side} className={side}/>)}
    </div>
    <div className="intro-optic" aria-hidden="true">
      <div ref={pivot} className="iris-pivot"><Iris/></div>
      <Readings target={progress} locked={stage !== "measure"}/>
      <div className="intro-title">
        <b>精密机械设计</b>
        <span>16∶1 · PRECISION MECHANICAL DESIGN</span>
      </div>
      <div className="intro-lights">
        {channels.map(channel => <span key={channel} data-ready={ready.includes(channel) || undefined}>
          <i/>{channel}
        </span>)}
      </div>
    </div>
    <div className="intro-datum" aria-hidden="true"/>
  </div>;
}
