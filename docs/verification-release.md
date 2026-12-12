# 验证、合入与发布

[开发分支](agent-workflow.md)用于同步和检查。[GitHub Actions](../.github/workflows/check-content.yml) 收到 `main` 推送时会部署公开网站。站点所有者已授权后续网站任务验证通过后直接上线，无需逐次询问。用户要求仅预览、仅推分支或暂缓上线时，按该次要求执行。分别记录「提交到 GitHub」「合入 main」「Pages 部署完成」「公开站点实测通过」。

## 选择验证范围

| 改动 | 最先运行 | 还需证明 |
| --- | --- | --- |
| 教材、题图、课件补充 | `npm run test:content`、`npm run build:content` | 对照原页，查看生成目录、题号与配图，复算结果。手册示例也在内容测试内 |
| 原理实验与图形 | `npm exec -- vitest run tests/frontend` | 参数越界、校核点、静态回退、操作与读数一致 |
| 页面与学习流程 | `npm run typecheck` 和相关 Playwright 用例 | 桌面与触屏，直达、站内进入、后退、刷新、旧进度和快速切换 |
| 本机进度或缓存 | `npm exec -- vitest run tests/frontend/progress.test.ts tests/frontend/files.test.ts` | 原有 v1 记录、两标签页交替操作、禁用存储、失败重试与取消 |
| 文档和工具 | 在新工作树试跑受影响的步骤，校对链接和目录 | 清楚标注样例、发布条件与会改写文件的命令。勿用实际推送主线试验文档 |
| 准备上线 | 下方完整流程 | 所有批准的提交都已验证，发布包只有允许公开的资源 |

### 第一次运行

使用 Node.js 22.18 或以上版本，在独立工作树运行 `npm ci`。有现成 Chromium 时将 `CHROMIUM_PATH` 指向其可执行文件，否则用 `npx playwright install chromium`。Actions 使用 Node.js 22 与运行器的 Google Chrome。

```sh
node --version
npm ci
# Linux 已安装 Chromium 时可用这一行
if command -v chromium >/dev/null; then export CHROMIUM_PATH="$(command -v chromium)"; fi
```

### 两轮检查

第一轮按[契约](course-data.md)检查字段、顺序、版本、生成路径、公式和图，确认合成数据与正式数据相互隔离。第二轮走真实操作，用[联调案例](first-chapter-integration.md)和新增章节作为样本。每轮发现问题，修复后先重跑原失败用例，再覆盖邻近流程。记录实际跑过的浏览器、视口与未验证项。

下面在同一 Bash 会话中复现发布流水线。`npm run build` 内含课程生成、类型检查、Vite 构建和[发布包校验](../scripts/verify-site.ts)。仅当本次构建刚成功且之后没有改动时才复用 `dist/`。

```sh
export VITE_BASE_PATH=/-precision-mechanical-study-web/
npm test &&
npm run build &&
USE_BUILT_COURSE=1 npm run test:browser
```

- 快速定位问题可运行 `npm run test:browser -- --project=course-mobile -g '快测回看'`。不设置 `USE_BUILT_COURSE` 时会另建正式与样例测试包。浏览器测试占用本机 4176 和 4177 两个端口。
- 预览刚才通过的版本用 `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`，在同一环境访问 `http://127.0.0.1:4173/-precision-mechanical-study-web/`。切回无子路径的本地开发前，运行 `unset VITE_BASE_PATH`。
- [study.spec.ts](../tests/browser/study.spec.ts) 跑合成数据和开屏。[book.spec.ts](../tests/browser/book.spec.ts) 从源目录为每节创建测试并核对全书习题链接。[textbook.spec.ts](../tests/browser/textbook.spec.ts) 覆盖真实学习过程。[quality.spec.ts](../tests/browser/quality.spec.ts) 覆盖加载、重试、长章节、手势、快测与跨标签页。为新题型补充专门用例。
- 在干净浏览器上下文验证新用户，再用带旧记录的隔离上下文验证升级。不要清空用户实际浏览器里的笔记或进度。桌面跳过的纯触屏用例应在手机配置通过。
- 检查 `git status --short` 和 `git diff --cached --stat`，确认源文件与 Git 历史都没有混入私有课件、提取底稿、密钥、测试产物或未经授权的素材。发布清单校验无法判断图片里面的文字是否适合公开。

## 核对发布候选

在已推送的任务工作树执行。下面一组命令只用于比对。确认工作树干净，远端任务分支与本地 SHA 相同，再逐项审阅相对 `origin/main` 新增的提交和文件。不要把其他人的未授权改动带上线。

```sh
git fetch origin
git status --short --branch
branch=$(git branch --show-current)
candidate=$(git rev-parse HEAD)
base=$(git rev-parse origin/main)
printf '候选 %s  基线 %s\n' "$candidate" "$base"
git ls-remote origin "refs/heads/$branch" refs/heads/main
git rev-list --left-right --count origin/main...HEAD
git log --oneline origin/main..HEAD
git diff --check origin/main...HEAD
git diff --stat origin/main...HEAD
```

