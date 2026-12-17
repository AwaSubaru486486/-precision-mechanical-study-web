import { readdir, readFile, stat } from "node:fs/promises";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const findings = { colors: [], accessibility: [], content: [] };

async function filesUnder(directory) {
  const found = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".git") continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) found.push(...await filesUnder(path));
    else found.push(path);
  }
  return found;
}

function hasAttribute(tag, name) {
  return new RegExp(`\\b${name}\\s*(?:=|\\s|/?>)`, "i").test(tag);
}

function withoutPrintRules(css) {
  const marker = /@media\s+print[^{]*\{/gi;
  let result = "";
  let start = 0;
  let match;
  while ((match = marker.exec(css))) {
    let depth = 1;
    let end = marker.lastIndex;
    while (end < css.length && depth) {
      if (css[end] === "{") depth++;
      else if (css[end] === "}") depth--;
      end++;
    }
    result += css.slice(start, match.index) + css.slice(match.index, end).replace(/[^\r\n]/g, " ");
    start = end;
    marker.lastIndex = end;
  }
  return result + css.slice(start);
}

function checksButtonName(file, source) {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  function hasText(node) {
    if (ts.isJsxText(node) || ts.isStringLiteralLike(node)) return !!node.text.trim();
    if (ts.isJsxExpression(node)) return !!node.expression && hasText(node.expression);
    if (ts.isJsxFragment(node)) return node.children.some(hasText);
    if (ts.isJsxElement(node)) {
      const tag = node.openingElement;
      const hidden = tag.attributes.properties.some(attribute => ts.isJsxAttribute(attribute) &&
        attribute.name.getText(tree) === "aria-hidden" && /(?:^|[{'"])true(?:['"}]|$)/.test(attribute.initializer?.getText(tree) ?? ""));
      return tag.tagName.getText(tree) !== "svg" && !hidden && node.children.some(hasText);
    }
    if (ts.isConditionalExpression(node)) return hasText(node.whenTrue) || hasText(node.whenFalse);
    if (ts.isParenthesizedExpression(node)) return hasText(node.expression);
    if (ts.isJsxSelfClosingElement(node) || node.kind === ts.SyntaxKind.NullKeyword ||
        node.kind === ts.SyntaxKind.FalseKeyword || node.kind === ts.SyntaxKind.TrueKeyword) return false;
    return true; // A variable, function call or expression may supply visible text.
  }
  function visit(node) {
    const tag = ts.isJsxElement(node) ? node.openingElement : ts.isJsxSelfClosingElement(node) ? node : null;
    if (tag?.tagName.getText(tree) === "button") {
      const named = tag.attributes.properties.some(attribute => ts.isJsxSpreadAttribute(attribute) ||
        ["aria-label", "aria-labelledby", "title"].includes(attribute.name.getText(tree)));
      if (!named && !(ts.isJsxElement(node) && node.children.some(hasText))) {
        const { line } = tree.getLineAndCharacterOfPosition(tag.getStart(tree));
        findings.accessibility.push(`${file}:${line + 1}: icon-only button without aria-label/aria-labelledby/title`);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
}

const sourceFiles = await filesUnder(join(root, "src"));
for (const path of sourceFiles.filter(file => [".css", ".tsx"].includes(extname(file)))) {
  const source = await readFile(path, "utf8");
  const file = relative(root, path).replaceAll("\\", "/");
  if (file !== "src/theme.css") {
    const colorPattern = /(?:^|[;{]\s*)(?:color|background(?:-color)?|border(?:-(?:top|right|bottom|left))?(?:-color)?|outline(?:-color)?|fill|stroke|box-shadow)\s*:\s*([^;}]+)/gim;
    for (const match of withoutPrintRules(source).matchAll(colorPattern)) {
      if (/(?:#[\da-f]{3,8}\b|rgba?\(|hsla?\(|\b(?:white|black|red|blue|gray|grey)\b)/i.test(match[1]) &&
          !/var\(/i.test(match[1].trim())) {
        const line = source.slice(0, match.index).split("\n").length;
        findings.colors.push(`${file}:${line}: ${match[1].trim()}`);
      }
    }
  }
  if (!file.endsWith(".tsx")) continue;
  for (const match of source.matchAll(/\b(?:color|fill|stroke)\s*=\s*["']([^"']+)["']/gi)) {
    if (/(?:#[\da-f]{3,8}\b|rgba?\(|hsla?\(|\b(?:white|black|red|blue|gray|grey)\b)/i.test(match[1]) &&
        !/var\(/i.test(match[1])) {
      const line = source.slice(0, match.index).split("\n").length;
      findings.colors.push(`${file}:${line}: ${match[1].trim()}`);
    }
  }
  for (const match of source.matchAll(/<img\b[^>]*>/g)) {
    if (!hasAttribute(match[0], "alt")) {
      const line = source.slice(0, match.index).split("\n").length;
      findings.accessibility.push(`${file}:${line}: img without alt`);
    }
  }
  checksButtonName(file, source);
  for (const match of source.matchAll(/<svg\b[^>]*>/g)) {
    const tag = match[0];
    if (/\baria-hidden\s*=\s*["'{]true["'}]/i.test(tag) || hasAttribute(tag, "aria-label") ||
        hasAttribute(tag, "aria-labelledby") || /\brole\s*=\s*["'](?:none|presentation)["']/i.test(tag)) continue;
    const before = source.slice(Math.max(0, match.index - 300), match.index);
    const buttonOpen = before.lastIndexOf("<button");
    const buttonClose = before.lastIndexOf("</button>");
    if (buttonOpen > buttonClose) {
      const opening = before.slice(buttonOpen);
      if (hasAttribute(opening, "aria-label") || hasAttribute(opening, "title") ||
          /[>][^<\s][^<]*/.test(source.slice(match.index + tag.length, match.index + tag.length + 120))) continue;
    }
    const line = source.slice(0, match.index).split("\n").length;
    findings.accessibility.push(`${file}:${line}: SVG has no accessible name or aria-hidden`);
  }
}

const contentFiles = await filesUnder(join(root, "content"));
const svgFiles = contentFiles.filter(path => extname(path).toLowerCase() === ".svg");
for (const path of svgFiles) {
  const source = await readFile(path, "utf8");
  const file = relative(root, path);
  const ids = new Set([...source.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]));
  const refs = [
    ...[...source.matchAll(/(?:href|xlink:href)\s*=\s*["']#([^"']+)["']/g)].map(match => match[1]),
    ...[...source.matchAll(/url\(\s*#([^)'"'\s]+)\s*\)/g)].map(match => match[1]),
  ];
  for (const reference of refs) {
    if (!ids.has(reference)) findings.content.push(`${file}: unresolved SVG reference #${reference}`);
  }
  for (const match of source.matchAll(/(?:href|xlink:href)\s*=\s*["']([^"'#][^"']*)["']/g)) {
    const reference = match[1];
    if (/^(?:https?:|data:|\/\/)/i.test(reference)) continue;
    const target = resolve(dirname(path), reference);
    try {
      if (!(await stat(target)).isFile()) throw new Error();
    } catch {
      if (!contentFiles.some(candidate => basename(candidate) === basename(reference)))
        findings.content.push(`${file}: missing SVG resource ${reference}`);
    }
  }
  if (/\ufffd|Ã[\u0080-\u00bf]|â(?:€|€™|€œ|€)/u.test(source) ||
      /\b(?:TODO|TBD|FIXME)\b/i.test(source) || /待补|错别字/.test(source))
    findings.content.push(`${file}: suspicious placeholder, encoding, or spelling marker`);
}

for (const path of contentFiles.filter(file => extname(file).toLowerCase() !== ".svg")) {
  const source = await readFile(path, "utf8");
  const file = relative(root, path);
  if (/\ufffd|Ã[\u0080-\u00bf]|â(?:€|€™|€œ|€)/u.test(source) ||
      /\b(?:TODO|TBD|FIXME)\b/i.test(source) || /待补|错别字/.test(source))
    findings.content.push(`${file}: suspicious placeholder, encoding, or spelling marker`);
  for (const match of source.matchAll(/["']([^"'\r\n]*\.svg)["']/gi)) {
    const reference = match[1];
    if (/^(?:https?:|data:|\/)/i.test(reference)) continue;
    const target = resolve(dirname(path), reference);
    try {
      if (!(await stat(target)).isFile()) throw new Error();
    } catch {
      if (!contentFiles.some(candidate => basename(candidate) === basename(reference)))
        findings.content.push(`${file}: unresolved SVG path ${reference}`);
    }
  }
}

for (const [label, items] of Object.entries(findings)) {
  console.log(`\n${label}: ${items.length} finding(s)`);
  for (const item of items) console.log(`  ${item}`);
}
