import { type PointerEvent as ReactPointerEvent, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Box, Cog, DraftingCompass, Play, Plus, X, ZoomIn } from "lucide-react";
import { renderSequence } from "./renderSequence";
import { Transmission } from "./Transmission";
import drawing from "./assets/drawing.webp";
import train from "./assets/train.webp";
import coverDetail from "./assets/cover-detail.webp";
import explodedDetail from "./assets/exploded-detail.webp";
import trainDetail from "./assets/train-detail.webp";
import drawingDetail from "./assets/drawing-detail.webp";
import "./assembly.css";

const images = import.meta.glob<string>("./assets/planetary-*.webp", { eager: true, import: "default" });
const frames = Object.keys(images).sort().map(path => images[path]);

// Both banks are rendered from the cover camera. Never move the reflection
// images across the surface: blend adjacent light angles in place.
const banks = ["face", "shell"] as const;
const reflections = import.meta.glob<string>("./assets/light-*.webp", { eager: true, import: "default" });

const poses = [
  { id: "assembled", title: "合拢 · 动力从轴端输入", text: "壳体局部剖开。透过齿圈，可以看到太阳轮与行星轮的啮合。" },
  { id: "axial", title: "开壳 · 沿主轴分级", text: "两端的端盖与轴承拉开。第一级行星架和第二级太阳轮连在一起，把转动传给下一级。" },
  { id: "radial", title: "展开 · 看清两级轮系", text: "每级三颗行星轮围绕太阳轮。两级齿圈固定时，每级减速四倍，串联后传动比为 16∶1。" },
];
const clamp = (x: number) => Math.min(1, Math.max(0, x));

const points = [
  { name: "行星轮", description: "每级有三颗行星轮。它们一边自转，一边绕着太阳轮公转。", x: 37.6, y: 29, end: 15, rise: -11 },
  { name: "输出轴", description: "与第二级行星架相连。内齿圈固定时，输出轴的转速是输入轴的 1/16。", x: 69, y: 59, end: 86, rise: -13 },
];

const views = [
  { label:"装配", detail:coverDetail, Icon:Box, image:frames[0], description:"两级行星减速器局部剖视图" },
  { label:"轮系", detail:trainDetail, Icon:Cog, image:train, description:"隐去齿圈、端盖与轴承，观察两级齿轮和行星架" },
  { label:"线稿", detail:drawingDetail, Icon:DraftingCompass, image:drawing, description:"原视角下的装配轮廓线" },
];

// A shallow pivot around the centre feels like pressing the nearer edge.
// CSS applies the angles only on hover, never to touch or reduced motion.
function pivot(event: ReactPointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse") return;
  const button = event.currentTarget;
  const box = button.getBoundingClientRect();
  button.style.setProperty("--tilt-x", (8 * (.5 - (event.clientY-box.top)/box.height)).toFixed(2) + "deg");
  button.style.setProperty("--tilt-y", (7 * ((event.clientX-box.left)/box.width - .5)).toFixed(2) + "deg");
}

function Reticle() {
  return <svg className="reticle" viewBox="-360 -360 720 720" fill="none" stroke="currentColor" aria-hidden="true">
    <circle r="297" opacity=".32"/>
    <circle r="321" opacity=".5" strokeDasharray="2 9"/>
    <circle r="339" opacity=".16"/>
    <g className="vernier">{Array.from({ length: 180 }, (_, i) =>
      <path key={i} d={i % 15 ? (i % 5 ? "M0 -297v-6" : "M0 -297v-12") : "M0 -297v-21"}
        transform={`rotate(${i * 2})`} opacity={i % 5 ? ".42" : ".78"}/>
    )}</g>
    <path opacity=".52" strokeDasharray="12 5 2 5" d="M-360 0H360 M0-360V360" />
    <path d="M-344 -5v10m-5 -5h10M344 -5v10m-5 -5h10"/>
  </svg>;
}