左侧数字大于 0 表示主线有新提交。先在任务分支审查并整合远端改动，复测、推送分支并更新候选提交号。若两侧都是 0，已经合入，直接查对应部署。若授权仅限同步代码，在分支推送后报告检查结果并结束。

## 验证通过后默认合入

确认候选提交仅包含本次任务的改动，且没有暂停发布的指示。检查分支工作流的 `check-content` 结果。若仓库要求 PR，目标分支明确选 `main`，按保护规则完成检查和合并。普通快进场景可在同一工作树用下列命令把**已验证的提交**推到主线。任何条件未通过都不要继续执行推送。

```sh
git fetch origin &&
test -n "$candidate" &&
test -n "$branch" &&
test "$branch" = "$(git branch --show-current)" &&
test "$candidate" = "$(git rev-parse HEAD)" &&
test "$candidate" = "$(git rev-parse "origin/$branch")" &&
test "$base" = "$(git rev-parse origin/main)" &&
test -z "$(git status --porcelain)" &&
git merge-base --is-ancestor origin/main "$candidate" &&
git push origin "$candidate:refs/heads/main"
```

这是普通快进推送，保留分项提交。推送被拒时重新获取远端状态，检查保护规则和权限。不要强推、关闭保护或修改 Pages 设置来绕过错误。已有其他工作树检出 `main` 时，先确认其干净、没有分叉和他人操作，必要时在那棵树单独快进。

## 跟进 GitHub Actions

打开[工作流列表](https://github.com/AwaSubaru486486/-precision-mechanical-study-web/actions/workflows/check-content.yml)，按 **分支和 SHA** 找到本次推送。同一 SHA 可以有开发分支与主线两次运行。开发分支的 `deploy` 跳过是正常行为。若用 GitHub CLI，先从主线取实际 SHA，包含使用 PR 合并生成新提交的情况。

```sh
git fetch origin main
released=$(git rev-parse origin/main)
gh run list --workflow check-content.yml --branch main --commit "$released" --event push --limit 5
```

用 `gh run view <运行编号>` 查步骤，失败时读 `gh run view <运行编号> --log-failed`。没有 CLI 权限可通过 GitHub 连接器或 Actions 页面查看。`check-content` 成功后主线上传测试过的 `dist/`，`deploy` 成功后再查线上。不能只凭绿色构建图标判断已经发布。

## 线上验收

```sh
site=https://awasubaru486486.github.io/-precision-mechanical-study-web/
curl -fsSL "$site" | grep -E '<title>|type="module"|rel="stylesheet"'
curl -fsSL "${site}catalog.json" | node -e 'let s="";process.stdin.on("data",c=>s+=c).on("end",()=>console.table(JSON.parse(s).chapters.map(c=>[c.id,c.sections.length,c.questions.length])))'
```

1. 比较线上入口引用的脚本与样式文件名和本次构建。确认资源返回预期类型，目录、章节 JSON、中文字体、题图、开屏贴图及懒加载脚本都能访问。确认没有混用样例或上个版本的资源。只看首页状态码无法识别旧缓存。
2. 在浏览器从[首页](https://awasubaru486486.github.io/-precision-mechanical-study-web/)进入目录、正文、习题、快测和回看。刷新后确认记录保留，直接打开带 `#` 的链接也能正确定位。URL 片段由浏览器解析，HTTP 探测不能替代这一步。
3. 用可用的中国大陆网络节点对**公开**网址和关键资源做 HTTPS GET。优先覆盖电信、联通、移动，记录实际城市、运营商、测试时间、状态码、超时与失败项。只提供公开地址，不上传私有链接、请求凭据或学习记录。节点探测与真机完整操作分开报告。节点不可用时说明缺口，持续访问异常再与用户讨论托管入口。
4. 交付正式网址、主线 SHA、Actions 链接、通过项和未核实项。未完成的步骤保持待核验状态。

## 故障与恢复

| 现象 | 处理顺序 |
| --- | --- |
| 改了课件内容但页面没变化 | 确认工作树、数据集和 `course.json` 登记，重新生成。检查页面是否还在读取旧章节缓存 |
| 生成报错或读取失败 | 看首条文件与字段错误，核对 JSON 转义、章节和题目 ID、版本、图名大小写。检查新目录和旧详情是否被混用 |
| 公式、图或加载样式异常 | 直接打开对应链接，对照 KaTeX 输出、资源响应和样式导入位置。检查是否只在先访问另一个页面后正常 |
| `check-content` 失败，部署跳过 | 在失败提交的独立工作树复现首个失败步骤，检查子路径和浏览器配置，修正后重跑。不要靠删断言或无依据重复运行通过 |
| 部署失败或仍是旧版 | 核对运行分支与 SHA、Pages 的 GitHub Actions 来源和 `github-pages` 环境允许的分支。区分工作流失败、缓存传播与资源缺失，先保留可用版本 |
| 已上线的版本需要撤回 | 先定位上次正常部署和具体回归。在新修复分支仅撤销相关改动，复验正常内容、旧进度和学习流程。经用户确认重新发布。不要重置远端历史或顺带撤销其他人的工作 |
