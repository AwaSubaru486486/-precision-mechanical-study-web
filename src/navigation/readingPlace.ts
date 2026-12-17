// Keep one place per history entry. The same lesson can occur more than once
// in a study session, at different paragraphs or in different orientations.
export type ReadingPlace = {
  offset: number;
  anchor?: { kind: "heading" | "exercise"; index: number; href?: string; top: number };
  workbook?: { filter?: string; expanded: boolean };
};

export function readPlace(link: HTMLAnchorElement | null): ReadingPlace {
  const place: ReadingPlace = { offset: window.scrollY };
  const workbook = document.querySelector<HTMLElement>("main.workbook");
  if (workbook) {
    place.workbook = {filter:workbook.dataset.filter, expanded:workbook.hasAttribute("data-expanded")};
  }
  if (link?.matches(".sheet .entry, .related a")) {
    const list = document.querySelectorAll(workbook ? ".sheet .entry" : ".related a");
    place.anchor = { kind:"exercise", index:[...list].indexOf(link), href:link.hash, top:link.getBoundingClientRect().top };
  } else if (scrollY > 0) {
    const headings = document.querySelectorAll(".lesson-pages h2");
    headings.forEach((heading,index)=>{
      const top = heading.getBoundingClientRect().top;
      if (top <= 180) place.anchor = {kind:"heading",index,top};
    });
  }
  return place;
}

export function restorePlace(root: HTMLElement, place: ReadingPlace) {
  const { anchor, workbook } = place;
  const items = root.querySelectorAll<HTMLElement>(
    anchor?.kind === "heading" ? ".lesson-pages h2" : workbook ? ".sheet .entry" : ".related a"
  );
  const item = anchor && (anchor.kind === "exercise"
    ? [...items].find(el => el instanceof HTMLAnchorElement && el.hash === anchor.href)
      ?? items[Math.min(anchor.index, items.length - 1)]
    : items[anchor.index]);
  if (!item || !anchor) {
    scrollTo({top:workbook && !items.length ? 0 : place.offset,behavior:"instant"});
    return;
  }

  // offsetTop is independent of the page's entry transform. Re-anchor while
  // fonts, diagrams and lazy workbook previews above the target settle.
  const align = () => {
    let y=0;
    for (let el: HTMLElement | null = item; el; el=el.offsetParent as HTMLElement | null) y+=el.offsetTop;
    const top = anchor.kind === "exercise" ? Math.max(0,Math.min(anchor.top,innerHeight-80)) : anchor.top;
    scrollTo({top:y-top,behavior:"instant"});
  };
  align();
  if (typeof ResizeObserver === "undefined") return;
  const observer = new ResizeObserver(align);
  observer.observe(root);
  observer.observe(item);
  const stop = () => {
    observer.disconnect();
    for (const event of events) window.removeEventListener(event,stop,true);
  };
  const events = ["wheel","touchstart","keydown","pointerdown"];
  for (const event of events) window.addEventListener(event,stop,{passive:true,capture:true});
  return stop;
}
