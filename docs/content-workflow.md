# 内容实作手册

新章先读[章节制作与验收指南](chapter-standard.md)，在同一张工作单里确定资料、教学动作、实验工况与验算依据。下面的最小数据示例只验证内容格式。

面向编写、校核和维护者。先读[课程建设约定](learning-guide.md)，字段以[数据契约](course-data.md)和[实际校验规则](../scripts/course/contract.ts)为准。正式教材按书的目录逐章增加，范围取自 [course.json](../content/course.json)。每批一至两章完成一次内容与前端联调。

## 拿到资料后先做什么

1. **建立只读清单。** 在用户指定的私有位置先验证能否打开，只有模糊名称时只查本课程。记录版次、可读文件、页数及打不开的具体文件。教材印刷页与 PDF 页序分别记，PPT 记录实际幻灯片序号。先看老师划定的范围，用于安排优先级和强调程度。暂缺范围时标注未知，仍按教材目录推进。
2. **核对实际画面。** 逐页查看教材图表、公式、脚注和习题。PPT 优先下载原始 `.pptx`，用 PowerPoint 查看实际页面和分步放映。环境缺少 PowerPoint 时渲染原件，交叉核对提取文字、嵌入图片、公式和放映层次。空白页、公式错位、缺字先排查字体与渲染，必要时比对核实过的导出页。仅凭网盘预览不能判定原稿缺图。
3. **先列覆盖，再写内容。** 对照小节内部标题、定义、推导、例题和课后题。区分教材明确写出、老师明确强调、作者按篇幅和题型判断的复习重点。无 PPT 的章可以按教材做，写明课件待补。遇到无法确认的关键数值或图示，在私有交接中列出文件名与页码，保留上一次核实的版本，其余独立部分继续。
4. **分开留档。** 原件、转换页、截图、私有链接和逐页核对表留在仓库外。仓库内可以写可公开的版次、页码、知识覆盖与差异摘要，参照[已有核对记录](introduction-statics-review.md)。不要在提交说明、测试快照或工作流日志中粘贴私有材料。

私有核对表每行跟踪一个知识点或一道题。可复制下面的表头。

| 章／节／题号 | 教材印刷页与图号 | 课件文件与页序 | 重点依据 | 条件、符号与差异 | 展示与自测 | 核验状态及缺口 |
| --- | --- | --- | --- | --- | --- | --- |
| 待填 | 待填 | 无课件可写待补 | 教材／课件／明确授课范围 | 待填 | 待填 | 已核实／待核实 |

## 新增一章

1. 在 `content/chapters/` 下取稳定英文 ID，按[现有章](../content/chapters/statics/chapter.json)建立 `chapter.json`、`questions/` 和所需的 `figures/`。沿用 `editionId`，教材序号填 `number`。章 ID 来自目录名，题 ID 来自文件名。标题、页码、顺序可以修订，既有 ID 尽量保持不变。
2. 每节先写学生要做出的判断或能完成的操作。`learning.goal` 也显示在目录，宜用短句和普通文字。`keyIdea` 点明关键判断。正文按问题需要穿插定义、适用条件、对照、图和例题。核心题型讲完从选对象、列条件到单位和极限校核的过程。给出容易误判的反例，最后用 `summary` 收束。
3. `learning.check` 用三个不同选项和从 0 起算的 `correct`。干扰项对应真实误解，反馈解释判据。每道题的 `sectionId` 回到最能解释该题的小节。按教材顺序把题 ID 放进 `questions`，不要从文件名排序推断题序。
4. `review.roadmap` 逐节覆盖一次，标注 `foundation` 或 `core`。把关键公式和适用条件配对，把题型方法链接到本章的真实题 ID。章末自检要让学生能判断自己漏掉了哪一步。没有对应数据的可选栏目直接省略。
5. 完成材料核验后，将章 ID 按教材顺序加入 `content/course.json`。构建器只沿已登记引用读取文件。先在任务分支登记、生成并检查，不能用「未登记目录构建成功」证明新章合格。若采用多次提交，在集成前验证最终登记版本。
6. 普通章由数据生成目录、阅读、习题和复习入口，无须调整路由。需要交互时交出变量、单位、范围、正确结果、边界值及静态回退图，按[协作手册](agent-workflow.md)交接前端。

## 定点修改与补充

### 用户说「改一下习题 1-9」

先按教材版本、章号和题号定位。以下命令只读，使用 [1-9](../content/chapters/statics/questions/exercise-9.json) 演示。