export function AssemblyHero({ href, action }: { href: string; action: string }) {
  const [part, setPart] = useState<number | null>(null);
  const [view, setView] = useState(0);
  const [loupe, setLoupe] = useState(false);
  const [dense, setDense] = useState(false);
  const [demo, setDemo] = useState(false);
  const track = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const captions = useRef<HTMLDivElement>(null);
  const shine = useRef<HTMLSpanElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const poster = useRef<HTMLImageElement>(null);
  const crop = useRef<HTMLCanvasElement>(null);
  const lensPoint = useRef({x:46,y:41});

  // Sample only the visible glass from the frame the worker has actually
  // painted. No frame encoding, asset sequence or canvas copy while closed.
  function refreshLens() {
    const glass = crop.current;
    if (!glass) return;
    const panel = pin.current!, image = poster.current!, source = canvas.current!;
    const choice = Number(panel.dataset.view);
    const background = glass.parentElement!.style;
    if (choice || panel.dataset.renderer !== "sequence") {
      glass.hidden = true;
      const src = choice ? views[choice].image : image.getAttribute("src")!;
      const detail = choice ? views[choice].detail :
        src === frames[0] ? coverDetail : src === frames.at(-1) ? explodedDetail : src;
      background.backgroundImage = detail === src ? "url("+src+")" : "url("+detail+"),url("+src+")";
      return;
    }
    background.backgroundImage = "none";
    glass.hidden = false;
    const diameter = glass.parentElement!.clientWidth;
    const pixels = Math.ceil(diameter * window.devicePixelRatio);
    if (glass.width !== pixels) glass.width = glass.height = pixels;
    const ctx = glass.getContext("2d");
    if (!ctx || !source.clientWidth) return;
    const size = diameter * source.width / source.clientWidth / 2;
    const { x,y } = lensPoint.current;
    ctx.clearRect(0,0,pixels,pixels);
    ctx.drawImage(source,source.width*x/100-size/2,source.height*y/100-size/2,
      size,size,0,0,pixels,pixels);
  }
  useLayoutEffect(()=>{
    if (loupe) {
      lensPoint.current = {x:46,y:41};
      refreshLens();
    }
  },[loupe,view]);

  function moveLens(x: number, y: number) {
    const style = lens.current!.style;
    x = Math.max(22, Math.min(78, x));
    y = Math.max(9, Math.min(91, y));
    style.setProperty("--x", x + "%");
    style.setProperty("--y", y + "%");
    style.setProperty("--dx", -2*x + "cqw");
    style.setProperty("--dy", -2*y + "cqh");
    lensPoint.current = {x,y};
    if (crop.current && !crop.current.hidden) refreshLens();
  }
  function magnify(e: ReactPointerEvent) {
    const box = lens.current!.getBoundingClientRect();
    moveLens((e.clientX - box.left) / box.width * 100, (e.clientY - box.top) / box.height * 100);
  }
  function inspect(next: number) {
    // Alternative passes were shot at frame zero. Return to that exact alignment.
    if (window.scrollY) window.scrollTo({top:0, behavior:"instant"});
    setPart(null);
    setView(next);
    setLoupe(false);
  }
  useLayoutEffect(() => {
    const section = track.current!, panel = pin.current!, surface = canvas.current!;
    const labels = captions.current!, fallback = poster.current!;
    let disposed = false;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let highRes = false;
    const sequence = renderSequence(surface, paint);
    function paint(value: number, still: boolean) {
      if (disposed) return;
      // Prepare the other endpoint behind the canvas. Blend into the studio
      // lighting only where the projected parts still coincide with that pose.
      const next = still ? Math.round(value * (frames.length - 1)) : value > .65 ? frames.length-1 : 0;
      if (next !== imageIndex) {
        const detail = next === 0 ? coverDetail : next === frames.length - 1 ? explodedDetail : null;
        const src = highRes && detail ? detail : frames[next];
        if (fallback.getAttribute("src") !== src) fallback.src = src;
        imageIndex = next;
      }
      const renderer = still ? "poster" : "sequence";
      if (panel.dataset.renderer !== renderer) panel.dataset.renderer = renderer;
      const amount = still ? 1 : clamp(1 - Math.min(value, 1-value)/.04);
      if (amount > 0 && amount < 1) fallback.style.opacity = String(amount);
      else if (fallback.style.opacity) fallback.style.removeProperty("opacity");
      refreshLens();
    }
    let frame = 0, progress = -1, pose = -1, imageIndex = -1;
    let distance = 1, visible = true, lastTick = 0, buttonTop = 0;
    const zoomButton = panel.querySelector<HTMLButtonElement>(".inspect-toggle")!;
    const vernier = panel.querySelector<SVGGElement>(".vernier")!;
    const pointer = matchMedia("(pointer:fine) and (hover:hover)");
    const lights = shine.current!;
    const housing = surface.parentElement!;
    const banksByAxis = banks.map(bank => lights.querySelectorAll<HTMLElement>(`[data-bank="${bank}"]`));
    function illuminate(lamps: NodeListOf<HTMLElement>, t: number, intensity: number) {
      const angle = clamp(t) * (lamps.length - 1);
      lamps.forEach((lamp, i) => {
        const weight = Math.max(0, 1 - Math.abs(i - angle));
        lamp.style.opacity = (intensity * weight).toFixed(3);
      });
    }
    function reflect(e:PointerEvent) {
      if (!pointer.matches || preference.matches || progress!==0 || e.pointerType!=="mouse" ||
          panel.dataset.zoom || panel.dataset.view!=="0") return;
      if (!lights.hasAttribute("data-ready") && fallback.getAnimations().some(a=>a.playState==="running")) return;
      const rect = fallback.getBoundingClientRect();
      const x=(e.clientX-rect.left)/rect.width, y=(e.clientY-rect.top)/rect.height;
      if (x<.19 || x>.81 || y<0 || y>1) { reset(); return; }
      if (!lights.hasAttribute("data-ready")) lights.setAttribute("data-ready", "");
      lights.style.opacity = "1";
      illuminate(banksByAxis[0], (x-.26)/.48, .48);
      illuminate(banksByAxis[1], (y-.12)/.76, .82);
    }
    function reset(){
      if (lights.style.opacity==="1") lights.style.opacity="0";
    }
    section.addEventListener("pointermove", reflect);
    section.addEventListener("pointerleave", reset);
    function follow(redraw = false) {
      if (disposed) return;
      const scroll = clamp(window.scrollY / distance);
      // Keep the touch target available when the mobile toolbar scrolls offscreen.
      const shift = Math.max(0, Math.min(window.scrollY,distance) - buttonTop + 8);
      zoomButton.style.translate = shift ? "0 " + shift + "px" : "";
      const target = preference.matches ? (scroll >= .5 ? 1 : 0) : scroll;
      if (!redraw && progress === target) return;
      // Fill in large mouse-wheel steps without hijacking native page scrolling.
      // A direct jump to a different page or a reduced-motion view settles immediately.
      const now = performance.now();
      let value = target;
      if (!redraw && !preference.matches && progress >= 0 && window.scrollY < 2*distance &&
          panel.dataset.view === "0" && !panel.hasAttribute("data-zoom") && Math.abs(target-progress) > .002) {
        const dt = Math.min(26, now - lastTick);
        value = target + (progress-target) * Math.exp(-dt / 36);
        queue();
      }
      lastTick = now;
      if (progress===0 && value!==0) {
        reset();
        fallback.style.animation = "none";
        setPart(null);
        setLoupe(false);
        setView(0);
      }
      progress = value;
      const index = value < .21 ? 0 : value < .69 ? 1 : 2;
      if (index !== pose) {
        labels.children[pose]?.removeAttribute("data-active");
        labels.children[index].setAttribute("data-active", "");
        panel.dataset.pose = poses[index].id;
        if (index !== 0) setPart(null);
        pose = index;
      }
      if (!visible) return;
      panel.toggleAttribute("data-hide-guides", value > .15);
      vernier.style.transform = "rotate(" + value * 90 + "deg)";
      if (value < .17 || housing.style.getPropertyValue("--guides") !== "0")
        housing.style.setProperty("--guides", String(clamp(1 - value * 6)));
      sequence.draw(value, preference.matches);
    }
    function geometry() {
      reset();
      // Finish opening as the illustration reaches the top and the directory enters below.
      const rect = housing.getBoundingClientRect();
      distance = Math.max(1, rect.top + window.scrollY);
      buttonTop = panel.getBoundingClientRect().top + scrollY + zoomButton.parentElement!.offsetTop + zoomButton.offsetTop;
      const cssWidth = rect.width * (window.innerWidth <= 760 ? 1.16 : 1);
      const next = cssWidth * window.devicePixelRatio > 1600;
      if (next !== highRes) {
        highRes = next;
        imageIndex = -1;
        setDense(next);
      }
      sequence.size(cssWidth);
      follow(true);
    }
    function queue() {
      if (!visible || frame) return;
      frame = requestAnimationFrame(() => { frame = 0; follow(); });
    }
    geometry();
    const size = new ResizeObserver(geometry);
    size.observe(section);
    size.observe(panel);
    const intersection = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) follow(true);
    });
    intersection.observe(section);
    preference.addEventListener("change", geometry);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", geometry);
    return () => {
      section.removeEventListener("pointermove", reflect);
      section.removeEventListener("pointerleave", reset);
      disposed = true;
      sequence.dispose();
      cancelAnimationFrame(frame);
      size.disconnect();
      intersection.disconnect();
      preference.removeEventListener("change", geometry);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", geometry);
    };
  }, []);
  return <section className="assembly-story" ref={track} aria-label="两级行星减速器拆解">
    <div className="assembly-pin wrap" ref={pin} data-enter data-view={view} data-zoom={loupe || undefined}
      onKeyDown={e => {if(e.key==="Escape"){setLoupe(false);setPart(null);}}}>
      <h1 aria-label="精密机械设计">
        {Array.from("精密机械设计").map((letter, i) => <span aria-hidden="true" key={letter}
          style={{animationDelay: [0,35,62,85,104,119][i] + "ms"}}>{letter}</span>)}
      </h1>
      <div className="assembly-window" role="group" aria-label={views[view].description}>
        <Reticle/>
        <canvas width={768} height={496} ref={canvas} aria-hidden="true" />
        <img src={frames[0]} decoding="async" alt="两级行星减速器。每级包含一个太阳轮、三个行星轮、一个固定内齿圈和行星架。" ref={poster} width="1536" height="992" />
        <span ref={shine} className="reflections" aria-hidden="true">
          {banks.map(bank => [0,1,2].map(i => <span key={bank+i} data-bank={bank}
            style={{backgroundImage:`url(${reflections[`./assets/light-${bank}-${i}.webp`]})`}}/>))}
        </span>
        {view !== 0 && <div className="inspection-pass" key={view} aria-hidden="true">
          <span className="technical-lines" style={{backgroundImage:"url("+(dense ? drawingDetail : drawing)+")"}}/>
          {view===1 && <span style={{backgroundImage:"url("+(dense ? trainDetail : train)+")"}}/>}
        </div>}
        {loupe && <div className="loupe" aria-hidden="true" ref={lens}
          onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); magnify(e); }}
          onPointerMove={magnify}>
          <span><canvas ref={crop}/></span>
        </div>}
        <div className="locators">
          {points.map(({ name, description, x, y, end, rise }, i) =>
            <div className={"locator side-"+i} key={name}>
              <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
                <path d={`M${x} ${y} l${(i ? 1 : -1) * 8} ${rise} H${end}`} />
              </svg>
              <button type="button" aria-expanded={part === i} style={{left: x+"%", top: y+"%"}}
                onClick={() => setPart(old => old === i ? null : i)}>
                {part === i ? <X size={15}/> : <Plus size={15}/>}
                <span>{name}</span>
              </button>
              <b aria-hidden="true" style={{ left: end+"%", top: y+rise+"%" }}>{name}</b>
              {part === i && <p onClick={() => setPart(null)}>{description}</p>}
            </div>)}
        </div>
      </div>
      <div className="view-tools">
        <div className="view-options" role="group" aria-label="模型视图">
          {views.map(({label, Icon}, i) => <button key={label} aria-pressed={i===view}
            onClick={()=>inspect(i)}><Icon size={16}/>{label}</button>)}
        </div>
        <button className="inspect-toggle" aria-label="局部放大" title="局部放大" aria-pressed={loupe}
          onKeyDown={e => {
            if (!lens.current || !["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)) return;
            e.preventDefault();
            const style = getComputedStyle(lens.current);
            moveLens(parseFloat(style.getPropertyValue("--x")) + (e.key==="ArrowLeft" ? -4 : e.key==="ArrowRight" ? 4 : 0),
              parseFloat(style.getPropertyValue("--y")) + (e.key==="ArrowUp" ? -4 : e.key==="ArrowDown" ? 4 : 0));
          }}
          onClick={()=>{setPart(null);setLoupe(open=>!open);}}>{loupe?<X size={18}/>:<ZoomIn size={18}/>}</button>
      </div>
      <div className="cover-start">
        <p lang="en">Precision<br/>Mechanical<br/>Design</p>
        <a className="action begin" href={href} onPointerMove={pivot}>{action}<ArrowUpRight size={22}/></a>
      </div>
      <div className="cover-model">
        <h2>两级行星减速器</h2>
        <button className="demo-trigger" onPointerMove={pivot} onClick={() => setDemo(true)}><Play size={16} fill="currentColor"/>传动演示</button>
      </div>
      <div className="cover-foot">
        <h2>两级行星减速器</h2>
        <button className="assembly-hint" onClick={()=>{
          const top=canvas.current!.parentElement!.getBoundingClientRect().top+window.scrollY;
          window.scrollTo({top:Math.ceil(top),behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"instant":"smooth"});
        }}><ArrowDown size={18}/>滚动拆解</button>
        <div className="assembly-caption" ref={captions}>
          {poses.map((pose, index) => <div key={pose.id} data-active={index === 0 ? "" : undefined}>
            {index === 0 && view !== 0
              ? <><strong>{view === 1 ? "轮系 · 追踪动力传递" : "线稿 · 辨认装配关系"}</strong>
                  <p>{view === 1 ? "浅色轮廓标出壳体的位置。前一级的行星架带动后一级的太阳轮。" : "沿轴线观察两端的轴承与端盖，再切回装配图核对零件位置。"}</p></>
              : <><strong>{pose.title}</strong><p>{pose.text}</p></>}
          </div>)}
        </div>
        <span className="gear-ratio">i = 16∶1</span>
      </div>
    </div>
    {demo && <Transmission close={() => setDemo(false)}/>}
  </section>;
}
