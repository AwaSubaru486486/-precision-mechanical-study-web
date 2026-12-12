import { Digits } from "./Digits";
import { useEffect, useId, useRef, useState } from "react";
import { Layers, Pause, Play, RotateCcw } from "lucide-react";
import "./bench.css";

// Oblique projection of a schematic linear slide. The two upper faces are
// wound separately so the same dimensions drive both assembly views.
function point(x: number, y: number, z: number) {
  return [300 + x + 0.78 * y, 186 - 0.31 * x + 0.6 * y - z];
}
function face(vertices: number[][]) {
  return vertices.map((v) => point(v[0], v[1], v[2]).join(",")).join(" ");
}
type Finish = readonly [string, string, string];
const steel: Finish = ["#e8e8df", "#95a3af", "#637486"];
const base: Finish = ["#8194ab", "#3f536c", "#263750"];
const orange: Finish = ["#ff9a58", "#df6029", "#ae431e"];
function Bar({
  x,
  y,
  z,
  w,
  d,
  h,
  finish,
}: {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  h: number;
  finish: Finish;
}) {
  const r = x + w,
    f = y + d,
    t = z + h;
  return (
    <g stroke="#1d3454" strokeWidth="0.8" strokeLinejoin="round">
      <polygon
        fill={finish[2]}
        points={face([
          [x, y, z],
          [x, f, z],
          [x, f, t],
          [x, y, t],
        ])}
      />
      <polygon
        fill={finish[1]}
        points={face([
          [x, f, z],
          [r, f, z],
          [r, f, t],
          [x, f, t],
        ])}
      />
      <polygon
        fill={finish[0]}
        points={face([
          [x, y, t],
          [r, y, t],
          [r, f, t],
          [x, f, t],
        ])}
      />
    </g>
  );
}
function Bolt({ x, y, z }: { x: number; y: number; z: number }) {
  const [cx, cy] = point(x, y, z);
  return (
    <g transform={`translate(${cx} ${cy}) rotate(-16)`}>
      <ellipse rx="5.2" ry="3.2" fill="#a1acb7" stroke="#48556a" />
      <ellipse rx="2.3" ry="1.4" fill="#314053" />
    </g>
  );
}

