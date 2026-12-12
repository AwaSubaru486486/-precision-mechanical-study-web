// Address the two ends within the lesson's prose. Dynamic diagrams, collapsed
// controls and check feedback must not shift the offsets of later paragraphs.
const prose = ":scope > p:not(.flagged), :scope > .lesson-heading, .lesson-recap li";
function offset(element:Element, node:Node, at:number) {
  const before = document.createRange();
  before.selectNodeContents(element);
  before.setEnd(node,at);
  return before.toString().length;
}

function locate(element:Element, at:number) {
  if (!Number.isSafeInteger(at) || at<0) return;
  const walker = document.createTreeWalker(element,NodeFilter.SHOW_TEXT);
  for (let node=walker.nextNode();node;node=walker.nextNode()) {
    const length=node.nodeValue!.length;
    if (at<=length) return {node,at};
    at-=length;
  }
}

// KaTeX has both visual and accessible trees. Quote the expression only once.
function quote(range:Range) {
  const copy = range.cloneContents();
  if (copy.querySelector("button, input, textarea, svg, figure, .equation, table")) return "";
  copy.querySelectorAll(".inline-math").forEach(math=>{
    const formula = math.querySelector("annotation")?.textContent;
    if (formula) math.replaceWith("$"+formula+"$");
  });
  copy.querySelectorAll("p,h2,li").forEach(el=>el.append("\n"));
  return copy.textContent?.trim() ?? "";
}

export function selectedProse(pages:HTMLElement, lesson:string) {
  const selection=window.getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) return;
  const range=selection.getRangeAt(0).cloneRange();
  if (!pages.contains(range.commonAncestorContainer)) return;
  const blocks=Array.from(pages.querySelectorAll(prose));
  const a=blocks.findIndex(el=>el.contains(range.startContainer));
  const b=blocks.findIndex(el=>el.contains(range.endContainer));
  if (a<0 || b<0) return;
  const mathAt=(node:Node)=>(node instanceof Element?node:node.parentElement)?.closest(".inline-math");
  const first=mathAt(range.startContainer), last=mathAt(range.endContainer);
  if (first) range.setStartBefore(first);
  if (last) range.setEndAfter(last);
  const text=quote(range);
  if (!text) return;
  const start=offset(blocks[a],range.startContainer,range.startOffset);
  const end=offset(blocks[b],range.endContainer,range.endOffset);
  return {range,text,key:lesson+"/"+JSON.stringify([a,start,b,end,text])};
}

export function restoreMarks(pages:HTMLElement,lesson:string,marks?:Record<string,boolean>) {
  const result:{key:string;text:string;range?:Range}[]=[];
  if (!marks) return result;
  const blocks=pages.querySelectorAll(prose);
  for (const [key,active] of Object.entries(marks)) {
    if (!active || !key.startsWith(lesson+"/")) continue;
    try {
      const [a,start,b,end,text]=JSON.parse(key.slice(lesson.length+1));
      if (typeof text!=="string" || !text) continue;
      const left=blocks[a] && locate(blocks[a],start);
      const right=blocks[b] && locate(blocks[b],end);
      const range=document.createRange();
      if (left && right) {
        range.setStart(left.node,left.at);
        range.setEnd(right.node,right.at);
      }
      // Keep old excerpts readable even if the text of the course has changed.
      result.push({key,text,range:quote(range)===text ? range : undefined});
    } catch { /* Ignore only the malformed mark. */ }
  }
  return result;
}
