# 精密机械设计 · Precision Mechanical Design

[打开学习站](https://awasubaru486486.github.io/-precision-mechanical-study-web/)　·　[章节目录](https://awasubaru486486.github.io/-precision-mechanical-study-web/#library)　·　[习题册](https://awasubaru486486.github.io/-precision-mechanical-study-web/#exercises)　·　[考前速览](https://awasubaru486486.github.io/-precision-mechanical-study-web/#cram)

把一个 120 N 的载荷从梁的左端移向右端，哪边支座的反力会增大？在[平面一般力系的平衡](https://awasubaru486486.github.io/-precision-mechanical-study-web/#read/statics/equilibrium)里先选答案，再移动载荷、定格对照，看看图上的反力与手算结果能否对上。

本站按裘祖荣主编《精密机械设计基础》第 2 版的教材顺序组织，目标是逐章覆盖全书。V4 已接入绪论和第 1 章，后续范围以[课程源目录](content/course.json)和[线上目录](https://awasubaru486486.github.io/-precision-mechanical-study-web/catalog.json)为准。直接按章学习，无学期划分。

## 先试一遍

| 想做什么 | 从这里开始 |
| --- | --- |
| 看懂机械结构 | 在[首页](https://awasubaru486486.github.io/-precision-mechanical-study-web/)切换装配、轮系与线稿，向下滚动拆开两级行星减速器。停在整机、半开或完全展开的位置，点放大镜查看对应零件。打开传动演示，输入 8 圈，看看两级输出各是多少 |
| 从实物过渡到原理 | 看[丝杠滑台](https://awasubaru486486.github.io/-precision-mechanical-study-web/#lab/introduction)或[简支梁](https://awasubaru486486.github.io/-precision-mechanical-study-web/#lab/statics)。可暂停、倒看、逐步跳转，再进入对应小节 |
| 带着问题读一节 | 从[受力图](https://awasubaru486486.github.io/-precision-mechanical-study-web/#read/statics/free-body)开始，先隔离梁，再把支座换成反力。读完可自测、订正、写笔记和标记学完 |
| 独立做题 | 打开[习题 1-9](https://awasubaru486486.github.io/-precision-mechanical-study-web/#exercise/statics/exercise-9)，放大题图，画出力的方向并记录思路，需要时再展开提示和分步解析 |
| 集中复习 | [章末复习](https://awasubaru486486.github.io/-precision-mechanical-study-web/#review/statics)串联知识点与题型。[本章快测](https://awasubaru486486.github.io/-precision-mechanical-study-web/#cram/statics/checks)里可回看正文、返回原题、只练错题。按字母作答，主动关闭或刷新会结束本轮 |

按 `Ctrl / ⌘ + K` 搜小节、正文小标题或题号。试试「三力平衡」直达对应段落，或输入「1－9」找题。打开「学习记录」后，点小节标题从头读，点「有笔记」直接编辑笔记。手机可在小节标题区横滑翻节，题图支持双指缩放。

从配套练习后退会回到正文的原位置。返回习题册时保留筛选和展开状态。进度、笔记、错题和笔迹保存在当前浏览器，不需要登录。若两个标签页同时改同一条笔记，可在笔记下方查看其他版本，选定前可先复制需要合并的文字。换设备、换浏览器或清除网站数据后无法自动恢复。

## 给下一位维护者

**从 [AGENTS.md](AGENTS.md) 开始。** 新任务显式从最新 `origin/main` 建工作树，续作先找交接分支与提交号。`main` 是公开发布分支。不要根据默认检出分支猜测当前版本。查看 [main 版 README](https://github.com/AwaSubaru486486/-precision-mechanical-study-web/blob/main/README.md)。

**[按绪论和第 1 章的水准制作下一章](docs/chapter-standard.md)**　从一圈丝杠进给到一根梁的受力平衡，逐节说明怎样选教学动作、制作实体和线稿、固定读数、联动公式与错因，再用可复算的结果验收。末尾有可直接派发的任务说明。

| 这次接到的任务 | 操作指南 | 可核对的实例 |
| --- | --- | --- |
| 新会话接手、恢复中断任务、换模型、多人协作 | [接手与交接](docs/agent-workflow.md) | [可复制的交接模板](docs/agent-workflow.md#交接模板) |
| 继续下一章、补老师新发的 PPT | [课程建设约定](docs/learning-guide.md)和[内容实作手册](docs/content-workflow.md) | [绪论与第一章核对摘要](docs/introduction-statics-review.md) |
| 改一道题、补公式或换图 | [源文件与数据契约](docs/course-data.md) | [习题 1-9 源文件](content/chapters/statics/questions/exercise-9.json)与[重绘图](content/chapters/statics/figures/exercise-9-diagram.svg) |
| 新增学习板块、原理实验或机构演示 | [V4 工程导览](docs/architecture.md)和[前端与互动手册](docs/frontend-workflow.md) | [第一章联调案例](docs/first-chapter-integration.md) |
| 回归测试、查 Actions 失败、合入或上线 | [验证、发布与恢复](docs/verification-release.md) | [工作流配置](.github/workflows/check-content.yml)与[主线运行记录](https://github.com/AwaSubaru486486/-precision-mechanical-study-web/actions?query=branch%3Amain) |

### 如何判断一节课做完了

按教材内部标题逐项核对文字、公式、图表、例题和课后题。有课件时查看原始页面，无课件时先按教材做，后续回填同一节。核心方法要让学生说清适用条件、画出模型、独立计算、检查结果并指出常见误区。每节保留学习目标、核心理解、小结和有反馈的自测。每批一至两章完成一次前端联调。

已确认可公开的原题排成网页文字、公式和重绘图，保留教材版本、章、题号及印刷页。授权待确认的题仅列出处、题号、原创提示和解析。原书、原始 PPT、转换页、私有链接、核对底稿和凭据留在仓库外。开发分支也按未来可能公开的标准管理。

## 在本地运行

使用 Node.js 22.18 或以上版本与 npm。在[独立工作树](docs/agent-workflow.md#新任务)的项目根目录执行。

```sh
npm ci
npm run dev
```

打开终端给出的本地网址。前端独立开发可用 `npm run dev:sample`，它读取[合成样例](tests/content/fixtures/sample)。开发、样例和正式构建的本机记录按模式与部署路径隔离。修改源 JSON 后重新生成对应数据或重启开发命令。

### 从课程文件到网页

| 位置 | 职责 |
| --- | --- |
| [content/](content) | 版本与章节目录，每章正文、独立题目文件、可公开配图 |
| [scripts/course/](scripts/course) 与 [shared/](shared) | 构建时用 Zod 校验结构、引用和路径，用 KaTeX 试排公式。生成 `generated/course/` 或 `generated/sample/` |
| [src/](src) | React、TypeScript 与 Vite。读取 `catalog.json` 后按需加载页面和章节。本机记录沿用 v1，线上无需常驻后端服务 |
| [src/chapters/](src/chapters) | 一章一目录，集中放该章的模型分镜、目录热点、实验、错因和题图解析。与 `content/chapters/` 以章 ID 相连 |
| [src/experiments/](src/experiments)、[src/studio/](src/studio)、[src/figures/](src/figures) | 共享实验台、演示播放器、题图批注与分步解析。章节只提供自身的图形、参数和行为 |
| [src/assembly/](src/assembly) 与 [scripts/assembly/](scripts/assembly) | 首页拆解、传动及模型生成。日常改题与写章节无需重新渲染模型 |
| [tests/](tests) | Vitest 验证生成规则、手册示例、组件与计算。Playwright 验证合成站、正式教材和跨页面学习流程 |
| [docs/](docs) | 项目取舍、操作手册、核对记录与联调案例 |

生成目录和 `dist/` 由命令重建。请改源文件，保持章节、小节、习题 ID 稳定。Git 管理课程内容，暂不设在线编辑、账号或跨设备同步。

### 验证与正式上线

运行浏览器测试前使用 `npx playwright install chromium`，或将 `CHROMIUM_PATH` 指向已有的 Chromium。以下命令与本站实际的 Pages 子路径一致。

```sh
export VITE_BASE_PATH=/-precision-mechanical-study-web/
npm test &&
npm run build &&
USE_BUILT_COURSE=1 npm run test:browser
```

每项独立改动验证后单独提交，推送到对应工作分支。**本站默认在任务验证通过后直接合入 `main` 并上线。** 若站点所有者要求仅预览或暂缓上线，则按该次要求执行。 GitHub Actions 在主线检查通过后，将浏览器刚验证过的同一份 `dist/` 发布到 GitHub Pages。部署后还要验证公开网址、学习记录、关键资源和中国大陆网络访问，详见[上线操作手册](docs/verification-release.md)。
