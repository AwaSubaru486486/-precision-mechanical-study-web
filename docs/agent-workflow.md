# 从接手到交接

本页适用于新会话、换模型和多人分工。回到 [README](../README.md) 看产品入口，回到 [AGENTS.md](../AGENTS.md) 看项目约定。命令使用 Bash，从本仓库根目录运行。先确认用户要改的版本和本次交付边界。

## 找到正确的代码

仓库名以连字符开头。新机器可以显式检出 `main` 并给本地目录起正常名称。已有仓库直接跳过此步。

```sh
git clone --branch main https://github.com/AwaSubaru486486/-precision-mechanical-study-web.git precision-mechanical-study-web
cd precision-mechanical-study-web
```

在已有工作区先定位对应仓库，不要在包含多个项目的父目录直接提交。检查远端时不要把包含凭据的输出贴到聊天或文档。

```sh
git rev-parse --show-toplevel
git status --short --branch
git worktree list
git ls-remote --symref origin HEAD refs/heads/main
git fetch origin
git log -1 --oneline origin/main
git log -1 --oneline HEAD
```

确认远端所属为 `AwaSubaru486486/-precision-mechanical-study-web`。`origin/HEAD` 指向的是克隆默认分支，发布步骤见[验证与发布手册](verification-release.md)。部署分支由 [Actions](../.github/workflows/check-content.yml) 决定。两者可能不同。发现当前目录缺少 V4 说明时，用 `git show origin/main:AGENTS.md` 核实。不要在内容管线的早期分支上重新搭站。

### 新任务

下面以核对某节受力图为例。换成当前任务的短名称，确保分支和路径未被占用。工作树放在主检出目录之外，各自维护依赖、构建输出和测试结果。

```sh
task=beam-diagram-review
branch="codex/$task"
tree="../worktrees/$task"
git worktree add --no-track -b "$branch" "$tree" origin/main
cd "$tree"
git status --short --branch
npm ci
```

`--no-track` 避免新分支意外跟踪 `main`。如果从另一棵工作树开始，先按实际目录选择仓库外的空路径。开发中不要删除或切换别人的工作树。

### 继续中断的任务

1. 查交接中的分支和完整提交号。先看 `git worktree list`，已有工作树就回到原处。检查 `git status`、`git diff` 和 `git diff --cached`，分清已提交、已暂存和未暂存工作。
2. 没有工作树时，已有本地分支用 `git worktree add <新路径> <任务分支>`。只在远端存在时用 `git worktree add --track -b <任务分支> <新路径> origin/<任务分支>`。尖括号代表要替换的参数。
3. 用 `git merge-base --is-ancestor <交接提交> HEAD` 验证基线，退出码 0 表示包含交接点。用 `git log --oneline origin/main..HEAD` 看未发布提交。远端有更新时先比较两侧改动，再在工作分支整合和复测。
4. 重新执行与上次失败相关的最小检查，保留用户已验证的行为。若有未归属的改动，保留现场，在独立工作树完成互不依赖的部分。

## 分工与换模型

先列明任务涉及的章节、题号、入口、复现步骤、预期结果和要保护的旧行为。每批一至两章。多个 Agent 并行时按文件所有权分工，指定一位集成人维护共享目录、字段约定及最终合并顺序。每个角色可以由同一位 Agent 在不同阶段承担。

| 阶段 | 负责内容 | 可以交接的证据 |
| --- | --- | --- |
| 资料与教学 · Sol / 超高 | 只读核对本课程资料，列覆盖差异，确定重点、先修关系、例题和自测 | 教材版次、页码、已核实内容、资料缺口、需核对的标注或推导 |
| 构建时内容处理 · Sol / 超高 | 维护课程源文件、字段、生成器和样例，验证题目归属、配图与公式 | 源文件差异、输出结构、稳定 ID、回退方式、测试结果和分支提交 |
| 阅读与互动 · Astra / 高 | 设计原理图、预测、实验、转场和无障碍操作，先用合成样例测试 | 实际页面、边界值、交互结果、桌面与触屏证据 |
| 联调与复核 · Astra / 高 | 集成真实数据，先查目录与章节对应，再走学习和复习流程 | 入口、错误重试、进度恢复、复现及复测结果，尚存风险 |
| 发布 | 由集成人核对本次改动，验证通过后默认推送主线并跟进部署 | 线上地址、部署记录、实际资源与访问验证 |

- **换模型时**，先把内容阶段的成果提交并推到开发分支。告诉用户「内容校验已完成。下一步是前端联调，请切换到 Astra / 高，切换后发『继续联调』」。附下面的交接记录。不要假定模型已经切换，也不要让用户代为整理文件或审查每次提交。
- **并行时**，分支从同一个已确认提交派生。只有集成人调整 `content/course.json` 的最终顺序和共享入口。若改动互相依赖，在交接里写清依赖提交，先在集成分支按依赖顺序合入再跑全套。多工作树并行跑 Playwright 会争用 4176、4177 端口，同机完整回归错峰运行。
- **意见冲突时**，区分资料缺口、实现缺陷和产品选择。标明哪个文件的哪一页无法确认。发现实现错误应自行修复，涉及改变题意、公开授权边界或发布范围时把影响说明给站点所有者。

## 每一项改动如何同步

一项改动应能单独说明验收方法。例如修正一道题的载荷方向时，同步修正涉及的图、解析和断言。无关的字体或转场改动另交。下例的文件名和提交说明仅演示文档维护，运行时换成本次实际改动。

```sh
git status --short --branch
git diff --check
git add -- docs/agent-workflow.md
git diff --cached --check
git diff --cached --stat
git diff --cached
```

确认工作分支、改动范围、隐私边界和验证结果后再执行下一组。分支不符合预期时停止这一组命令，查清当前检出位置。

```sh
branch=$(git branch --show-current)
case "$branch" in
  codex/*)
    git commit -m "补充中断任务的恢复与交接步骤" &&
    git push --set-upstream origin "HEAD:refs/heads/$branch" &&
    git rev-parse HEAD &&
    git ls-remote origin "refs/heads/$branch"
    ;;
  *) echo "请先核对任务分支，未提交或推送" ;;
esac
```

比较最后两个提交号。推送被拒时先检查远端新增提交、仓库访问权限与实际报错，保留本地提交。不要用强推解决冲突。推送成功、检查通过、正式发布是三个独立状态。

## 交接模板

将以下条目填在任务回复或团队已有的交接位置。私有资料位置和未公开的逐页底稿只留在受控工作区。可公开的核对摘要可参照[绪论与第一章](introduction-statics-review.md)。

```text
任务与范围       用户原意、章节与题号、工作边界
代码位置         仓库、分支、完整 SHA、依赖提交、是否已推送
来源与缺口       教材版次和印刷页、课件核对范围、仍需确认的页或条件
数据与页面       稳定 ID、涉及的字段和路径、示例入口、旧记录兼容性
验收证据         实际执行的命令、结果、终端尺寸、失败原因和复测结果
发布状态         开发分支 / 已合入 / 已部署 / 已在线核验，分别写明
下一步           首个可执行动作、负责角色、建议模型及强度
```

一条可直接交给下一位 Agent 的指令示例

> 先读 AGENTS.md 和本次交接。检出交接分支并核对 SHA，从习题 1-9 的直达页复现，检查题干、标注和解答是否一致。保留题号、路径和旧记录，改动逐项验证并推工作分支。修复完成且验证通过后按本站默认流程上线，回传已实测的公开链接。
