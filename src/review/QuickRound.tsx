import { MistakeDiagram, useSketch } from "./MistakeDiagram";
import { type MouseEvent, useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Check, Layers, RotateCcw, X } from "lucide-react";
import { chapterLabel, type ChapterData, type UpdateProgress } from "../course/data";
import { InlineMath } from "../reading/InlineMath";
import { CheckOptions } from "../reading/LessonCheck";
import { useRoundSession, type Card, type RoundState } from "./RoundSession";
import { readingPath } from "../course/courseIndex";
import "./quick-round.css";

type Props = { data: ChapterData; update: UpdateProgress };

export function QuickRound({data, update}: Props) {
  const cards = data.sections.flatMap(s => s.learning ? [{
    title:s.title, path:readingPath(data.id, s.id), check:s.learning.check,
  }] : []);
  const { saved, save } = useRoundSession();
  const [resume, setResume] = useState(() => saved?.chapterId === data.id && saved.origin === location.hash ? saved : undefined);
  const [open, setOpen] = useState(!!resume);
  const start = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (resume) window.scrollTo({top: resume.offset, behavior: "instant"});
  }, [resume]);
  if (!cards.length) return null;
  return <>
    <button className="quick-start" ref={start} onClick={() => {
      save();
      setResume(undefined);
      setOpen(true);
    }}>
      <Layers size={17}/>本章快测<span>{cards.length} 题</span>
    </button>
    {open && <Round cards={cards} chapter={chapterLabel(data)} initial={resume}
      pause={(state,lesson) => save({...state, lesson, chapterId:data.id, origin:location.hash, offset:scrollY})}
      close={() => { save(); setOpen(false); start.current?.focus({preventScroll:true}); }}
      mark={(path,wrong) => update({ type: "mistakes", key: path, checked: wrong })}/>}
  </>;
}

function Round({cards, chapter, close, mark, initial, pause}: {
  initial?: RoundState;
  pause: (state: RoundState, lesson: string) => void;
  cards: Card[]; chapter: string; close: () => void; mark: (path:string, wrong:boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const advance = useRef<HTMLButtonElement>(null);
  const feedback = useId();
  const [deck, setDeck] = useState(initial?.deck ?? cards);
  const [answers, setAnswers] = useState(initial?.answers ?? []);
  const [index, setIndex] = useState(initial?.index ?? 0);
  const current = deck[index];
  const sketch = useSketch(current?.path);
  const choice = answers[index] ?? null;
  const misses = deck.filter(({check}, i) => i < answers.length && answers[i] !== check.correct);
  useLayoutEffect(() => { dialog.current?.showModal(); }, []);
  useLayoutEffect(() => {
    if (choice === null) {
      dialog.current!.scrollTop = 0;
      heading.current?.focus({preventScroll:true});
    } else advance.current?.focus();
  }, [index, choice]);
  function choose(n:number) {
    if (!current || choice !== null || n < 0 || n >= current.check.options.length) return;
    setAnswers([...answers,n]);
    mark(current.path,n !== current.check.correct);
  }
  function review(event: MouseEvent<HTMLAnchorElement>) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    pause({deck, answers, index}, event.currentTarget.hash.slice(1));
  }
  function restart(next: Card[]) {
    setDeck(next);
    setIndex(0);
    setAnswers([]);
  }
  return <dialog className="quick-round" aria-label="本章快测" ref={dialog} onClose={close}
    onKeyDown={e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !/^[a-z]$/i.test(e.key)) return;
      choose(e.key.toUpperCase().charCodeAt(0)-65);
    }}>
    <header>
      <span><Layers size={18}/>{chapter}　/　本章快测</span>
      <button aria-label="关闭快测" onClick={() => dialog.current?.close()}><X size={21} aria-hidden="true"/></button>
    </header>
    <div className="round-meter" aria-hidden="true">
      {deck.map((c,i) => <i key={c.path} data-status={
        i === answers.length ? "active" : i > answers.length ? "unseen" :
        c.check.correct === answers[i] ? "correct" : "wrong"}/>)}
    </div>
    {current ? <section className="round-card" key={current.path}>
      <div className="round-index"><span>{String(index+1).padStart(2,"0")} / {String(deck.length).padStart(2,"0")}</span>{current.title}</div>
      <h2 tabIndex={-1} ref={heading}><InlineMath text={current.check.question}/></h2>
      <CheckOptions check={current.check} choice={choice} choose={choose} feedback={feedback} locked={choice !== null}/>
      <div aria-live="polite" id={feedback}>
        {choice === null ? <p className="round-help">每节一题。答错的题会记在「我的」里，答对后自动移出。</p>
          : <div className="round-feedback">
            <strong>{choice === current.check.correct ? "答对了" :
              "正确答案为 " + String.fromCharCode(65+current.check.correct)}</strong>
            {choice!==current.check.correct && sketch && <MistakeDiagram draw={sketch} option={current.check.options[choice]}/>}
            <p><InlineMath text={current.check.explanation}/></p>
          </div>}
      </div>
      {choice !== null && <div className="round-actions">
        <a href={"#"+current.path} onClick={review}>回看本节<ArrowUpRight size={16}/></a>
        <button ref={advance} onClick={() => setIndex(index+1)}>
          {index+1 === deck.length ? "查看结果" : "下一题"}<ArrowRight size={18}/>
        </button>
      </div>}
    </section> : <section className="round-card round-end">
      <h2 ref={heading} tabIndex={-1}>本轮答对 <em>{deck.length-misses.length}</em> / {deck.length} 题</h2>
      {misses.length === 0 ? <p><Check size={19}/>本轮全部答对</p> :
        <><p>还可以回看这些小节</p>
          {misses.map(c => <a key={c.path} href={"#"+c.path} onClick={review}>{c.title}<ArrowUpRight size={18}/></a>)}</>}
      <div className="round-actions">
        <button onClick={() => restart(cards)}><RotateCcw size={16}/>重测全章</button>
        {misses.length > 0 && <button onClick={() => restart(misses)}>只练错题<ArrowRight size={17}/></button>}
      </div>
    </section>}
  </dialog>;
}
