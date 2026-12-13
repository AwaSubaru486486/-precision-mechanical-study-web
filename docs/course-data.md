# 课程数据契约 v1

新增一章、补课件或按题号改题时，先看[内容实作手册](content-workflow.md)。其中的三份合成 JSON 展示一个小节如何连接习题和章末复习。

## 编辑入口

- `content/course.json` 保存课程名称、教材版本和发布目录。`chapters` 数组按教材目录顺序列出已核实并可公开的章节。章号沿用教材编号。绪论等无编号条目的 `number` 为 `null`。
- `content/chapters/<chapter-id>/chapter.json` 保存教材版本标识、章号、章名、有序小节和有序题目 ID。小节包含标题、可选教材页码和内容块。
- `content/chapters/<chapter-id>/questions/<question-id>.json` 对应一道题，通过 `sectionId` 关联本章小节，可用 `textbookPages` 标注题目所在的教材印刷页。题目位置由教材版本、章号和题号定位。
- `content/chapters/<chapter-id>/figures/` 保存本站可发布的配图。图的文件名使用小写字母、数字和连字符。

章节 ID 在整个目录内唯一，小节和题目 ID 在章内唯一。ID 使用小写字母、数字和连字符，改变学习顺序时保留已有 ID。本机进度可用章节 ID 与小节或题目 ID 作为键。

## 逐章核对资料

1. 按教材目录推进。以教材原页为基础，核对文字、公式、尺寸、图表和机构关系。资料记录使用教材版本、章节和页码。
2. 有老师 PPT 时，对照原始课件的实际页面，检查讲法、符号和示例。涉及逐步呈现时核对放映效果。发现渲染异常时用原文件或经核对的导出版本确认，待确认事项记下文件名和页码。
3. 只有教材的章节可在教材核实后发布。后续拿到 PPT 时，沿用原章节、小节和题目标识，把增补内容放回对应位置，并重新核验受影响的讲解、配图和解析。

## 内容块与习题

| `type` | 数据 |
| --- | --- |
| `text` | `text` 为文字，可用 `$...$` 包裹行内 TeX 公式。 |
| `heading` | `text` 为小节内的讲解标题，用于划分知识点。 |
| `comparison` | `title` 为对照表标题，`columns` 是两个列名，`rows` 是每行两个单元格的数组，单元格支持行内公式。 |
| `equation` | `tex` 为公式的 TeX 表达式，省略外层定界符。 |
| `figure` | `asset` 为同章配图文件名，`alt` 为替代文本，`caption` 为可选图注。 |
| `interaction` | `component` 标识前端互动组件，`title` 是展示标题，`parameters` 是组件约定的 JSON 参数，`fallback` 是同内容的静态图。加入互动时须一起约定和测试对应组件的参数及运动关系。 |

每道题包含题号 `number`、小节 ID `sectionId`、提示 `hints` 和解析 `solution`。授权已确认时用 `publication: "authorized"`，在 `statement` 中排版题干，可在 `given` 单独列出已知条件。授权待确认时用 `publication: "reference-only"`，提示和解析限原创文字与公式。构建会校验字段与引用，授权及公式、机构和尺寸的正确性由人工对照资料核实。

已授权原题保留教材原文、符号和单位。重绘图逐项保留原图的尺寸、作用点、方向及标注。题干与原图存在差异时记录差异，不自行改写题意。题干和配图在作答前完整呈现，提示与解析按需展开。

v1 允许旧数据和合成样例省略 `learning`。**正式目录的每节都要填写**，[逐节浏览器测试](../tests/browser/book.spec.ts)会逐一检查。`goal` 是学习目标，目录直接展示它的文本。`keyIdea` 是核心理解，`summary` 是非空小结数组。`check` 包含原创自测题 `question`、三个不同的选项 `options`、从 0 起算的正确选项索引 `correct` 和反馈 `explanation`。按知识点选择图解、对照表或互动。自测的具体选择只在当前页面保留。

当前设备继续使用原有的 v1 本机记录。学完状态、小节笔记、解题记录按章与内容 ID 保存。新增的可选字段 `notes` 保存小节笔记，`mistakes` 用完整阅读路径或习题路径区分自测错项和手动标记的错题。小节自测答错后记入，再答对自动清除。习题由使用者手动加入或移出。未学完不算答错。旧记录缺少这两个字段时按空记录处理。笔记和作答内容不会写入课程文件、仓库或站点构建产物。

## 前端读取方式

章节可提供 `review`，含 `overview`、`roadmap` 和 `checks`，并可添加 `formulas`、`practice`。构建将其输出到章节详情 JSON，并在目录对应章节写入 `hasReview: true` 以展示复习入口。`roadmap` 逐节引用稳定的 `sectionId`，`emphasis` 表示基础或重点，`takeaway` 描述该节在章内的作用。`formulas` 将 TeX 公式与使用条件配对，`practice` 用本章 `questionIds` 连接解题方法和原题，`checks` 提供自检及解释。构建会拒绝失效的章节内引用和未覆盖所有小节的复习路线。旧数据仍可省略复习字段。

生成目录的入口是 `catalog.json`。小节摘要的可选 `headings` 按出现顺序收录正文 `heading` 的文字，供知识点搜索直接定位。由构建自动提取，无需另填。旧目录没有该字段时仍可按小节与题号检索。按目录里的章节顺序构建导航，由每一章的 `file` 按需读取章节详情。路径均相对生成目录，同样适用于 GitHub Pages 的项目子路径。配图 `asset` 在构建后转换为相对生成目录的路径。前端统一用 [assetUrl](../src/course/data.ts) 按部署基路径读取课程入口、章节和图片。图片路径以站点根目录为基准，不能再拼上 `chapters/`。

两类 JSON 都声明 `version: 1`。前端可用 `CourseCatalog`、`ChapterData` 作为 TypeScript 类型，通过 `import type` 引入。分步提示与解析按数组原顺序展示。前端应支持空课程目录和互动静态回退图，带章节数据的合成样例用于开发和回归测试。

构建时会用 KaTeX 试排正文、习题与复习中的独立公式和行内公式。行内公式用成对的单个 `$` 包裹，独立公式直接填写 `tex`。报错路径中的数组下标从 0 起算，例如 `solution.0.text` 指解析第一项的文字。修复后重新生成。公式的数学含义、单位、图文对应关系仍需对照教材核实。

契约的字段定义见 [contract.ts](../scripts/course/contract.ts)。

## 生成和验证

以下命令使用 Node.js 22.18 或以上版本。

```sh
npm ci
npm run typecheck:content
npm run test:content
npm run build:content
npm run build:content:sample
```

`npm run build:content` 生成 `generated/course/catalog.json` 及其引用文件。站点构建时应只将 `generated/course/` 内的内容作为课程静态资源。只列出并引用的章节、题目和配图会进入产物。校验通过后替换上次产物，撤下章节后旧文件随之清理。

`npm run build:content:sample` 从测试夹具单独生成 `generated/sample/catalog.json`，供前端独立跑通阅读、互动和两种题目展示方式。
