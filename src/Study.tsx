import { useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import {
  BookOpen,
  Check,
  ChevronRight,
  ChevronLeft,
  RotateCcw,
} from "lucide-react";
import {
  assetUrl,
  type ContentBlock,
  type ChapterData,
  type Progress,
  type ChapterSummary,
} from "./data";

type Figure = Extract<ContentBlock, { type: "figure" }>;
function Diagram({ block }: { block: Figure }) {
  return (
    <figure>
      <img src={assetUrl(block.asset)} alt={block.alt} />
      {block.caption && <figcaption>{block.caption}</figcaption>}
    </figure>
  );
}

function Measure({
  start,
  end,
  title,
}: {
  start: number;
  end: number;
  title: string;
}) {
  const [position, setPosition] = useState(end);
  const span = Math.max(Math.abs(end - start), 1);
  const min = start - span,
    max = start + span;
  const percent = ((position - min) / (max - min)) * 100;
  return (
    <div className="instrument">
      <header>
        <h3>{title}</h3>
        <button aria-label="复位点 B" onClick={() => setPosition(end)}>
          <RotateCcw size={17} />
        </button>
      </header>
      <div className="scale">
        <i className="origin">A</i>
        <b style={{ left: percent + "%" }}>B</b>
      </div>
      <label>
        B 点坐标 <output>{position.toFixed(2)} mm</output>
        <input
          aria-label="B 点坐标"
          type="range"
          min={min}
          max={max}
          step={span / 100}
          value={position}
          onChange={(event) => setPosition(Number(event.target.value))}
        />
      </label>
      <div className="readout">
        AB 距离{" "}
        <strong>
          {Math.abs(position - start).toFixed(2)} <small>mm</small>
        </strong>
      </div>
    </div>
  );
}

export function Blocks({ items }: { items: ContentBlock[] }) {
  return (
    <>
      {items.map((block, index) => {
        switch (block.type) {
          case "text":
            return <p key={index}>{block.text}</p>;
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
            const { start, end } = block.parameters;
            return block.component === "distance-demo" &&
              typeof start === "number" &&
              typeof end === "number" ? (
              <Measure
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
          第 {data.number} 章 · {data.title}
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
          {edition}　/　第 {data.number} 章
          {section.textbookPages && "　·　" + section.textbookPages}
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
                请对照教材第 {data.number} 章第 {question.number} 题作答。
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
