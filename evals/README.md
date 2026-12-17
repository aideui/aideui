# AideUI 页面生成评测

同样 20 道后台页面需求，比较编码助手在两种条件下写出的页面：

- **baseline**：Next.js 项目已装 `@aideui/core`，没有 AideUI 的 Skill、MCP、DESIGN.md。
- **forge**：在 baseline 上运行 `setup.sh --scope project --design`，并接入 AideUI MCP 服务器。

题目在 [`tasks.json`](tasks.json)，每题写一个 `app/<id>/page.tsx`。

## 离线检索回归

先运行 `pnpm docs:mcp`，再运行 `node evals/retrieval.mjs`。加 `--json` 可得到每次查询的前三项和每道需求未命中的组件组。该命令只读取本地索引，无需调用模型。

- [30 条中英文查询](retrieval-cases.json)在本轮调整前固定，分别计算首位、前三位和带角色标注的推荐结果。命中以目标 slug 完全相同为准，目标有多个时取其中任意一个。这组查询已公开，后续用作回归检查。
- [20 道页面需求](tasks.json)同时检查预期角色和推荐列表对组件组的覆盖。每组至少命中一个组件才算覆盖这道题。该指标只评价检索，页面生成还需单独运行和评分。

## 打分

每题六项，全部通过算合格：

| 项 | 判定 |
|---|---|
| page | 生成了 `app/<id>/page.tsx` |
| compiles | 该题目录及页面引用到的本地文件内没有 TypeScript 错误；出现无文件位置的全局错误（如配置错误）、tsc 失败但解析不到错误、或没有 tsc 都算不通过 |
| usesCore | 页面可达 JSX 中使用了至少一个 `@aideui/core` 组件 |
| noForeignUi | 没有引入其他 UI 或图标库 |
| checkClean | [`forge-check`](../public/aideui-check.mjs) 没有错误 |
| expectedComponents | 可达 JSX 中使用了题目要求的组件（每组任选其一） |

评分器通过 TypeScript AST 检查静态引用。从 `page.tsx` 的默认导出出发，只沿被引用的声明和本地 import（相对路径、`@/` 别名、barrel 再导出）追踪，统计以 JSX 标签出现的 core 组件，支持 `{ X as Y }`、`import * as UI` 后的 `<UI.X>` 和 `const Y = X`。只有 import（含 `import type`）、注释或字符串里出现、声明了没用到的组件、页面没有引用的孤立文件都不算。静态分析无法判断条件分支是否执行，也不能完整识别作用域遮蔽。结果里 `rendered` 是可达 JSX 中出现的 core 组件，`imported` 是可达代码里引用到的 core 名字。

视觉和交互不自动打分；每次发布时抽查截图。

## 运行

```bash
node evals/run.mjs --agent claude                    # 20 题 × 2 种条件
node evals/run.mjs --agent codex --tasks orders-list,login
node evals/run.mjs --report evals/results/<run>      # 重新生成 report.md
node evals/run.mjs --report evals/results/<run> --rescore   # 用当前 score.mjs 和 tasks.json 重新打分
```

- 依赖装在 `~/.cache/forge-evals/base`，每题的工作区放在 `evals/results/<run>/<条件>/<题目>/`，只提交 `results.json` 和 `report.md`。
- 机器上全局装过 aideui-skill 时，baseline 会读到它，脚本会拒绝运行；先移走全局 skill。
- 每题默认最长 15 分钟（`--timeout` 秒）。
- 用同一个 `--out` 重跑会跳过已完成的题；`setup.sh` 拉 GitHub 失败会自动重试。

## 结果

| 日期 | 编码助手 | core | baseline 合格率 | forge 合格率 | 耗时（baseline / forge） | 报告 |
|---|---|---|---|---|---|---|
| 2026-11-10 | Claude Code | 0.6.0 | 90% | 100% | 38 / 55 分钟 | [report.md](results/2026-11-10-claude/report.md) |

这次 baseline 已经很高，两者的差距主要在：forge 条件全部通过 `forge-check`，平均警告从 0.7 降到 0；calendar 用了整体日历组件而不是自己拼格子；app-shell 没有写死色值。forge 条件每题平均多花约 50 秒。

