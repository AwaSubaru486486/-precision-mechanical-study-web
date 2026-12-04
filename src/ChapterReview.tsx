import { ArrowUpRight, ChevronLeft } from "lucide-react";
import { Blocks, exercisePath, readingPath } from "./Study";
import { chapterLabel, type ChapterData } from "./data";
import { InlineMath } from "./InlineMath";

export function ChapterReview({ chapter, review }: {
  chapter: ChapterData; review: NonNullable<ChapterData["review"]>;
}) {
  return <main id="main" className="wrap chapter-review">
    <a className="review-back" href="#library"><ChevronLeft size={16}/>章节目录</a>
    <article>
      <header className="review-head"><p>{chapterLabel(chapter, true)}</p><h1><span className="route-title">章末复习</span></h1>
        <div><InlineMath text={review.overview}/></div>
      </header>
      <section className="review-roadmap" aria-labelledby="review-map"><h2 id="review-map">知识脉络</h2>
        <ol>{review.roadmap.map(({ sectionId, emphasis, takeaway }) => (
          <li key={sectionId}>
            <a href={"#" + readingPath(chapter.id, sectionId)}>
              <span className={emphasis === "core" ? "review-core" : ""}>{emphasis === "core" ? "重点" : "基础"}</span>
              <div><strong>{chapter.sections.find(section => section.id === sectionId)?.title}</strong>
                <p><InlineMath text={takeaway}/></p></div>
              <ArrowUpRight size={17}/>
            </a>
          </li>
        ))}</ol>
      </section>
      {review.formulas && <section><h2>公式与适用条件</h2>
        <div className="review-formulas">{review.formulas.map(formula => (
          <div key={formula.name}><h3>{formula.name}</h3>
            <Blocks items={[{ type: "equation", tex: formula.tex }]}/>
            <p><InlineMath text={formula.conditions}/></p>
          </div>
        ))}</div>
      </section>}
      {review.practice && <section><h2>按题型练习</h2>
        {review.practice.map(group => <div className="review-method" key={group.title}>
          <h3>{group.title}</h3><p><InlineMath text={group.method}/></p>
          <div>{group.questionIds.map(id => <a href={"#" + exercisePath(chapter.id, id)} key={id}>
            习题 {chapter.questions.find(question => question.id === id)?.number}<ArrowUpRight size={14}/>
          </a>)}</div>
        </div>)}
      </section>}
      <section><h2>合上书，自检</h2>
        {review.checks.map(check => <details key={check.prompt}><summary><InlineMath text={check.prompt}/></summary>
          <p><InlineMath text={check.answer}/></p></details>)}
      </section>
    </article>
    <a className="review-back" href="#library"><ChevronLeft size={16}/>返回章节目录</a>
  </main>;
}
