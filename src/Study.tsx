import { InlineMath } from "./InlineMath";
import { useRef } from "react";
import { CoordinateBench } from "./CoordinateBench";
import { FreeBodyBench, readBeam } from "./FreeBodyBench";
import katex from "katex";
import "katex/dist/katex.min.css";
import {
  BookOpen,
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

type Figure = Extract<ContentBlock, { type: "figure" }>;
function Diagram({ block }: { block: Figure }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <figure className="drawing">
      <button
        type="button"
        aria-label={"放大图示：" + block.alt}
        onClick={() => dialog.current?.showModal()}
      >
        <img src={assetUrl(block.asset)} alt={block.alt} />
        <span className="zoom-icon">
          <Maximize2 size={17} />
        </span>
      </button>
      {block.caption && <figcaption>{block.caption}</figcaption>}
      <dialog
        ref={dialog}
        aria-label={block.alt}
        className="drawing-dialog"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <header>
          <strong>{block.caption ?? block.alt}</strong>
          <button aria-label="关闭大图" onClick={() => dialog.current?.close()}>
            <X size={20} />
          </button>
        </header>
        <img src={assetUrl(block.asset)} alt={block.alt} />
      </dialog>
    </figure>
  );
}

export function Blocks({ items }: { items: ContentBlock[] }) {
  return (
    <>
      {items.map((block, index) => {
        switch (block.type) {
          case "text":
            return <p key={index}><InlineMath text={block.text} /></p>;
          case "equation":
            return (
              <div
                className="equation"
                key={index}
                dangerouslySetInnerHTML={{
                  __html: katex.renderToString(block.tex, {
                    displayMode: true,
                    throwOnError: false,
                    trust: false,
                  }),
                }}
              />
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
  const question = exercise
    ? data.questions.find((q) => q.id === id)
    : undefined;
  const section = data.sections.find(
    (s) => s.id === (exercise ? question?.sectionId : id),
  );
  if (!section || (exercise && !question)) return <Missing />;
  const textbookPages = question ? question.textbookPages : section.textbookPages;
  const key = data.id + "/" + id;
  const sections = chapters.flatMap((ch) =>
    ch.sections.map((s) => ({
      title: s.title,
      path: readingPath(ch.id, s.id),
    })),
  );
  const pos = sections.findIndex(
    (s) => s.path === readingPath(data.id, section.id),
  );
  const questions = data.questions.filter((q) => q.sectionId === section.id);
  return (
    <main id="main" className="reading wrap">
      <aside>
        <a href="#library">
          <ChevronLeft size={16} /> 章节目录
        </a>
        <h3>
          {chapterLabel(data, true)}
        </h3>
        {data.sections.map((s) => (
          <a
            className={s.id === section.id ? "current" : ""}
            key={s.id}
            href={"#" + readingPath(data.id, s.id)}
          >
            <BookOpen size={16} />
            {s.title}
          </a>
        ))}
      </aside>
      <article>
        <div className="source">
          {edition}　/　{chapterLabel(data)}
          {textbookPages && "　·　" + textbookPages}
        </div>
        <h1>{question ? "习题 " + question.number : section.title}</h1>
        {question ? (
          <>
            {question.publication === "authorized" ? (
              <>
                <Blocks items={question.statement} />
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
            <label className="answer">
              我的解题记录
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
          </>
        ) : (
          <>
            <Blocks items={section.blocks} />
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
            <nav className="adjacent">
              {sections[pos - 1] && (
                <a href={"#" + sections[pos - 1].path}>
                  上一节 · {sections[pos - 1].title}
                </a>
              )}
              {sections[pos + 1] && (
                <a href={"#" + sections[pos + 1].path}>
                  下一节 · {sections[pos + 1].title}
                </a>
              )}
            </nav>
          </>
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
