import { beamReactions } from "./mechanics";
import { useId, useState } from "react";
import "./free-body.css";

interface Beam {
  spanMeters: number;
  loadPositionMeters: number;
  loadNewtons: number;
}

export function readBeam(parameters: Record<string, unknown>): Beam | undefined {
  const { spanMeters, loadPositionMeters, loadNewtons } = parameters;
  const finite = (value: unknown): value is number =>
    typeof value === "number" && Number.isFinite(value);
  if (
    finite(spanMeters) && spanMeters > 0 &&
    finite(loadNewtons) && loadNewtons > 0 &&
    finite(loadPositionMeters) && loadPositionMeters >= 0 && loadPositionMeters <= spanMeters
  ) return { spanMeters, loadPositionMeters, loadNewtons };
}

const format = new Intl.NumberFormat("zh-CN", { maximumSignificantDigits: 4 }).format;

function Support({ x, roller }: { x: number; roller?: boolean }) {
  return (
    <g transform={`translate(${x} 112)`} stroke="#c2d6ff" strokeWidth="1.7" fill="#183970">
      <path d="M0 0 -13 23H13Z" />
      <circle r="4" />
      {roller && <><circle cx="-8" cy="27" r="4" /><circle cx="8" cy="27" r="4" /></>}
      <g transform={`translate(0 ${roller ? 32 : 24})`}>
        <path d="M-19 0H19 M-13 0l-5 6m13-6-5 6m13-6-5 6m13-6-5 6m13-6-5 6" />
      </g>
    </g>
  );
}

function ForceArrow({ x, tip, length, color }: {
  x: number; tip: number; length: number; color: string;
}) {
  if (length === 0) return null;
  const head = Math.min(9, Math.abs(length));
  return (
    <g transform={`translate(${x} ${tip}) scale(1 ${Math.sign(length)})`} fill={color}>
      <path d={`M0 0 L${-head / 2} ${head} H${head / 2}Z`} />
      <path d={`M0 ${head / 2}V${Math.abs(length)}`} stroke={color} strokeWidth="3" />
    </g>
  );
}

export function FreeBodyBench({ title, spanMeters, loadPositionMeters, loadNewtons }: Beam & { title: string }) {
  const [isolated, setIsolated] = useState(false);
  const [position, setPosition] = useState(loadPositionMeters);
  const grid = useId();
  const { fraction, left, right } = beamReactions({ spanMeters, loadNewtons }, position);
  const x = 54 + 372 * fraction;

  return (
    <section className="force-bench" aria-label={title}>
      <header>
        <h3>{title}</h3>
        <button type="button" aria-pressed={isolated} onClick={() => setIsolated(!isolated)}>
          隔离梁
        </button>
      </header>
      <svg viewBox="0 0 480 214" className="force-plate" role="img"
        aria-label={`向下集中力 ${format(loadNewtons)} N，距 A 点 ${format(position)} m。` +
          (isolated ? `A 点水平反力为零，竖向反力 ${format(left)} N，B 点竖向反力 ${format(right)} N。` : "A 点为固定铰支，B 点为水平滚支。")}>
        <defs>
          <pattern id={grid} width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M20 0H0V20" fill="none" stroke="#55729e" strokeWidth=".6" />
          </pattern>
        </defs>
        <rect width="480" height="214" fill={`url(#${grid})`} />
        <path d="M54 189H426m-372-6v12m372-12v12" stroke="#afc4e4" fill="none" />
        <text x="240" y="183" textAnchor="middle">L = {format(spanMeters)} m</text>
        <rect x="48" y="101" width="384" height="11" fill="#cfdded" stroke="#f6f7fb" />
        <text x="43" y="97" textAnchor="end">A</text>
        <text x="437" y="97">B</text>
        <ForceArrow x={x} tip={100} length={-59} color="#ffae76" />
        <path d={`M240 29V37H${x}V41`} stroke="#ffae76" fill="none"/>
        <text x="240" y="23" textAnchor="middle" fill="#ffbf91">P = {format(loadNewtons)} N</text>
        {isolated ? (
          <g key="forces" className="force-layer">
            <ForceArrow x={54} tip={113} length={59 * (1 - fraction)} color="#8ae0d3" />
            <ForceArrow x={426} tip={113} length={59 * fraction} color="#8ae0d3" />
            <text x="64" y="143" fill="#adf1e2">Aᵧ</text>
            <text x="416" y="143" textAnchor="end" fill="#adf1e2">Bᵧ</text>
          </g>
        ) : (
          <g key="supports" className="force-layer"><Support x={54} /><Support x={426} roller /></g>
        )}
      </svg>
      <div className="force-controls">
        <label>
          <span>载荷距 A 点 <b>{format(position)} m</b></span>
          <input type="range" aria-label="载荷距 A 点" aria-valuetext={format(position) + " 米"}
            min={0} max={spanMeters} step="any" value={position}
            onChange={(event) => setPosition(event.currentTarget.valueAsNumber)} />
        </label>
        <button type="button" onClick={() => setPosition(spanMeters / 2)}>移至跨中</button>
      </div>
      {isolated ? (
        <div className="force-result">
          <dl>
            <div><dt>A 点水平 Aₓ</dt><dd>0 N</dd></div>
            <div><dt>A 点竖向 Aᵧ</dt><dd>{format(left)} N</dd></div>
            <div><dt>B 点竖向 Bᵧ</dt><dd>{format(right)} N</dd></div>
          </dl>
          <p>绕 A 点取矩，Bᵧ × L = P × x。两端的竖向反力之和等于 P。</p>
        </div>
      ) : <p className="force-note">A 端铰接，B 端可沿水平面滚动。忽略梁自重。点击「隔离梁」查看支座对梁的作用力。</p>}
    </section>
  );
}
