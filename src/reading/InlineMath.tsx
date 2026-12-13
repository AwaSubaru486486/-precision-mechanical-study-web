import { inlineParts } from "../../shared/formulas";
import { memo } from "react";
import "katex/dist/katex.min.css";
import katex from "katex";

export const InlineMath = memo(function InlineMath({ text }: { text: string }) {
  return <>{inlineParts(text).map((part, index) =>
    index % 2 === 1 ? (
      <span key={index} className="inline-math" dangerouslySetInnerHTML={{
        __html: katex.renderToString(part, { throwOnError: false, trust: false }),
      }} />
    ) : part,
  )}</>;
});

export const Equation = memo(function Equation({ tex }: { tex: string }) {
  // Only break between independent expressions. A comma inside a group,
  // matrix or delimiter pair is part of the formula, never a layout hint.
  const render = (part: string) => katex.renderToString(part, { displayMode: true, trust: false });
  const fragments = tex.split(/,\s*\\q?quad\b\s*/);
  let markup: string;
  try {
    markup = fragments.map((part, i) => render(i + 1 < fragments.length ? part + "," : part)).join("");
  } catch {
    markup = katex.renderToString(tex, { displayMode: true, throwOnError: false, trust: false });
  }
  return <div className="equation" dangerouslySetInnerHTML={{__html:markup}} />;
});
