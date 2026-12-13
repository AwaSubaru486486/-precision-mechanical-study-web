# V4 工程导览

用这份导览定位改动。课程取舍、授权和逐页核对遵循[课程建设约定](learning-guide.md)，字段和路径遵循[课程数据契约](course-data.md)。

## 从源文件到网页

1. 维护者在 `content/course.json` 登记可公开章节，按稳定 ID 维护小节、题目和同章配图。原书、原始 PPT、导出页和私有核对材料留在仓库外。
2. `scripts/course/contract.ts` 定义源文件结构及输出类型。`build.ts` 沿目录引用读取，检查版本、重复标识、题目归属、复习索引和文件路径。`formulas.ts` 用 KaTeX 试排文字中的行内公式、独立公式和复习公式。错误包含相对路径和字段位置。
3. 生成程序在临时目录完成检查后替换 `generated/course`。样例使用 `generated/sample`。两个目录都能独立构建，勿手改。
4. Vite 只将所选生成目录作为公共目录。`scripts/verify-site.ts` 在写入后核对打包器文件清单、扩展名与课程文件的字节内容。新增媒体格式或更改资源命名时，同步调整清单检查和测试。它无法判断授权范围，也无法识别合法格式文件中包含的隐私信息，提交前仍需核对。
5. 浏览器读取目录，按需请求章节。运行时无独立服务器、鉴权或同步接口。站内地址使用 URL 片段，资源路径相对 Vite 部署基路径。

## 课程与交互怎样配对

按[章节制作与验收指南](chapter-standard.md)接入。以 `#read/statics/equilibrium` 为例，路由给出章与节 ID。[页面加载器](../src/pages.ts)并行请求课程章节和本章实验。前者提供教材、目标、段落与自测，后者通过[设计表](../src/chapters/index.ts)找到[对应实验](../src/chapters/statics/experiments.tsx)。两者在研读页合并。目录顺序始终来自课程文件，设计表只负责视觉与行为。

| 边界 | 由谁负责 | 新增一章时怎么做 |
| --- | --- | --- |
| `content/`、`scripts/course/` | 教材内容和构建期校验 | 登记课程 ID，维护章、节、题与图。构建器不依赖 React 或模型 |
| `src/chapters/<章 ID>/`、`src/plates/` | 针对本章的素材、投影、实验、预测、错因、分步标注 | 在设计表注册。章 ID 定位模块，节 ID 定位热点与实验，题 ID 和同章文件名定位解析，错误选项原文定位订正提示 |
| `src/course/`、`src/navigation/`、`src/progress.ts` | 数据读取、缓存、导航、主题、搜索、旧记录兼容 | 沿用稳定 ID。保持原有路由和本机记录键 |
| `src/library/`、`src/reading/`、`src/review/` | 组合目录和习题册、研读、复习与快测 | 消费章数据与设计，不在这些页面分叉出某一章的实现 |
| `src/experiments/`、`src/studio/`、`src/figures/` | 共享控件、力学计算、定格、演示、图层、缩放与批注 | 优先复用。出现新能力时单独定义输入、回退和测试，具体教学情境留在章内 |

运行时允许样例与在建章节缺少互动，不能给它们套上别章的图。[正式课程测试](../tests/frontend/chapters.test.ts)从课程源枚举实际章节并校验设计和配图，防止遗漏注册后静默跳过。演示、实验、题图标注与错因按入口加载，目录只需要图版和简短说明。样例仍用于测试未知参数、静态回退和空目录。

## 改动入口

在[内容实作手册](content-workflow.md)中跟着示例加章或修订习题。修改页面和交互时，参照[前端与互动手册](frontend-workflow.md)判断是否要加组件、参数或模型。

