import katex from "katex";
import { inlineParts } from "../../shared/formulas.ts";

// Only text shown via InlineMath or Equation is TeX. Component parameters
// can contain arbitrary JSON and do not form part of the lesson markup.
const inlineFields = new Set([
  "text", "rows", "goal", "keyIdea", "summary", "question", "options", "explanation",
  "overview", "takeaway", "conditions", "method", "prompt", "answer",
]);

export function checkFormulas(file: string, source: unknown) {
  function visit(value: unknown, path: string, field: string) {
    if (Array.isArray(value)) {
      value.forEach((item, i) => visit(item, path+"."+i, field));
    } else if (value && typeof value === "object") {
      for (const [key, item] of Object.entries(value)) {
        if (key === "parameters" || (key === "text" && "type" in value && value.type !== "text")) continue;
        visit(item, path ? path+"."+key : key, key);
      }
    } else if (typeof value === "string" && (field === "tex" || inlineFields.has(field))) {
      try {
        const displayMode = field === "tex";
        const parts = displayMode ? ["", value] : inlineParts(value);
        for (const [i, part] of parts.entries()) {
          if (i % 2 === 0) {
            if (part.includes("$")) throw new Error("行内公式应使用成对的单个 $");
          } else {
            if (!part.trim()) throw new Error("公式内容为空");
            katex.renderToString(part, { displayMode, trust: false, throwOnError: true });
          }
        }
      } catch (error) {
        throw new Error(file + ": " + path + ": " + (error as Error).message, {cause:error});
      }
    }
  }
  visit(source, "", "");
}
