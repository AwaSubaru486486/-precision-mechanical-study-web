import { useEffect, useRef } from "react";
import { ArrowDown, ArrowRight, Box, ChevronDown } from "lucide-react";
import type { loadStage } from "./renderStage";
import "./assembly.css";

const images = import.meta.glob<string>("./assets/planetary-*.webp", { eager: true, import: "default" });
const frames = Object.keys(images).sort().map(path => images[path]);
const poses = [
  { id: "assembled", title: "合拢 · 动力从轴端输入", text: "壳体局部剖开。透过齿圈，可以看到太阳轮与行星轮的啮合。" },
  { id: "axial", title: "开壳 · 沿主轴分级", text: "两端的端盖与轴承拉开。第一级行星架和第二级太阳轮连在一起，把转动传给下一级。" },
  { id: "radial", title: "展开 · 看清两级轮系", text: "每级三颗行星轮围绕太阳轮。两级齿圈固定时，每级减速四倍，串联后传动比为 16∶1。" },
];
const clamp = (x: number) => Math.min(1, Math.max(0, x));

export function AssemblyHero({ href, action }: { href: string; action: string }) {
  const track = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const captions = useRef<HTMLDivElement>(null);
  const poster = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const section = track.current!, panel = pin.current!, surface = canvas.current!;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const controller = new AbortController();
    let stage: Awaited<ReturnType<typeof loadStage>> | undefined;
    let frame = 0, progress = -1, pose = -1, imageIndex = -1;
    let top = 0, distance = 1, visible = true, attempted = false;
    function follow(redraw = false) {
      const scroll = clamp((window.scrollY - top) / distance);
      const value = preference.matches ? (scroll >= .5 ? 1 : 0) : scroll;
      if (!redraw && progress === value) return;
      progress = value;
      const index = value < .21 ? 0 : value < .69 ? 1 : 2;
      if (index !== pose) {
        captions.current!.children[pose]?.removeAttribute("data-active");
        captions.current!.children[index].setAttribute("data-active", "");
        panel.dataset.pose = poses[index].id;
        pose = index;
      }
      if (!stage || preference.matches) {
        const next = Math.round(value * (frames.length - 1));
        if (next !== imageIndex) poster.current!.src = frames[next];
        imageIndex = next;
        panel.dataset.renderer = "poster";
      } else if (visible) {
        stage.draw(value);
        panel.dataset.renderer = "webgl";
      }
    }
    function measureTrack() {
      const offset = Math.min(0, window.innerHeight - panel.offsetHeight);
      panel.style.top = offset + "px";
      top = section.getBoundingClientRect().top + window.scrollY - offset;
      distance = Math.max(1, section.clientHeight - panel.offsetHeight);
    }
    function geometry() {
      measureTrack();
      follow(true);
    }
    function queue() {
      if (!visible || frame) return;
      frame = requestAnimationFrame(() => { frame = 0; follow(); });
    }
    function usePoster() {
      if (controller.signal.aborted) return;
      const previous = stage;
      stage = undefined;
      follow(true);
      previous?.dispose();
    }
    function loadGraphics() {
      geometry();
      if (preference.matches || attempted) return;
      attempted = true;
      import("./renderStage").then(({ loadStage }) => loadStage(surface, controller.signal))
        .then(loaded => {
          if (controller.signal.aborted) return loaded.dispose();
          stage = loaded;
          follow(true);
        }).catch(usePoster);
    }
    loadGraphics();
    const size = new ResizeObserver(geometry);
    size.observe(section);
    size.observe(panel);
    const intersection = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) follow(true);
    });
    intersection.observe(section);
    surface.addEventListener("webglcontextlost", usePoster);
    preference.addEventListener("change", loadGraphics);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", geometry);
    return () => {
      controller.abort();
      surface.removeEventListener("webglcontextlost", usePoster);
      stage?.dispose();
      cancelAnimationFrame(frame);
      size.disconnect();
      intersection.disconnect();
      preference.removeEventListener("change", loadGraphics);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", geometry);
    };
  }, []);
  return <section className="assembly-story" ref={track} aria-label="两级行星减速器拆解">
    <div className="assembly-pin wrap" ref={pin}>
      <div className="assembly-intro">
        <h1 aria-label="精密机械设计"><span>精密机械</span><span>设计</span></h1>
        <p className="assembly-translation" lang="en">Precision Mechanical Design</p>
        <p className="assembly-hint"><ArrowDown size={16} /><span>向下滚动，拆开减速器。</span></p>
        <a className="action" href={href}>{action}<ArrowRight size={18} /></a>
      </div>
      <figure className="assembly-figure">
        <figcaption><Box size={19}/><h2>两级行星减速器</h2><span>局部剖视</span></figcaption>
        <div className="assembly-window" role="img" aria-label="两级同轴行星减速器局部剖视。每级包含一个太阳轮、三个行星轮、一个固定内齿圈和行星架。">
          <img src={frames[0]} alt="" ref={poster} width="960" height="620" />
          <canvas ref={canvas} aria-hidden="true" />
        </div>
        <div className="assembly-controls">
          <div className="assembly-caption" ref={captions}>
            {poses.map((pose, index) => <div key={pose.title} data-active={index === 0 ? "" : undefined}>
              <strong>{pose.title}</strong><p>{pose.text}</p>
            </div>)}
          </div>
        </div>
      </figure>
      <a className="assembly-skip" href="#library">章节目录 <ChevronDown size={16}/></a>
    </div>
  </section>;
}
