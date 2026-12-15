# 深圳置业决策系统

多片区 × 学区梯队 × 户号多选联动的购房决策工具，由 V12 单页 HTML 重构而来。React + TypeScript，手机优先，可“添加到主屏幕”当 App 使用（PWA，离线可看）。

## 页面

| 标签 | 内容 |
|---|---|
| 推荐 | 六维家庭权重 + 加权严选 TOP（排除直面主干道户号） |
| 房源 | 全部户号按加权分排序，或按楼盘聚合；楼盘详情含社区、学区、配套与全部户号 |
| 片区 | 5 片区天花板、要点、抗跌排行 |
| 学区 | 10 学区升学率、三年趋势、对口楼盘 |
| 对比 | 最多 5 套户号横向对比，自动标出每项最优 |

筛选、权重、对比篮都保存在网址里，复制链接发给家人即可看到同样的结果。

## 开发

```bash
npm install
npm run dev           # 本地预览 http://localhost:5173
npm test              # 数据校验 + 与 V12 原版逐条对照
npm run build         # 校验数据、类型检查、打包到 dist/
npm run validate      # 只校验 data/*.json
```

## 用 AI 更新数据

```bash
npm run ai -- add-community <楼盘名> --zone <片区>
npm run ai -- add-zone <片区名>
npm run ai -- update-prices [楼盘名 ...]
npm run ai -- update-schools [学区id ...]
```

AI（Antigravity CLI）联网查资料后生成改动草稿，校验通过、你确认后才写入。安装与使用详见 [docs/AI更新引擎.md](docs/AI更新引擎.md)。

## 目录

- `data/`：全部数据，唯一数据源。改数据后跑 `npm run validate`。
- `src/data/schema.ts`：数据模型与校验规则。
- `src/logic/`：筛选与评分（纯函数，从 V12 原样移植）。
- `src/state/AppState.tsx`：网址参数 ↔ 应用状态。
- `src/pages/`、`src/components/`：界面。
- `scripts/ai/`、`ai/prompts/`：AI 更新引擎与提示词模板。
- `tests/parity.test.ts`：直接运行 `legacy/V12.html` 里的原版函数，与新版在默认条件、每个选项、500 组随机组合下逐条比对。
- `legacy/V12.html`：原版单页存档。
- `docs/信息架构.md`：数据拆分与页面结构设计。
