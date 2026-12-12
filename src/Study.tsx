import { useFigureZoom } from "./useFigureZoom";
import { useSectionTurn } from "./useSectionTurn";
import { DiagramPad } from "./DiagramPad";
import { Comparison } from "./Recall";
import { Moment } from "./studio/Moment";
import { planFor } from "./studio/plans";
import { Principle } from "./Principle";
import { ReadingMap } from "./ReadingMap";
import { LessonCheck } from "./LessonCheck";
import { InlineMath } from "./InlineMath";
import { Fragment, useState } from "react";
import { CoordinateBench } from "./CoordinateBench";
import { FreeBodyBench, readBeam } from "./FreeBodyBench";
import katex from "katex";
import "katex/dist/katex.min.css";
import {
  PlayCircle,
  PenLine,
  Bookmark,
  Check,
  ChevronRight,
  ChevronLeft,
  Maximize2,
  X,
} from "lucide-react";
import {
  assetUrl,
  chapterLabel,
  type ContentBlock,
  type ChapterData,
  type Progress,
  type ChapterSummary,
} from "./data";

// Give the title break opportunities between words, including in the mobile spread.
function LessonTitle({ text }: { text: string }) {
  if (!("Segmenter" in Intl)) return text;
  const words = new Intl.Segmenter("zh", {granularity: "word"}).segment(text);
  return <>{Array.from(words, ({segment, index}) => <span key={index} style={{whiteSpace:"nowrap"}}>{segment}</span>)}</>;
}

type Figure = Extract<ContentBlock, { type: "figure" }>;
function Diagram({ block }: { block: Figure }) {
  const { dialog,thumbnail,open,close,interrupt }=useFigureZoom();
  return (
    <figure className="drawing">
      <button
        type="button"
        aria-label={"放大图示：" + block.alt}
        ref={thumbnail} onClick={open}
      >
        <img src={assetUrl(block.asset)} alt={block.alt} />
        <span className="zoom-icon">
          <Maximize2 size={17} />放大标记
        </span>
      </button>
      {block.caption && <figcaption>{block.caption}</figcaption>}
      <dialog
        ref={dialog}
        onPointerDown={interrupt}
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
      </dialog>
    </figure>
  );
}

