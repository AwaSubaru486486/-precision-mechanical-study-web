# 扩展 V4 的页面与机械互动

新章只增加讲解、图解和习题时，先走[内容流程](content-workflow.md)。确实需要新的操作、状态或视觉解释，再按下面的入口扩充。读[工程导览](architecture.md)确认数据从哪里来、怎样恢复进度，再用[第一章案例](first-chapter-integration.md)校验原有学习体验。

## 先确定学习者要弄懂什么

用一句话写清「改哪个量、哪个现象会变、通过什么判断对错」。例如把 120 N 的集中力向 B 支座移动，先预测哪边反力增大，再观察受力图并用力矩平衡复核。若一幅重绘图已能说明问题，就保留清晰的标注、放大和批注功能。

| 目标 | 接入方式 | 需要同时检查 |
| --- | --- | --- |
| 比较定义、推导公式、看题图 | [Blocks](../src/Blocks.tsx) 的现有内容块 | 正文、习题、公式排版和替代文本 |
| 在某段正文中操作机构 | `interaction` 内容块与同章 `fallback` 图 | 参数有效、无效、缺失三种输入 |
| 在节首试验、定格和预测 | [Principle](../src/Principle.tsx) 的 `experiments` 和 [trials](../src/studio/trials.tsx) | 两次读数、预测条件、当前工况、单位与复位 |
| 在首个独立公式后验证 | 实验配置的 `afterFirstEquation` | 当前小节确有 `equation` 内容块，前文顺序变更后位置仍合理 |
| 从整机过渡到受力图或原理图 | [分镜](../src/studio/plans.ts)、[投影](../src/studio/Projection.tsx)、[目录图](../src/ChapterPlate.tsx) | 图与模型同机位、章节及小节 ID、暂停和倒放、无演示章节 |
| 全新的独立学习板块 | [页面分发](../src/pages.ts)、[应用入口](../src/App.tsx)和相关导航 | 直达、刷新、后退、按需加载、空数据及错误重试 |

## 从字段到页面

1. 写清交接提交、输入样例、字段单位与范围、输出示例、缺省行为、旧版本兼容和验算点。先查 [contract.ts](../scripts/course/contract.ts)。若只需已有字段，沿用 v1。确需改契约时，先验证生成逻辑和夹具，交接后再接页面。
2. 使用 `npm run dev:sample` 验证通用块、未授权题展示、静态回退。空目录另用浏览器测试模拟撤章。组件可独立用 `npm exec -- vitest run tests/frontend` 测试。样例未覆盖的新组件应补专门的合成输入。保留原课程和原始材料的隔离。
3. 切到 `npm run dev`，检查正式 `catalog.json` 与章节相互对应。修改 JSON 后重新运行 `npm run build:content` 或重启开发命令。Vite 展示的是生成目录，直接编辑 `generated/` 不会保留。
4. 新页面在 `loadPage` 里校验路由并动态导入，涉及章节时让代码与数据并行读取。用 `readChapter` 或 `useChapter` 共用请求和缓存，用 `assetUrl` 解析资源。换页时取消过期请求，让最后一次导航生效。页面专用 CSS 由实际使用者导入，直接打开链接也要有完整样式。
5. 若入口要参与全书顺序、搜索或继续学习，分别检查 [courseIndex](../src/courseIndex.ts)、[Navigation](../src/Navigation.tsx) 和 [progress](../src/progress.ts)。新增状态先决定只保留本次操作、同一标签页还是本机持久保存。旧版键需要迁移时覆盖旧数据、坏数据和存储不可用三种测试。

## 怎样加入一个实验

以 `statics/equilibrium` 为参照。正文参数化实验和节首实验有不同的入口。

- **正文**使用 `component`、`parameters` 和 `fallback`。参考 [readBeam](../src/FreeBodyBench.tsx)，先验证参数的数值、量纲与范围。跨度必须大于零，载荷位置要在两支点之间或端点上。识别失败就展示可放大、有说明的回退图。不要猜一个默认值，避免显示一道与原题不同的题。
- **节首**在 `experiments` 用 `章 ID/节 ID` 登记 `initial`、`Drawing` 及可选的 `trial`。绘图接收 `value` 与 `set`。沿用 `Board` 的控制和定格层，叠图只读，箭头、标注和读数由同一组变量生成。没有配置的章节保留完整宽度。
- **拖动读数**先按量程给符号、整数和小数留位。用 [Digits](../src/Digits.tsx) 固定变长数值的列宽，单位、运算符、标签留在外面。小数精度固定时保留末尾的零。图内标注用独立的 SVG 锚点。用最小值、零、最大值和跨位数的中间值来回拖动，验证滑杆两端、文字和单位全程原位。
- **预测**在 `trials.tsx` 定义选项、正确索引、目标量、理由、工况文字和计算过程。预测反馈保留题设条件。验证后拖动或交换读数时，随图验算使用当前工况。不要把题设的结论直接套到新工况。
- **数值**优先共用 [mechanics.ts](../src/mechanics.ts) 的纯函数。统一正方向、单位、作用点和模型假设，显示时再取舍小数。验证端点、中点、临界值两侧、反向与一个独立算例。配套测试见 [mechanics.test.ts](../tests/frontend/mechanics.test.ts) 和 [quality.spec.ts](../tests/browser/quality.spec.ts)。

