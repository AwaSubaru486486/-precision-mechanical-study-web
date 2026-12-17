import { readdir, readFile } from "node:fs/promises";
import { brotliDecompressSync } from "node:zlib";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const fonts = [
  "src/fonts/noto-sans-sc-study.woff2",
  "src/fonts/noto-serif-sc-study.woff2",
  "src/fonts/noto-sc-display.woff2",
];
const tags = [
  "cmap", "head", "hhea", "hmtx", "maxp", "name", "OS/2", "post", "cvt ", "fpgm", "prep", "CFF ",
  "VORG", "EBDT", "EBLC", "gasp", "hdmx", "kern", "LTSH", "PCLT", "VDMX", "vhea", "vmtx", "BASE",
  "GDEF", "GPOS", "GSUB", "EBSC", "JSTF", "MATH", "CBDT", "CBLC", "COLR", "CPAL", "SVG ", "sbix",
  "acnt", "avar", "bdat", "bloc", "bsln", "cvar", "fdsc", "feat", "fmtx", "fvar", "gvar", "hsty",
  "just", "lcar", "mort", "morx", "opbd", "prop", "trak", "Zapf", "Silf", "Glat", "Gloc", "Feat", "Sill",
];

function readUIntBase128(data, state) {
  let value = 0;
  for (let count = 0; count < 5; count++) {
    if (state.offset >= data.length) throw new Error("Unexpected end of WOFF2 directory.");
    const byte = data[state.offset++];
    if (count === 0 && byte === 0x80) throw new Error("Invalid WOFF2 UIntBase128.");
    value = (value << 7) | (byte & 0x7f);
    if (!(byte & 0x80)) return value >>> 0;
  }
  throw new Error("Invalid WOFF2 UIntBase128.");
}

function woff2Cmap(data, filename) {
  if (data.toString("ascii", 0, 4) !== "wOF2") throw new Error(`${filename} is not a WOFF2 font.`);
  const tableCount = data.readUInt16BE(12);
  const compressedLength = data.readUInt32BE(20);
  const state = { offset: 48 };
  const directory = [];
  for (let index = 0; index < tableCount; index++) {
    const flags = data[state.offset++];
    const tagIndex = flags & 0x3f;
    const tag = tagIndex === 0x3f
      ? data.toString("ascii", state.offset, state.offset + 4)
      : tags[tagIndex];
    if (tagIndex === 0x3f) state.offset += 4;
    if (!tag) throw new Error(`${filename} has an unknown WOFF2 table tag.`);
    const transformVersion = flags >> 6;
    const originalLength = readUIntBase128(data, state);
    const transformed = tag === "glyf" || tag === "loca"
      ? transformVersion !== 3
      : transformVersion === 1;
    const transformedLength = transformed ? readUIntBase128(data, state) : originalLength;
    directory.push({ tag, transformedLength });
  }
  const cmapIndex = directory.findIndex(entry => entry.tag === "cmap");
  if (cmapIndex < 0) throw new Error(`${filename} does not contain a cmap table.`);
  const cmapOffset = directory.slice(0, cmapIndex).reduce((offset, entry) => offset + entry.transformedLength, 0);
  const requiredLength = cmapOffset + directory[cmapIndex].transformedLength;
  let tables;
  for (let start = state.offset; start <= state.offset + 32 && !tables; start++) {
    const end = start + compressedLength;
    if (end > data.length) break;
    try {
      const decoded = brotliDecompressSync(data.subarray(start, end));
      if (decoded.length >= requiredLength) tables = decoded;
    } catch {
      // Some producers place a short collection directory or padding before the stream.
    }
  }
  if (!tables) throw new Error(`${filename} has no readable WOFF2 Brotli stream.`);
  if (cmapOffset >= tables.length)
    throw new Error(`${filename} does not contain a readable cmap table.`);
  const cmap = tables.subarray(cmapOffset, cmapOffset + directory[cmapIndex].transformedLength);
  return readCmap(cmap);
}

