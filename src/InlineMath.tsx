import katex from "katex";

export function InlineMath({ text }: { text: string }) {
  return <>{text.split(/(\$[^$]+\$)/g).map((part, index) =>
    part.startsWith("$") && part.endsWith("$") ? (
      <span key={index} className="inline-math" dangerouslySetInnerHTML={{
        __html: katex.renderToString(part.slice(1, -1), { throwOnError: false, trust: false }),
      }} />
    ) : part,
  )}</>;
}
