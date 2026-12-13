import { ChapterPlate } from "../library/ChapterPlate";
import { Formulas, Practice, ReviewChecks } from "./Recall";
import { ArrowUpRight, ChevronLeft } from "lucide-react";
import { readingPath } from "../course/courseIndex";
import { chapterLabel, type ChapterData } from "../course/data";
import { InlineMath } from "../reading/InlineMath";

export function ChapterReview({ chapter, review }: {
  chapter: ChapterData; review: NonNullable<ChapterData["review"]>;
}) {
  return <main id="main" className="wrap chapter-review">
    <div className="review-jump">
      <a className="review-back" href="#library"><ChevronLeft size={16}/>章节目录</a>
      <a href={"#cram/"+chapter.id}>考前速览 <ArrowUpRight size={16}/></a>
    </div>
    <article>
      <header className="review-head"><div><p>{chapterLabel(chapter, true)}</p><h1><span className="route-title">章末复习</span></h1>
        <div><InlineMath text={review.overview}/></div></div>
        <ChapterPlate chapter={chapter.id} ink/>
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
      {review.formulas && <Formulas items={review.formulas}/>}
      <Practice chapter={chapter}/>
      <section><h2>合上书，自检</h2>
        <ReviewChecks items={review.checks}/>
      </section>
    </article>
    <a className="review-back" href="#library"><ChevronLeft size={16}/>返回章节目录</a>
  </main>;
}
