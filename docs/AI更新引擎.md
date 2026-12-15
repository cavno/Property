# AI 更新引擎（Antigravity CLI）

一条命令让 AI 联网查资料，生成数据改动草稿；你看过差异、确认后才写入 `data/`。

```
npm run ai -- add-community 华润城润府 --zone 坂田片区
npm run ai -- add-zone 前海 --communities "前海天境花园,卓越前海壹号"
npm run ai -- update-prices                 # 全部楼盘
npm run ai -- update-prices 星河时代花园 天健天骄北庐
npm run ai -- update-schools                # 全部学区
npm run ai -- update-schools SHENZHONG_LG
```

## 一次性准备

1. 安装 Antigravity CLI（命令名 `agy`）：
   - macOS / Linux：`curl -fsSL https://antigravity.google/cli/install.sh | bash`
   - Windows PowerShell：`irm https://antigravity.google/cli/install.ps1 | iex`
2. 运行一次 `agy`，按提示用 Google 账号登录。
3. 允许 AI 联网查资料。无头模式下，需要审批的工具调用会被自动拒绝（命令仍然成功退出，但 AI 查不到东西）。在 `~/.gemini/antigravity-cli/settings.json` 的 `permissions.allow` 里放行网页搜索和网页读取工具；工具名以 `agy` 里 `/permissions` 显示的为准。
   也可以临时用 `--agy-args "--dangerously-skip-permissions"` 全部放行，但这会允许 AI 执行任意命令，不建议常用。
4. 可选：`agy models` 查看可用模型，用 `--model <名称>` 指定。

## 每次运行发生什么

1. **组装提示词**：按命令从 `ai/prompts/` 取模板，填入相关的现有数据（同片区示例楼盘、当前价格、学区列表等）、字段含义和来源要求。
2. **调用 AI**：`agy -p <提示词> --output-format json --json-schema <格式>`，要求 AI 只输出约定格式的“变更集”：改了哪些记录的哪些字段、每个数字的来源网址、拿不准的地方。
3. **校验**：
   - 每个命令只能改自己范围内的字段（例如“更新价格”改不了户型和学区），越权改动直接拒绝；
   - 新增记录必须字段齐全、取值合法；
   - 跨文件检查：楼盘指向的片区和学区必须存在、学区梯队一致、每个楼盘至少一套户号、最低价不高于最高价、得房率与面积吻合；
   - 价格、升学率等变动超过 30%，或改动没有给出来源，会列在“需要留意”里。
4. **看差异、确认**：终端里逐字段显示“旧值 → 新值”、来源和提醒，输入 `y` 才写入。被改动的记录会记下 `updatedAt` 和 `sources`，应用里会显示“更新于 … · 来源”。
5. 写入后运行 `npm run dev` 看效果，满意再 `git commit`。

每次运行的提示词、AI 原始输出、变更集和差异都保存在 `ai-runs/<时间>-<命令>/`（不进 git）。

## 常用选项

| 选项 | 作用 |
|---|---|
| `--dry-run` | 只看差异，不写入 |
| `--yes` | 不询问直接写入（适合定时任务，不建议手动用） |
| `--prompt-only` | 只生成提示词和格式文件，不调用 AI。可以贴到 Antigravity IDE 或任何 AI 里手动跑，把结果存成草稿目录下的 `changeset.json`，再 `apply` |
| `npm run ai -- apply <草稿目录>` | 重新校验并应用一个草稿（例如手动修正过 `changeset.json` 之后） |
| `--model <名称>` | 指定模型 |
| `--note "<说明>"` | 给 AI 的补充说明，如“只看三期”“重点看 4 房” |
| `AGY_BIN=<路径>` | `agy` 不在 PATH 里时指定路径 |

## 关于住建局平台的数据

提示词要求 AI 优先引用深圳市房地产信息平台（fdc.zjj.sz.gov.cn）的房源与成交信息。政府网站可能有验证码或访问限制，AI 查不到时会退回到挂牌平台，并在来源说明里注明“挂牌”。**价格类改动请重点看来源和“需要留意”**，样本少或只有挂牌价时，宁可不改。

## 改提示词

模板都在 `ai/prompts/`，纯文本，可以直接改：`_common.md` 是所有命令共用的规则，其余每个命令一个文件。`{{变量}}` 由程序填入。

## 开发

- `scripts/ai/engine.ts`：应用变更集、权限检查、差异（纯函数）
- `scripts/ai/commands.ts`：四个命令的改动范围与提示词组装
- `scripts/ai/agy.ts`：调用 `agy`
- `scripts/ai/cli.ts`：命令行入口
- `tests/ai.test.ts`：引擎测试（用模拟的 AI 输出，不需要联网）
