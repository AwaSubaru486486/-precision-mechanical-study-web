import { Fragment, lazy, Suspense, type ComponentType } from "react";
import { inlineParts } from "../../shared/formulas";
import type { ChapterData, ChapterSummary, ContentBlock } from "../course/data";
import { useChapter } from "../course/useFile";

const Formula = lazy<ComponentType<{ text: string }>>(async () => {
  try {
    return { default: (await import("../reading/InlineMath")).InlineMath };
  } catch {
    return { default: ({ text }: { text: string }) => <>{text}</> };
  }
});

export function normalize(text:string) {
  return text.normalize("NFKC").replace(/\s+/g,"").replace(/[−–—]/g,"-").toLowerCase();
}

// Map a match back to the original spelling, including full-width numbers,
// surrogate pairs and spaces that were skipped during matching.
export function Match({text,term}:{text:string;term:string}) {
  if (!term || !normalize(text).includes(term)) return <>{text}</>;
  const offsets:number[] = [];
  let plain = "", offset = 0;
  for (const char of text) {
    const part = normalize(char);
    for (let i=0;i<part.length;i++) offsets.push(offset);
    plain += part;
    offset += char.length;
  }
  const chunks = [];
  let from = 0;
  for (let at=plain.indexOf(term);at>=0;at=plain.indexOf(term,at+term.length)) {
    const begin = offsets[at];
    if (begin < from) continue;
    const last = offsets[at+term.length-1];
    const end = last + (text.codePointAt(last)!>0xffff?2:1);
    chunks.push(<Fragment key={at}>{text.slice(from,begin)}<mark>{text.slice(begin,end)}</mark></Fragment>);
    from=end;
  }
  return <>{chunks}{text.slice(from)}</>;
}

type Hit = {path:string; bookmark?:string; title:string; detail?:string};
function firstParagraph(blocks:ContentBlock[]) {
  return blocks.find(b=>b.type==="text")?.text;
}

function excerpt(chapter:ChapterData,hit:Hit) {
  const [kind,,id] = hit.path.split("/");
  if (kind==="review") return chapter.review?.overview;
  if (kind==="exercise") {
    const question=chapter.questions.find(q=>q.id===id);
    if (!question) return;
    return question.publication==="authorized" ? firstParagraph(question.statement) : "请对照教材中的题目，进入后可查看解题提示。";
  }
  const section=chapter.sections.find(s=>s.id===id);
  if (!section) return;
  const heading = /^heading-(\d+)$/.exec(hit.bookmark ?? "");
  if (!heading) return firstParagraph(section.blocks) ?? section.learning?.goal;
  const i = Number(heading[1]);
  const blocks=section.blocks;
  const headings=blocks.flatMap((block,index)=>block.type==="heading"?[index]:[]);
  if (headings[i] === undefined) return firstParagraph(blocks) ?? section.learning?.goal;
  const part=blocks.slice(headings[i]+1,headings[i+1]);
  return firstParagraph(part) ?? part.find(b=>b.type==="figure")?.alt ?? part.find(b=>b.type==="comparison")?.title;
}

export function SearchPreview({hit,chapters,term}:{hit:Hit;chapters:ChapterSummary[];term:string}) {
  const chapter=chapters.find(c=>c.id===hit.path.split("/")[1]);
  const {value,error,retry}=useChapter(chapter);
  const copy=value && excerpt(value,hit);
  return <div className="finder-preview" aria-label="内容预览">
    <b>{hit.title}</b>
    {error ? <button onClick={retry}>预览未加载，重试</button> :
      <p>{copy ? inlineParts(copy).map((part,i)=>i%2
        ? <Suspense key={i} fallback="…"><Formula text={"$"+part+"$"}/></Suspense>
        : <Match key={i} text={part} term={term}/>) :
        value ? hit.detail ?? "进入后查看图示和推导。" : "正在读取预览…"}</p>}
  </div>;
}
