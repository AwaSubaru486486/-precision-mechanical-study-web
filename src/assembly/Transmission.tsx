import { type PointerEvent, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, Pause, Play, RotateCcw, StepForward, X } from "lucide-react";
import "./transmission.css";

// Same 20° involute, module 4, and tooth counts as the machined model.
function profile(teeth: number, internal = false) {
  const pitch = 2 * teeth, angle = Math.PI / 9;
  const root = pitch + (internal ? 5 : -5), tip = pitch + (internal ? -4 : 4);
  const base = pitch * Math.cos(angle), start = Math.max(root, base);
  const radii = [root, ...Array.from({length: 5}, (_, i) => start + (tip - start) * i / 4)];
  const flank = radii.map(r => {
    const a = Math.acos(Math.min(1, base / r));
    return { r, offset: Math.PI / (2 * teeth) + (internal ? 1 : -1) * (Math.tan(a) - a - Math.tan(angle) + angle) };
  });
  return Array.from({length: teeth}, (_, i) => {
    const point = (r: number, a: number) => (r*Math.cos(a)).toFixed(2) + "," + (r*Math.sin(a)).toFixed(2);
    const t = 2 * Math.PI * i / teeth;
    return [...flank.map(p => point(p.r, t - p.offset)), ...flank.slice().reverse().map(p => point(p.r, t + p.offset))].join(" ");
  }).join(" ");
}
const small = profile(18);
const crown = profile(54, true);

function Stage({ turns }: { turns: number }) {
  const input = turns * 360, carrier = input / 4;
  return <svg className="gear-plan" viewBox="-133 -133 266 266" aria-hidden="true">
    <circle r="126" fill="none" stroke="currentColor" strokeWidth="1.6"/>
    <polygon points={crown} fill="none" stroke="currentColor" strokeWidth="1.6"/>
    {[0,120,240].map(angle => <g key={angle} transform={`rotate(${angle+carrier}) translate(72 0)`}>
      <g transform={`rotate(${10-(input-carrier)})`}>
        <polygon points={small} fill="#bcd2ff"/>
        <circle cx="25" r="3" fill="var(--board)"/>
      </g>
      <circle r="9" fill="var(--board)" stroke="white" strokeWidth="2"/>
    </g>)}
    <g transform={`rotate(${input})`}>
      <polygon points={small} fill="var(--brass)" />
      <circle r="12" fill="var(--board)" />
      <path d="M16 0H29" stroke="var(--board)" strokeWidth="4" />
    </g>
    <g transform={`rotate(${carrier})`}>
      <path d="M72 0-36 62.354V-62.354Z" fill="none" stroke="white" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="72" r="6" fill="#ff924d" />
      <path d="M120 -7V7" stroke="#ff924d" strokeWidth="8"/>
    </g>
  </svg>;
}

function dialAngle(event: PointerEvent, box: DOMRect) {
  const x = event.clientX - box.left - box.width / 2;
  const y = event.clientY - box.top - box.height / 2;
  return Math.hypot(x, y) < box.width * .06 ? null : Math.atan2(y, x);
}

export function Transmission({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [turns, setTurns] = useState(0);
  const [target, setTarget] = useState(0);
  const drag = useRef<{ pointerId: number; box: DOMRect; angle: number | null } | null>(null);
  const playing = turns < target;
  useLayoutEffect(() => { dialog.current?.showModal(); }, []);
  useLayoutEffect(() => {
    if (!playing) return;
    let handle = 0, previous = performance.now();
    const tick = (time: number) => {
      const elapsed = Math.min(64, Math.max(0, time - previous));
      previous = time;
      setTurns(t => Math.min(target, t + elapsed / 1000));
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [target, playing]);
  function seek(value: number) {
    setTarget(0);
    setTurns(Math.min(16, Math.max(0, value)));
  }
  function crank(event: PointerEvent<HTMLDivElement>) {
    const grip = drag.current;
    if (!grip || grip.pointerId !== event.pointerId || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const next = dialAngle(event, grip.box);
    if (grip.angle !== null && next !== null) {
      // Cross the ±π seam by the shorter arc. Position is measured in turns.
      const delta = (next - grip.angle) / (2 * Math.PI);
      const arc = delta - Math.round(delta);
      // Several pointer events can share one React render. Accumulate every arc.
      setTurns(previous => Math.min(16, Math.max(0, previous + arc)));
    }
    grip.angle = next;
  }
  function run(step: boolean) {
    if (playing && !step) { setTarget(turns); return; }
    const start = turns >= 16 ? 0 : turns;
    const end = step ? Math.floor(start) + 1 : 16;
    const reducedStep = step && matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTurns(reducedStep ? end : start);
    setTarget(end);
  }
  return <dialog className="transmission" ref={dialog} onClose={close} aria-label="两级传动演示"
    onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
    <div>
      <header><h2>两级行星减速器</h2><button aria-label="关闭演示" onClick={() => dialog.current?.close()}><X/></button></header>
      <p>顺时针拨动左图，或拖动刻度改变输入圈数。橙色标记跟着行星架转动。</p>
      <div className="drive-plans">
        <div>
          <div className="hand-wheel" onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0 || drag.current) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            // The dialog can still be moving. Keep the axle fixed for this gesture.
            const box = event.currentTarget.getBoundingClientRect();
            drag.current = { pointerId: event.pointerId, box, angle: dialAngle(event, box) };
            seek(turns);
          }} onPointerMove={crank} onLostPointerCapture={event => {
            if (event.pointerId === drag.current?.pointerId) drag.current = null;
          }}>
            <Stage turns={turns}/>
          </div>
          <span>Ⅰ　4 ∶ 1</span>
        </div>
        <ArrowRight aria-hidden="true"/>
        <div><Stage turns={turns/4}/><span>Ⅱ　4 ∶ 1</span></div>
      </div>
      <div className="drive-values">
        {["输入轴","一级输出","二级输出"].map((label,i) =>
          <span key={label}><em>{label}</em><b>{(turns/4**i).toFixed(2)}</b> 圈</span>)}
      </div>
      <div className="drive-scale">
        <input type="range" min="0" max="16" step=".01" value={turns} aria-label="输入轴圈数"
          aria-valuetext={turns.toFixed(2)+" 圈"} onChange={event => seek(event.target.valueAsNumber)}/>
        <div aria-hidden="true">{[0,4,8,12,16].map(n => <span key={n}>{n}</span>)}</div>
      </div>
      <div className="drive-buttons">
        <button onClick={() => run(false)}>{playing ? <Pause/> : <Play/>}{playing ? "暂停" : turns === 16 ? "重播" : "播放"}</button>
        <button onClick={() => run(true)} disabled={playing}><StepForward/>转到下一整圈</button>
        <button aria-label="复位" onClick={() => seek(0)}><RotateCcw/></button>
      </div>
      <p>太阳轮 18 齿，内齿圈 54 齿。每级传动比为 1 + 54 / 18 = 4。第一级的行星架带动第二级太阳轮，因此输入轴转 16 圈，输出轴同向转 1 圈。</p>
    </div>
  </dialog>;
}