export function Blocks({ items, moment=false }: { items: ContentBlock[]; moment?:boolean }) {
  const firstFormula=moment?items.findIndex(b=>b.type==="equation"):-1;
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
              <div
                className="equation"
                dangerouslySetInnerHTML={{
                  __html: katex.renderToString(block.tex, {
                    displayMode: true,
                    throwOnError: false,
                    trust: false,
                  }),
                }}
              />
              {index===firstFormula && <Moment/>}
              </Fragment>
            );
          case "figure":
            return <Diagram key={index} block={block} />;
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
}
export function readingPath(ch: string, sec: string) {
  return "read/" + ch + "/" + sec;
}
export function exercisePath(ch: string, id: string) {
  return "exercise/" + ch + "/" + id;
}
export function Study({
  data,
  chapters,
  id,
  exercise,
  edition,
  progress,
  update,
}: {
  data: ChapterData;
  chapters: ChapterSummary[];
  id: string;
  exercise: boolean;
  edition: string;
  progress: Progress;
  update: (p: Progress) => void;
}) {
  const [focus, setFocus] = useState(false);
  const question = exercise
    ? data.questions.find((q) => q.id === id)
    : undefined;
  const section = data.sections.find(
    (s) => s.id === (exercise ? question?.sectionId : id),
  );
  const sections = chapters.flatMap(ch => ch.sections.map(s => ({
    title:s.title, path:readingPath(ch.id,s.id),
  })));
  const pos=sections.findIndex(s=>s.path===readingPath(data.id,id));
  const swipe=useSectionTurn(sections[pos-1]?.path,sections[pos+1]?.path);
  if (!section || (exercise && !question)) return <Missing />;
  const textbookPages = question ? question.textbookPages : section.textbookPages;
  const key = data.id + "/" + id;
  const mistakeKey = exercise ? exercisePath(data.id,id) : readingPath(data.id,id);
  const marked=!!progress.mistakes?.[mistakeKey];
  function mark(wrong:boolean) {
    const mistakes={...progress.mistakes};
    if(wrong) mistakes[mistakeKey]=true;
    else delete mistakes[mistakeKey];
    update({...progress,mistakes});
  }
  const questions = data.questions.filter((q) => q.sectionId === section.id);
  const questionIndex = data.questions.findIndex(q => q.id === id);
  const previous = data.questions[questionIndex - 1];
  const next = data.questions[questionIndex + 1];
  const current = data.sections.indexOf(section);
  const plan = planFor(data.id);
  return (
    <main id="main" className={"reading wrap " + (question ? "exercise-reading" : "lesson-reading")} data-focus={focus || undefined}>
      <article>
        <nav className="paper-bar" aria-label={question ? "习题导航" : "章节导航"}>
          <a href={question ? "#exercises" : "#library"}>
            <ChevronLeft size={17}/>{question ? "返回习题册" : "返回章节目录"}
          </a>
          {question ? <div>
            {previous && <a href={"#" + exercisePath(data.id, previous.id)}><ChevronLeft size={16}/>上一题</a>}
            {next && <a href={"#" + exercisePath(data.id, next.id)}>下一题<ChevronRight size={16}/></a>}
          </div> : <div className="lesson-tabs">
            {data.sections.map((s,i) => <a key={s.id} aria-label={s.title} title={s.title}
              aria-current={current === i ? "page" : undefined} href={"#" + readingPath(data.id, s.id)}>
              {String(i+1).padStart(2,"0")}
            </a>)}
            {data.review && <a href={"#review/" + data.id}>章末复习</a>}
          </div>}
        </nav>
        <div className="paper-title">
          <div className="paper-intro" {...(question?{}:swipe)}>
            <div className="source">
              <span>{edition}</span><span>{chapterLabel(data)}{textbookPages && "　·　" + textbookPages}</span>
            </div>
            <h1><span className="route-title">{question ? "习题 " + question.number : <LessonTitle text={section.title}/>}</span></h1>
            {!question && section.learning && <>
              <p className="learning-goal"><InlineMath text={section.learning.goal}/></p>
              <div className="key-idea"><strong>核心理解</strong>
                <p><InlineMath text={section.learning.keyIdea}/></p>
              </div>
            </>}
          </div>
          {!question && <div className="principle-page">
            <div style={{viewTransitionName:plan?.lesson===section.id?"specimen-"+plan.model:undefined}}>
              <Principle path={data.id+"/"+section.id}/>
            </div>
            {plan?.lesson===section.id && <a className="play-lesson" href={"#lab/"+data.id}>
              <PlayCircle size={18}/>{plan.name}演示 · {plan.subtitle}
            </a>}
          </div>}
        </div>
        {question ? (
          <div className="workpad">
            <div className="question-page">
            {question.publication === "authorized" ? (
              <>
                <section className="exercise-statement" aria-label="题目">
                  <div className="exercise-copy"><Blocks items={question.statement.filter(block => block.type !== "figure")} /></div>
                  <div className="exercise-figures"><Blocks items={question.statement.filter(block => block.type === "figure")} /></div>
                </section>
                {question.given && (
                  <>
                    <h3>已知条件</h3>
                    <Blocks items={question.given} />
                  </>
                )}
              </>
            ) : (
              <p>
                请对照教材「{chapterLabel(data)}」第 {question.number} 题作答。
              </p>
            )}
            </div>
            <div className="answer-page">
            <label className="answer">
              <span><PenLine size={19}/>我的解题记录</span>
              <textarea
                value={progress.answers[key] ?? ""}
                onChange={(e) =>
                  update({
                    ...progress,
                    answers: { ...progress.answers, [key]: e.target.value },
                  })
                }
                placeholder="写下思路、步骤或答案"
              />
            </label>
            <button className="bookmark" aria-pressed={marked} onClick={()=>mark(!marked)}>
              <Bookmark size={17} fill={marked?"currentColor":"none"}/>{marked?"移出错题":"加入错题"}
            </button>
            <details>
              <summary>解题提示</summary>
              <Blocks items={question.hints} />
            </details>
            <details>
              <summary>查看分步解析</summary>
              <Blocks items={question.solution} />
            </details>
            <a className="action" href={"#" + readingPath(data.id, section.id)}>
              回到小节 <ChevronRight size={16} />
            </a>
            </div>
          </div>
        ) : (
          <div className="reading-desk">
            <ReadingMap focus={focus} toggle={() => setFocus(value => !value)}/>
            <div className="lesson-pages">
            <Blocks items={section.blocks} moment={key==="statics/force-system"} />
            {section.learning && (
              <>
                <section className="lesson-recap" aria-label="本节小结">
                  <h2>本节小结</h2>
                  <ul>{section.learning.summary.map(line => <li key={line}><span><InlineMath text={line} /></span></li>)}</ul>
                </section>
                <LessonCheck check={section.learning.check} answer={correct=>mark(!correct)} />
                {marked && <p className="flagged">已记入本机错题，答对后自动移出。</p>}
              </>
            )}
            <details className="lesson-notes">
              <summary>{progress.notes?.[key]?.trim()?"我的笔记":"写一条笔记"}</summary>
              <textarea aria-label="小节笔记" placeholder="记下这节最容易忘的一点" value={progress.notes?.[key]??""}
                onChange={e=>update({...progress,notes:{...progress.notes,[key]:e.target.value}})}/>
            </details>
            {questions.length > 0 && (
              <div className="related">
                <h2>配套练习</h2>
                {questions.map((q) => (
                  <a
                    className="entry"
                    href={"#" + exercisePath(data.id, q.id)}
                    key={q.id}
                  >
                    习题 {q.number}
                    <ChevronRight size={18} />
                  </a>
                ))}
              </div>
            )}
            <button
              className="action"
              aria-pressed={!!progress.completed[key]}
              onClick={() =>
                update({
                  ...progress,
                  completed: {
                    ...progress.completed,
                    [key]: !progress.completed[key],
                  },
                })
              }
            >
              <Check size={16} />
              {progress.completed[key] ? "已学完" : "标记本节已学完"}
            </button>
            {data.review && section.id === data.sections.at(-1)?.id && (
              <a href={"#review/" + data.id} className="lesson-review-link">进入章末复习 <ChevronRight size={17}/></a>
            )}
            <nav className="adjacent">
              {sections[pos - 1] && (
                <a href={"#" + sections[pos - 1].path}>
                  <span className="prev-label"><ChevronLeft size={16}/>上一节</span>{sections[pos - 1].title}
                </a>
              )}
              {sections[pos + 1] && (
                <a href={"#" + sections[pos + 1].path}>
                  <span className="next-label">下一节<ChevronRight size={16}/></span>{sections[pos + 1].title}
                </a>
              )}
            </nav>
            </div>
          </div>
        )}
      </article>
    </main>
  );
}
export function Missing() {
  return (
    <main className="wrap notice" id="main">
      <h1>这项内容暂未收录</h1>
      <a className="action" href="#library">
        返回章节目录
      </a>
    </main>
  );
}
