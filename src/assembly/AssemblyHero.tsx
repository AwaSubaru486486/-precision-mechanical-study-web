import { useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Play, Plus, X } from "lucide-react";
import { renderSequence } from "./renderSequence";
import { Transmission } from "./Transmission";
import "./assembly.css";

const images = import.meta.glob<string>("./assets/planetary-*.webp", { eager: true, import: "default" });
const frames = Object.keys(images).sort().map(path => images[path]);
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
  const [demo, setDemo] = useState(false);
  const track = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const captions = useRef<HTMLDivElement>(null);
  const shine = useRef<HTMLSpanElement>(null);
  const poster = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => {
    const section = track.current!, panel = pin.current!, surface = canvas.current!;
    const labels = captions.current!, fallback = poster.current!;
    let disposed = false;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const sequence = renderSequence(surface, () => { if (visible) follow(true); });
    let frame = 0, progress = -1, pose = -1, imageIndex = -1;
    let distance = 1, visible = true;
    const pointer = matchMedia("(pointer:fine) and (hover:hover)");
    const light = shine.current!;
    const housing = surface.parentElement!;
    function reflect(e:PointerEvent) {
      if (!pointer.matches || preference.matches || progress!==0 || e.pointerType!=="mouse") return;
      const rect=housing.getBoundingClientRect();
      const x=(e.clientX-rect.left)/rect.width, y=(e.clientY-rect.top)/rect.height;
      if (x<.19 || x>.81 || y<0 || y>1) { reset(); return; }
      housing.style.translate = ((x-.5)*14)+"px "+((y-.5)*7)+"px";
      light.style.transform = "translateX("+((x-.5)*110)+"%)";
      light.style.opacity = "1";
    }
    function reset(){
      housing.style.translate="";
      light.style.opacity="0";
    }
    section.addEventListener("pointermove", reflect);
    section.addEventListener("pointerleave", reset);
    function follow(redraw = false) {
      if (disposed) return;
      const scroll = clamp(window.scrollY / distance);
      const value = preference.matches ? (scroll >= .5 ? 1 : 0) : Math.round(scroll * 64) / 64;
      if (!redraw && progress === value) return;
      if (progress===0 && value!==0) reset();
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
      panel.style.setProperty("--turn", value * 40 + "deg");
      panel.style.setProperty("--guides", String(clamp(1 - value * 6)));
      if (preference.matches || !sequence.draw(value * 64)) {
        const next = Math.round(value * (frames.length - 1));
        if (next !== imageIndex) fallback.src = frames[next];
        imageIndex = next;
        if (panel.dataset.renderer !== "poster") panel.dataset.renderer = "poster";
      } else if (panel.dataset.renderer !== "sequence") {
        panel.dataset.renderer = "sequence";
      }
    }
    function geometry() {
      // Finish opening as the illustration reaches the top and the directory enters below.
      distance = Math.max(1, surface.parentElement!.getBoundingClientRect().top + window.scrollY);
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
    <div className="assembly-pin wrap" ref={pin} data-enter>
      <h1 aria-label="精密机械设计">
        {Array.from("精密机械设计").map((letter, i) => <span aria-hidden="true" key={letter}
          style={{animationDelay: [0,35,62,85,104,119][i] + "ms"}}>{letter}</span>)}
      </h1>
      <div className="assembly-window" role="group" aria-label="两级同轴行星减速器局部剖视">
        <Reticle/>
        <img src={frames[0]} alt="两级行星减速器。每级包含一个太阳轮、三个行星轮、一个固定内齿圈和行星架。" ref={poster} width="1536" height="992" />
        <canvas width={768} height={496} ref={canvas} aria-hidden="true" />
        <span className="housing-mask" aria-hidden="true" style={{maskImage:"url("+frames[0]+")"}}><span ref={shine}/></span>
        <div className="locators" onKeyDown={e => { if (e.key === "Escape") setPart(null); }}>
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
      <div className="cover-start">
        <p lang="en">Precision<br/>Mechanical<br/>Design</p>
        <a className="action begin" href={href}>{action}<ArrowUpRight size={22}/></a>
      </div>
      <div className="cover-model">
        <h2>两级行星减速器</h2>
        <button className="demo-trigger" onClick={() => setDemo(true)}><Play size={16} fill="currentColor"/>传动演示</button>
      </div>
      <div className="cover-foot">
        <h2>两级行星减速器</h2>
        <div className="assembly-hint"><ArrowDown size={18}/>滚动拆解</div>
        <div className="assembly-caption" ref={captions}>
          {poses.map((pose, index) => <div key={pose.id} data-active={index === 0 ? "" : undefined}>
            <strong>{pose.title}</strong><p>{pose.text}</p>
          </div>)}
        </div>
        <span className="gear-ratio">i = 16∶1</span>
      </div>
    </div>
    {demo && <Transmission close={() => setDemo(false)}/>}
  </section>;
}
