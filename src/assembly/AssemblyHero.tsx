import { useEffect, useRef } from "react";
import { ArrowDown, ArrowRight, Box, ChevronDown } from "lucide-react";
import assembled from "./assets/assembled.webp";
import opening from "./assets/opening.webp";
import exploded from "./assets/exploded.webp";
import type { loadStage } from "./renderStage";
import "./assembly.css";

const poses = [
  { title: "整机装配", text: "转动手轮，丝杠通过螺母带动工作台沿双轴直线移动。", image: assembled },
  { title: "打开工作台", text: "沿螺钉轴线抬起台面，可以看见导向套和连接台面的铜螺母。", image: opening },
  { title: "传动与导向", text: "中央丝杠负责传动，两侧平行轴负责导向。对照左右两组导向套，找出台面载荷传给底座的路径。", image: exploded },
];
const clamp = (x: number) => Math.min(1, Math.max(0, x));

export function AssemblyHero({ href, action }: { href: string; action: string }) {
  const track = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scrubber = useRef<HTMLInputElement>(null);
  const percent = useRef<HTMLOutputElement>(null);
  const captions = useRef<HTMLDivElement>(null);
  const poster = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const section = track.current!, panel = pin.current!, surface = canvas.current!;
    const slider = scrubber.current!, counter = percent.current!;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const controller = new AbortController();
    let stage: Awaited<ReturnType<typeof loadStage>> | undefined;
    let frame = 0, progress = 0, pose = -1, top = 0, distance = 1, visible = true;
    const scrollFraction = () => clamp((window.scrollY - top) / distance);
    const display = (value: number, redraw = false) => {
      const next = Math.round(clamp(value) * 100);
      if (next === progress && !redraw && pose >= 0) return;
      progress = next;
      const index = next < 26 ? 0 : next < 73 ? 1 : 2;
      if (pose !== index) {
        captions.current!.children[pose]?.removeAttribute("data-active");
        captions.current!.children[index].setAttribute("data-active", "");
        pose = index;
        if (!stage) poster.current!.src = poses[index].image;
      }
      slider.value = String(next);
      slider.setAttribute("aria-valuetext", poses[index].title + "，拆解 " + next + "%");
      counter.textContent = next + "%";
      if (visible) stage?.draw(next / 100);
    };
    function follow(redraw = false) {
      if (preference.matches) return display(progress / 100, redraw);
      display(scrollFraction(), redraw);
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
    function input() {
      const value = Number(slider.value) / 100;
      if (!preference.matches) {
        // An orientation or font change can precede the resize observer by a frame.
        measureTrack();
        window.scrollTo({ top: top + value * distance, behavior: "instant" });
      }
      display(value);
    }
    function preferenceChange() {
      geometry();
    }
    function usePoster() {
      if (controller.signal.aborted) return;
      poster.current!.src = poses[pose].image;
      panel.dataset.renderer = "poster";
      stage?.dispose();
      stage = undefined;
    }
    geometry();
    panel.dataset.renderer = "poster";
    const size = new ResizeObserver(geometry);
    size.observe(section);
    size.observe(panel);
    const intersection = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) follow(true);
    });
    intersection.observe(section);
    surface.addEventListener("webglcontextlost", usePoster);
    slider.addEventListener("input", input);
    preference.addEventListener("change", preferenceChange);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", geometry);
    import("./renderStage").then(({ loadStage }) => loadStage(surface, controller.signal))
      .then(loaded => {
        if (controller.signal.aborted) return loaded.dispose();
        stage = loaded;
        follow(true);
        panel.dataset.renderer = "webgl";
      }).catch(usePoster);
    return () => {
      controller.abort();
      surface.removeEventListener("webglcontextlost", usePoster);
      stage?.dispose();
      cancelAnimationFrame(frame);
      size.disconnect();
      intersection.disconnect();
      slider.removeEventListener("input", input);
      preference.removeEventListener("change", preferenceChange);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", geometry);
    };
  }, []);
  return <section className="assembly-story" ref={track} aria-label="丝杠微调滑台拆解">
    <div className="assembly-pin wrap" ref={pin}>
      <div className="assembly-intro">
        <h1 aria-label="精密机械设计"><span>精密机械</span><span>设计</span></h1>
        <p className="assembly-translation" lang="en">Precision Mechanical Design</p>
        <p className="assembly-hint"><ArrowDown size={16} /><span>下滑拆解滑台，继续浏览课程目录。</span></p>
        <a className="action" href={href}>{action}<ArrowRight size={18} /></a>
      </div>
      <figure className="assembly-figure">
        <figcaption><Box size={19}/><h2>丝杠微调滑台</h2><span>装配示意</span></figcaption>
        <div className="assembly-window" role="img" aria-label="丝杠微调滑台三维装配示意：上方是工作台，下方是底座，中间装有双导向轴、丝杠与螺母，手轮位于轴端。">
          <img src={assembled} alt="" ref={poster} width="960" height="620" />
          <canvas ref={canvas} aria-hidden="true" />
        </div>
        <div className="assembly-controls">
          <div className="assembly-caption" ref={captions}>
            {poses.map((pose, index) => <div key={pose.title} data-active={index === 0 ? "" : undefined}>
              <strong>{pose.title}</strong><p>{pose.text}</p>
            </div>)}
          </div>
          <div className="assembly-scrub">
            <label htmlFor="stage-scrub">拆解进度</label>
            <input id="stage-scrub" type="range" min="0" max="100" step="1" defaultValue="0" ref={scrubber}/>
            <output ref={percent} htmlFor="stage-scrub" aria-live="off">0%</output>
          </div>
        </div>
      </figure>
      <a className="assembly-skip" href="#library">章节目录 <ChevronDown size={16}/></a>
    </div>
  </section>;
}