```sh
git grep -n -F '"number": "1-9"' -- 'content/chapters/*/questions/*.json'
git grep -n -F 'exercise-9' -- content/chapters/statics
```

- 此题的 `sectionId` 是 `equilibrium`，题干与解析在同一个题目文件，[重绘图](../content/chapters/statics/figures/exercise-9-diagram.svg)单独保存。若只改推导，检查题干、受力图与其他引用后只提交必要文件。
- 图要逐项对照支点、连接、绳路、方向、角度、力的作用点、单位和尺寸。原题写什么就按原题排版。图中有的数据在图中保留，不能让读者靠猜测比例获取条件。文字与原图冲突时单独说明，不能悄悄改题。
- 核对已确认的授权范围。已授权的原题用 `authorized`，按可阅读文字、公式、完整条件和重绘图展示。未确认的题用 `reference-only`，只提供版本、章节、题号、原创提示和解析。未经确认的原文与配图也不要提交到 Git 历史。
- 验收 `#exercise/statics/exercise-9`，答题前看全题、放大图、写记录，按需展开提示和解析，刷新后回到小节。若换图改变坐标系，要处理既有画笔标注与新底图错位的风险。

### 新到一份 PPT

从原 ID 和覆盖表定位小节。先列「新增、补充、说法不同、仅重复」四类差异，再决定修改范围。仅重复的内容无需再写一遍。若例题条件变化，联动检查推导、图中标注、实验、预测反馈、章末公式与自测。保留原路由，更新可公开的核对摘要和私有底稿，重新验证所有受影响入口。

## 最小数据示例

以下三段是独立的合成示例，只说明字段如何串联。它们与正式课本无关，勿粘到正式目录或当成一节课的深度标准。每一段上方给出相对路径。[手册测试](../tests/content/handbook.test.ts)在临时目录逐段构建这些文件，运行 `npm run test:content` 即可复查。

`course.json`

```json
{
  "version": 1,
  "title": "单位换算练习",
  "editions": [{ "id": "demo", "title": "合成样例", "edition": "示例版" }],
  "chapters": ["length"]
}
```

`chapters/length/chapter.json`

```json
{
  "editionId": "demo",
  "number": 1,
  "title": "长度单位",
  "sections": [{
    "id": "conversion",
    "title": "毫米与微米",
    "blocks": [
      { "type": "text", "text": "先统一单位，再比较两个长度。" },
      { "type": "equation", "tex": "1\\,\\mathrm{mm}=1000\\,\\mu\\mathrm{m}" }
    ],
    "learning": {
      "goal": "将毫米换算为微米",
      "keyIdea": "改用更小的单位，表示同一长度的数值变大。",
      "summary": ["毫米换成微米，数值乘 1000。"],
      "check": {
        "question": "0.002 mm 等于多少微米？",
        "options": ["0.002", "2", "2000"],
        "correct": 1,
        "explanation": "用 0.002 乘 1000，得到 2。"
      }
    }
  }],
  "questions": ["convert-gap"],
  "review": {
    "overview": "核对单位和数量级。",
    "roadmap": [{ "sectionId": "conversion", "emphasis": "core", "takeaway": "量值不随单位改变。" }],
    "practice": [{ "title": "间隙换算", "method": "先写换算关系，再代入。", "questionIds": ["convert-gap"] }],
    "checks": [{ "prompt": "如何反向验算？", "answer": "微米数除以 1000 应回到原毫米数。" }]
  }
}
```

`chapters/length/questions/convert-gap.json`

```json
{
  "number": "1-1",
  "sectionId": "conversion",
  "publication": "authorized",
  "statement": [{ "type": "text", "text": "间隙为 0.015 mm，换算成微米是多少？" }],
  "hints": [{ "type": "text", "text": "从毫米换成微米，数值应变大。" }],
  "solution": [
    { "type": "equation", "tex": "0.015\\times 1000=15" },
    { "type": "text", "text": "间隙为 15 μm。除以 1000 后回到 0.015 mm。" }
  ]
}
```

## 内容交接前

```sh
npm run typecheck:content
npm run test:content
npm run build:content
npm run build:content:sample
```

打开 `generated/course/catalog.json`、对应的章节 JSON 和所有引用配图，核对顺序、题号、回链、页码与 `hasReview`。对照资料独立复算，自测答案与解释相符。检查 Git 暂存区无私有材料。向前端交接时说明哪些小节已具备教学深度，哪些仍缺资料。正式联调还须跑 [逐节测试](../tests/browser/book.spec.ts)和完整学习流程。
