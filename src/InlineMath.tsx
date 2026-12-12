import { memo } from "react";
import "katex/dist/katex.min.css";
import katex from "katex";

export const InlineMath = memo(function InlineMath({ text }: { text: string }) {
  return <>{text.split(/(\$[^$]+\$)/g).map((part, index) =>
    part.startsWith("$") && part.endsWith("$") ? (
      <span key={index} className="inline-math" dangerouslySetInnerHTML={{
        __html: katex.renderToString(part.slice(1, -1), { throwOnError: false, trust: false }),
      }} />
    ) : part,
  )}</>;
});

export const Equation = memo(function Equation({ tex }: { tex: string }) {
  return <div className="equation" dangerouslySetInnerHTML={{
    __html: katex.renderToString(tex, { displayMode: true, throwOnError: false, trust: false }),
  }} />;
});