## 目录演示与开屏拆解

章节演示按章 ID 查找分镜，`lesson` 指向章内真实小节。每张画面写明能观察的变化和物理解释。新机构还要补模型、同视角线稿、序列资源、目录封面选择与几何映射。当前代码内有滑台和梁两种模型分支，新增第三种时逐项检查 `ChapterPlate` 和 `Projection` 的分支，避免误用梁或滑台底图。确保多个可见图的过渡名称唯一。无分镜章节仍能从目录进入正文。

开屏使用同一正交相机渲染的零件图、深度图和 [projection.json](../src/assembly/assets/projection.json)。[渲染调度](../src/assembly/renderSequence.ts)只保留最新滚动目标，静止后细化。浏览器不能合成时按位置使用九幅静态图，减少动态时只显示两端姿态。保持整机、轮系、线稿和放大镜配准，滚回顶端能复位，目录紧接图示。不加入拆解进度条或额外拖动滑杆。

装配视图的鼠标反光由两组同机位灯光渲染。横向移动切换端盖的入射角，纵向移动切换壳体的入射角。检查齿面、孔洞、轴端和铭刻的对应位置。拆解、轮系、线稿、局部放大及减少动态模式应关闭这层反光，纯触屏首屏不请求灯光图。

**只有改模型、相机或素材时才重建。** 普通课程开发无须 Blender。先读[开屏脚本](../scripts/assembly/model.py)和[章节脚本](../scripts/assembly/plates.py)开头的环境说明。以下命令会改写素材，按任务只执行需要的行，并检查 Git 差异。

```sh
# 开屏整套，使用 Blender 4.3、Pillow、NumPy 与 oidnDenoise
blender -b -t 4 --python-exit-code 1 -P scripts/assembly/model.py
# 章节模型与技术线稿
blender -b -t 4 --python-exit-code 1 -P scripts/assembly/plates.py
# 章节同机位序列
blender -b -t 4 --python-exit-code 1 -P scripts/assembly/plates.py -- orbit
```

开屏脚本可追加 `-- cover`、`-- studies`、`-- parts`、`-- reflections` 或 `-- fallback` 分批生成。相机、零件或位姿变化后，联动更新所有受影响的贴图、深度、投影和静态图。复查支点和接触点、齿数与相位、销轴、级间连接，以及合拢和展开两端。手拨输入 8 圈应输出 2 圈和 0.5 圈，输入 16 圈应最终输出 1 圈。注意弹窗运动中按住、同帧多次拨动和反向拨回。

## 视觉与操作验收

- **开始设计前**，先检查用户配置的技能是否可读，按任务阅读相应 `SKILL.md` 和引用资料。可用 `impeccable` 做审查，`design-taste-frontend` 推敲版面，`emil-design-eng` 或 `transitions-dev` 处理反馈与转场。若访问受限就说明，不把私有技能复制到本项目。
- **版面**保留钴蓝封面、暖白阅读纸面和深色正文。沿用 [style.css](../src/style.css) 中本地 Study Hei、Study Song 及原有字号层级。新增生僻字、上下标、角度和单位要看实际字形。允许为知识点设计新的表现方式，避免用同款卡片和装饰填满整页。
- **交互**从目录点小节时即刻反馈，内容就绪再切换，焦点落到标题。触屏从标题横滑翻节，正文保留选字和纵向滚动。拖实验、题图缩放与批注互不抢输入。键盘可操作，弹窗可退出并恢复焦点。减少动态时保留完整信息。
- **双轮审查**先对照资料、参数、读数和回退。再用桌面、窄屏手机、横屏和平板走完整流程，检查直达与站内跳转两条路径。断网或加载失败后重试，快速连点时不串章。修复后重跑原失败路径与相邻流程，记录哪些是浏览器模拟、哪些是真机。