export function CoordinateBench({
  start = 0,
  end = 4,
  title = "坐标实验",
}: {
  start?: number;
  end?: number;
  title?: string;
}) {
  const [position, setPosition] = useState(end);
  const [exploded, setExploded] = useState(false);
  const dragging = useRef<{ id: number; x: number; value: number } | null>(
    null,
  );
  const span = Math.max(Math.abs(end - start), 1),
    min = start - span,
    max = start + span;
  const step = span / 100,
    offset = ((position - start) / span) * 155;
  const [cx, cy] = point(offset, 0, 0);
  const [ax, ay] = point(0, 89, 0),
    [bx, by] = point(offset, 89, 0);
  const uid = useId();
  const [sweepFrom, setSweepFrom] = useState<number | null>(null);
  useEffect(() => {
    if (sweepFrom === null) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const target = sweepFrom > start ? min : max;
    if (reduce.matches) {
      setPosition(target);
      setSweepFrom(null);
      return;
    }
    const started = performance.now();
    let frame = 0;
    const stop = () => setSweepFrom(null);
    const tick = (now: number) => {
      const time = Math.min(1, (now - started) / 3200);
      // One outward and return stroke, with zero velocity at both ends.
      const fraction = (1 - Math.cos(time * 2 * Math.PI)) / 2;
      setPosition(
        start +
          Math.round(
            (sweepFrom + fraction * (target - sweepFrom) - start) / step,
          ) *
            step,
      );
      if (time < 1) frame = requestAnimationFrame(tick);
      else {
        setPosition(sweepFrom);
        stop();
      }
    };
    frame = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", stop);
    reduce.addEventListener("change", stop);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", stop);
      reduce.removeEventListener("change", stop);
    };
  }, [sweepFrom, start, min, max, step]);
  const move = (value: number) => {
    setSweepFrom(null);
    setPosition(value);
  };

  return (
    <section className="bench" aria-label={title}>
      <div className="bench-heading">
        <h3>{title}</h3>
        <div className="bench-tools">
          <button
            className="drive"
            aria-label={sweepFrom === null ? "演示行程" : "暂停演示"}
            onClick={() => setSweepFrom(sweepFrom === null ? position : null)}
          >
            {sweepFrom === null ? <Play size={15} /> : <Pause size={15} />}
            <span>{sweepFrom === null ? "演示" : "暂停"}</span>
          </button>
          <button
            className="view-switch"
            aria-pressed={exploded}
            onClick={() => setExploded(!exploded)}
          >
            <Layers size={15} />
            {exploded ? "合拢视图" : "分解视图"}
          </button>
        </div>
      </div>
      <svg
        className="machine"
        viewBox="0 0 600 365"
        role="img"
        aria-labelledby={uid}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          setSweepFrom(null);
          dragging.current = { id: e.pointerId, x: e.clientX, value: position };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const drag = dragging.current;
          if (drag?.id !== e.pointerId) return;
          const scale = e.currentTarget.getBoundingClientRect().width / 600;
          const value =
            drag.value + (((e.clientX - drag.x) / scale) * span) / 155;
          setPosition(
            Math.min(
              max,
              Math.max(min, start + Math.round((value - start) / step) * step),
            ),
          );
        }}
        onLostPointerCapture={() => {
          dragging.current = null;
        }}
      >
        <title id={uid}>直线滑台坐标示意，橙色滑块标记 B 点</title>
        <g className="bench-grid" stroke="currentColor" strokeWidth=".65">
          {Array.from({ length: 18 }, (_, i) => (
            <polyline
              key={i}
              points={face([
                [-390 + i * 48, -230, -22],
                [-390 + i * 48, 260, -22],
              ])}
            />
          ))}
          {Array.from({ length: 12 }, (_, i) => (
            <polyline
              key={i}
              points={face([
                [-400, -240 + i * 48, -22],
                [400, -240 + i * 48, -22],
              ])}
            />
          ))}
        </g>
        <Bar x={-210} y={-59} z={-14} w={420} d={118} h={15} finish={base} />
        <Bar x={-210} y={-59} z={1} w={420} d={118} h={10} finish={steel} />
        {[-190, -100, 0, 100, 190].flatMap((x) =>
          [-50, 50].map((y) => <Bolt key={x + ":" + y} x={x} y={y} z={11} />),
        )}
        <g className={"rail-layer" + (exploded ? " lifted" : "")}>
          {[-36, 19].map((y) => (
            <Bar
              key={y}
              x={-204}
              y={y}
              z={11}
              w={408}
              d={17}
              h={13}
              finish={steel}
            />
          ))}
          {Array.from({ length: 41 }, (_, i) => (
            <polyline
              key={i}
              points={face([
                [-200 + i * 10, 38, 11],
                [-200 + i * 10, i % 5 === 0 ? 48 : 43, 11],
              ])}
              stroke="#35455b"
              strokeWidth={i % 5 === 0 ? 1.8 : 1}
            />
          ))}
        </g>
        <g transform={`translate(${cx - 300} ${cy - 186})`}>
          <g className={"carriage-layer" + (exploded ? " lifted" : "")}>
            <Bar x={-32} y={-40} z={24} w={64} d={80} h={9} finish={base} />
            <Bar x={-35} y={-42} z={33} w={70} d={84} h={13} finish={orange} />
            {[-23, 23].flatMap((x) =>
              [-28, 28].map((y) => (
                <Bolt key={x + ":" + y} x={x} y={y} z={46} />
              )),
            )}
            <polyline
              points={face([
                [0, -42, 46],
                [0, 42, 46],
                [0, 42, 33],
              ])}
              fill="none"
              stroke="#79351d"
              strokeWidth="1.8"
            />
          </g>
        </g>
        {exploded && (
          <g stroke="#f0e2c9" strokeDasharray="3 5" opacity=".65">
            {[-25, 25].map((dx) => (
              <polyline
                key={dx}
                fill="none"
                points={face([
                  [offset + dx, 34, 23],
                  [offset + dx, 34, 76],
                ])}
              />
            ))}
          </g>
        )}
        <g className="dimension" stroke="#ffe3a9" fill="#ffe3a9">
          <line x1={ax} y1={ay} x2={bx} y2={by} />
          {[
            [ax, ay],
            [bx, by],
          ].map(([x, y], i) => (
            <g key={i}>
              <line x1={x - 4} y1={y - 6} x2={x + 4} y2={y + 6} />
              <text x={x} y={y + (i ? 29 : -13)} stroke="none">
                {i ? "B" : "A"}
              </text>
            </g>
          ))}
        </g>
      </svg>
      <div className="bench-controls">
        <div className="readout">
          <span>AB 距离</span>
          <strong>
            <Digits columns={span.toFixed(2).length}>{Math.abs(position - start).toFixed(2)}</Digits> <small>mm</small>
          </strong>
        </div>
        <label>
          <span>
            B 点坐标 <output><Digits columns={Math.max(min.toFixed(2).length, max.toFixed(2).length)}>{position.toFixed(2)}</Digits> mm</output>
          </span>
          <input
            aria-label="B 点坐标"
            type="range"
            min={min}
            max={max}
            step={step}
            value={position}
            onChange={(e) => move(Number(e.target.value))}
          />
        </label>
        <button
          className="reset"
          aria-label="复位点 B"
          onClick={() => move(end)}
        >
          <RotateCcw size={17} />
        </button>
      </div>
    </section>
  );
}
