# 课程数据契约 v1

## 编辑入口

- `content/course.json` 保存课程名称、教材版本和发布目录。通过 `chapters` 数组增删和排序章节。暂未核实的授课范围记录在本地资料清单中。
- `content/chapters/<chapter-id>/chapter.json` 保存教材版本标识、章号、章名、有序小节和有序题目 ID。小节包含标题、可选教材页码和内容块。
- `content/chapters/<chapter-id>/questions/<question-id>.json` 对应一道题，通过 `sectionId` 关联本章小节。题目位置由教材版本、章号和题号定位。
- `content/chapters/<chapter-id>/figures/` 保存本站可发布的配图。图的文件名使用小写字母、数字和连字符。

章节 ID 在整个目录内唯一，小节和题目 ID 在章内唯一。ID 使用小写字母、数字和连字符，改变学习顺序时保留已有 ID。本机进度可用章节 ID 与小节或题目 ID 作为键。

## 内容块与习题

| `type` | 数据 |
| --- | --- |
| `text` | `text` 为纯文本。 |
| `equation` | `tex` 为公式的 TeX 表达式，省略外层定界符。 |
| `figure` | `asset` 为同章配图文件名，`alt` 为替代文本，`caption` 为可选图注。 |
| `interaction` | `component` 标识前端互动组件，`title` 是展示标题，`parameters` 是组件约定的 JSON 参数，`fallback` 是同内容的静态图。加入互动时须一起约定和测试对应组件的参数及运动关系。 |

每道题包含题号 `number`、小节 ID `sectionId`、提示 `hints` 和解析 `solution`。授权已确认时用 `publication: "authorized"`，在 `statement` 中排版题干，可在 `given` 单独列出已知条件。授权待确认时用 `publication: "reference-only"`，提示和解析限原创文字与公式。构建会校验字段与引用，授权及公式、机构和尺寸的正确性由人工对照资料核实。

## 前端读取方式

生成目录的入口是 `catalog.json`。按目录里的章节顺序构建导航，由每一章的 `file` 按需读取章节详情。路径均相对生成目录，同样适用于 GitHub Pages 的项目子路径。配图 `asset` 在构建后转换为相对生成目录的路径。前端应以站点配置的部署基路径解析课程入口，再以课程入口为基准解析章节和图片。

两类 JSON 都声明 `version: 1`。前端可用 `CourseCatalog`、`ChapterData` 作为 TypeScript 类型，通过 `import type` 引入。分步提示与解析按数组原顺序展示。前端应支持空课程目录和互动静态回退图，带章节数据的合成样例用于开发测试和本次获准发布的试用版。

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