function readCmap(data) {
  const count = data.readUInt16BE(2);
  const codepoints = new Set();
  for (let index = 0; index < count; index++) {
    const offset = data.readUInt32BE(8 + index * 8);
    const format = data.readUInt16BE(offset);
    if (format === 4) {
      const length = data.readUInt16BE(offset + 2);
      const table = data.subarray(offset, offset + length);
      const segmentCount = table.readUInt16BE(6) / 2;
      const ends = 14;
      const starts = ends + segmentCount * 2 + 2;
      const deltas = starts + segmentCount * 2;
      const ranges = deltas + segmentCount * 2;
      for (let segment = 0; segment < segmentCount; segment++) {
        const start = table.readUInt16BE(starts + segment * 2);
        const end = table.readUInt16BE(ends + segment * 2);
        const delta = table.readInt16BE(deltas + segment * 2);
        const range = table.readUInt16BE(ranges + segment * 2);
        if (start === 0xffff && end === 0xffff) continue;
        for (let character = start; character <= end; character++) {
          let glyph = 0;
          if (range === 0) glyph = (character + delta) & 0xffff;
          else {
            const glyphOffset = ranges + segment * 2 + range + (character - start) * 2;
            if (glyphOffset + 2 <= table.length) {
              glyph = table.readUInt16BE(glyphOffset);
              if (glyph) glyph = (glyph + delta) & 0xffff;
            }
          }
          if (glyph) codepoints.add(character);
        }
      }
    } else if (format === 12) {
      const groups = data.readUInt32BE(offset + 12);
      for (let group = 0; group < groups; group++) {
        const at = offset + 16 + group * 12;
        const start = data.readUInt32BE(at);
        const end = data.readUInt32BE(at + 4);
        const firstGlyph = data.readUInt32BE(at + 8);
        for (let character = start; character <= end; character++) {
          if (firstGlyph + character - start) codepoints.add(character);
        }
      }
    }
  }
  return codepoints;
}

async function filesUnder(directory) {
  const found = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) found.push(...await filesUnder(path));
    else found.push(path);
  }
  return found;
}

const chapterChars = new Set(Array.from(
  "淬回退正渗碳氮镀铝铜钛铸锻韧脆硬疲劳屈服颈缩挠剪挤压扭弯矩惯截铰副杆曲柄摇滑块死极凸轮廓基偏滚渐开啮模齿顶根变斜锥蜗链带楔张紧差胶蚀材料热处理强度刚度应力应变平面机构连杆凸轮齿轮传动",
  character => character.codePointAt(0),
));
const engineeringSymbols = Array.from(
  "±×·μ°∠′″αβγδεζηθικλμνξοπρστυφχψωΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ′″²³₀₁₂₃₄₅₆₇₈₉₊₋₌√∑∫∞≈≠≤≥∝∴∵⊥∥→←↔⌀⌀⏊⌒⏉",
  character => character.codePointAt(0),
);
const contentCodepoints = new Set();
function addCodepoints(text, points) {
  for (const character of text) {
    const cp = character.codePointAt(0);
    if (cp > 0x7f && (/\p{Script=Han}|\p{Script=Greek}|\p{Math}|\p{Symbol}|\p{Number}/u.test(character) ||
        engineeringSymbols.includes(cp))) points.add(cp);
  }
}

for (const path of await filesUnder(join(root, "content"))) {
  addCodepoints(await readFile(path, "utf8"), contentCodepoints);
}
const readJson = async (...parts) => JSON.parse(await readFile(join(root, "content", ...parts), "utf8"));
const { chapters } = await readJson("course.json");
const chapterCoverage = await Promise.all(chapters.map(async id => {
  const chapter = await readJson("chapters", id, "chapter.json");
  const lessonPoints = new Set();
  const checkPoints = new Set();
  for (const section of chapter.sections) {
    const { learning, ...lesson } = section;
    addCodepoints(JSON.stringify(lesson), lessonPoints);
    if (!learning) continue;
    const { check, ...notes } = learning;
    addCodepoints(JSON.stringify(notes), lessonPoints);
    addCodepoints(JSON.stringify(check), checkPoints);
  }
  return { id, lessonPoints, checkPoints };
}));
const chapterCodepoints = new Set([...chapterChars, ...engineeringSymbols]);
const show = set => [...set].sort((a, b) => a - b).map(cp => String.fromCodePoint(cp)).join("");

for (const relativeFont of fonts) {
  const fontPath = join(root, relativeFont);
  const coverage = woff2Cmap(await readFile(fontPath), relative(fontPath, root));
  const missingContent = [...contentCodepoints].filter(cp => !coverage.has(cp));
  const missingChapter = [...chapterCodepoints].filter(cp => !coverage.has(cp));
  console.log(`\n${relativeFont}`);
  console.log(`  content missing (${missingContent.length}): ${show(missingContent) || "(none)"}`);
  console.log(`  chapters 2-8 / engineering missing (${missingChapter.length}): ${show(missingChapter) || "(none)"}`);
  const count = points => `${[...points].filter(cp => !coverage.has(cp)).length}/${points.size}`;
  console.log("  published chapter missing/total (lesson, self-check):");
  for (const { id, lessonPoints, checkPoints } of chapterCoverage) {
    console.log(`    ${id}: ${count(lessonPoints)}, ${count(checkPoints)}`);
  }
}
