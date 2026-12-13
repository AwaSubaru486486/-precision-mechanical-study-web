import { type Overlay, PlateOverlay } from "../figures/solutionPlates";
import { Fragment, memo, type ComponentType } from "react";
import { X } from "lucide-react";
import { useFigureZoom } from "../figures/useFigureZoom";
import { DiagramPad } from "../figures/DiagramPad";
import { Comparison } from "../review/Recall";
import { CoordinateBench } from "../experiments/CoordinateBench";
import { FreeBodyBench, readBeam } from "../experiments/FreeBodyBench";
import { InlineMath, Equation } from "./InlineMath";
import { assetUrl, type ContentBlock } from "../course/data";

type Figure = Extract<ContentBlock, { type: "figure" }>;
function Diagram({ block, overlay }: { block: Figure; overlay?: Overlay }) {
  const { dialog,thumbnail,open,close,interrupt }=useFigureZoom();
  return (
    <figure className="drawing">
      <button
        type="button"
        aria-label={"放大图示：" + block.alt}
        ref={thumbnail} onClick={open}
      >
        <span className="drawing-view">
          <img src={assetUrl(block.asset)} alt={block.alt} />
          {overlay?.guide.asset === block.asset && <PlateOverlay guide={overlay.guide} index={overlay.step}/>}
        </span>
        <span className="zoom-icon">
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 5h5v5m0-5-6 6"/><path d="M10 19H5v-5m0 5 6-6"/>
          </svg>放大标记
        </span>
      </button>
      {block.caption && <figcaption>{block.caption}</figcaption>}
      <dialog
        ref={dialog}
        onPointerDownCapture={interrupt} onWheel={interrupt} onKeyDown={interrupt}
        onCancel={e=>{e.preventDefault();close();}}
        aria-label={block.alt}
        className="drawing-dialog"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <header>
          <strong>{block.caption ?? block.alt}</strong>
          <button aria-label="关闭大图" onClick={close}>
            <X size={20} />
          </button>
        </header>
        <DiagramPad asset={block.asset} alt={block.alt}/>
        <span aria-hidden="true" className="zoom-copy"/>
      </dialog>
    </figure>
  );
}

export const Blocks = memo(function Blocks({ items, overlay, afterFirstEquation: Experiment }: {
  items: ContentBlock[]; overlay?: Overlay; afterFirstEquation?: ComponentType;
}) {
  const firstFormula = Experiment ? items.findIndex(b => b.type === "equation") : -1;
  return (
    <>
      {items.map((block, index) => {
        switch (block.type) {
          case "heading":
            return <h2 className="lesson-heading" key={index}>{block.text}</h2>;
          case "comparison":
            return <Comparison block={block} key={index}/>;
          case "text":
            return <p key={index}><InlineMath text={block.text} /></p>;
          case "equation":
            return (
              <Fragment key={index}>
                <Equation tex={block.tex}/>
                {Experiment && index === firstFormula && <Experiment/>}
              </Fragment>
            );
          case "figure":
            return <Diagram key={index} block={block} overlay={overlay} />;
          case "interaction": {
            if (block.component === "statics-free-body") {
              const beam = readBeam(block.parameters);
              if (beam) return (
                <div key={index}>
                  <FreeBodyBench {...beam} title={block.title} />
                  <details>
                    <summary>对照静态受力图</summary>
                    <Diagram block={block.fallback} />
                  </details>
                </div>
              );
            }
            const { start, end } = block.parameters;
            return block.component === "distance-demo" &&
              typeof start === "number" &&
              typeof end === "number" ? (
              <CoordinateBench
                key={index}
                start={start}
                end={end}
                title={block.title}
              />
            ) : (
              <div key={index}>
                <h3>{block.title}</h3>
                <Diagram block={block.fallback} />
              </div>
            );
          }
        }
      })}
    </>
  );
});