| 需要改变的行为 | 优先查看 | 需要保持的约定 |
| --- | --- | --- |
| 加章、改题、替换题图 | `content/chapters/<章 ID>/` | 每题单独一份 JSON。沿用题号、章节和稳定 ID，复核题目、条件、图、解答及原题授权 |
| 目录、上下节、继续学习 | `src/course/courseIndex.ts`、`src/library/Library.tsx`、`src/reading/Study.tsx` | 小节顺序来自同一份课程索引，撤下的内容不再作为继续学习目标 |
| 页面加载、动画与焦点 | `src/pages.ts`、`src/navigation/useStudyRoute.ts`、`src/navigation/usePageEffects.ts` | 页面代码与正文数据并行准备，最新导航生效。保持直接打开、后退、键盘操作和减少动态效果可用 |
| 数据读取、重试与缓存 | `src/course/courseFiles.ts`、`src/course/useFile.ts` | 校验章节与目录对应关系。同一章共用请求，最后一位读取者离开才中止，最近六章保留内存缓存 |
| 题目预览与批注 | `src/library/Workbook.tsx`、`src/reading/Blocks.tsx`、`src/figures/DiagramPad.tsx` | 先提供全书题号和链接，接近视窗再读取预览。画笔记录按配图路径保存在本机 |
| 公式与复习 | `shared/formulas.ts`、`src/reading/InlineMath.tsx`、`src/review/Recall.tsx` | 构建和阅读共用行内分隔规则。章末复习与考前速览共用公式、题型和自检。试排成功仍需核对单位和推导 |
| 实验、验证与演示 | `src/experiments/Principle.tsx`、`src/experiments/mechanics.ts`、`src/studio/` | 实验按章与小节 ID 登记，普通章节自动采用完整宽度。图、预测和验算共用物理量，显示时才取舍小数 |
| 开屏拆解和手动传动 | `src/assembly/`、`scripts/assembly/` | 沿用同机位装配、轮系、线稿和原生滚动。手拨输入轴须在快速拖动和跨越整圈时保持减速比 |
| 持久进度与临时快测 | `src/progress.ts`、`src/review/RoundSession.tsx`、`src/review/QuickRound.tsx` | 进度只提交当次动作。快测回看暂存题组、答案和位置，主动关闭或刷新后清除本轮，错题仍按进度规则保存 |

## 存储和失败处理

- 选字摘录追加到原有小节笔记。可选字段 `highlights` 单独记录每条标记，键包含小节、起止正文块、字符位置与原文。恢复时只绘制原文仍相符的标记。浏览器不支持 CSS 自定义高亮时，仍可在「本节标记」里回看、定位与删除。
- 旧版 `precision-study/v1` 键保持不变，按浏览器来源、站点子路径与模式隔离。题图笔迹另用 `precision-ink/v1` 加模式、子路径及图片路径保存。多个标签页通过浏览器存储事件刷新，写入前读取最新记录。支持 Web Locks 的浏览器还会串行处理各标签页的保存操作。每次写入增加本机记录的修订号 `revision`，旧记录从零起算。若另一个标签页拿到锁后读到旧副本，存储事件发现同一修订号的两份不同写入时，会将本页刚写入的笔记变更重新合并。不同记录分别更新，同一条小节笔记出现不同稿件时，备选文字保存在可选字段 `noteCopies` 中，用户可在原笔记下选择版本。
- 单条记录字段类型异常时，保留其他有效条目。整段 JSON 无法解析时保留原值并提示。存储被禁用或写入失败后，本次改动留在当前页内存，刷新会丢失这些改动。
- 章节读取超时、请求失败或与目录对不上时，失败数据不会写入缓存。检查实际部署目录中的目录文件和章节文件是否属于同一批产物。
- 新页面应把专用样式随页面载入。通用样式与跨页动效放在共同入口。直接粘贴网址与从其他页面跳转两种路径都应检查。

## 本地校验

使用 Node.js 22.18 以上版本。浏览器测试可安装 Playwright 的 Chromium，也可以设置 `CHROMIUM_PATH` 指向本机浏览器。

```sh
npm ci
npm test
npm run build
npm run test:browser
```

`npm test` 检查生成规则、静态资源、公式、进度、共享请求和力学计算。`npm run build` 包含前端、课程处理、浏览器测试及配置的类型检查。`tests/browser/study.spec.ts` 验证合成样例，`textbook.spec.ts` 验证教材流程，`book.spec.ts` 从课程源目录逐节生成直达与自测用例，并比对全书习题链接及顺序，`quality.spec.ts` 覆盖慢加载、直达链接、长章节、快测回看和多标签页等情形。`issues.spec.ts` 验证阅读控件、导览、手机公式、原位放大、跨页定位与学习记录。

Actions 从仓库名得出 `VITE_BASE_PATH`。构建出的 `dist/` 直接用于正式教材测试，样例单独构建在 `.browser-build/sample`。正式发布沿用浏览器验证过的 `dist/`，中途不再重建。要在本地复现本仓库这一路径，按顺序运行以下命令。未设 `USE_BUILT_COURSE` 时，Playwright 会在独立目录自动构建两套课程。

```sh
export VITE_BASE_PATH=/-precision-mechanical-study-web/
npm run build
USE_BUILT_COURSE=1 npm run test:browser
```

开发分支只同步代码和运行检查。按站点所有者的常规授权，由集成人在任务验证通过后合入 `main`，另有指示时按最新要求执行。发布后按[验证与发布手册](verification-release.md)单独核对公开页面、资源路径、学习记录恢复与中国大陆网络访问。
