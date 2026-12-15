# 深圳置业决策系统

多片区 × 学区梯队 × 户号多选联动的购房决策工具，由 V12 单页 HTML 重构而来。

- `legacy/V12.html`：原版单页，仅作存档和结果对照。
- `data/`：全部数据（片区、学区、楼盘、户号、百科、配置），唯一数据源。
- `src/data/schema.ts`：数据模型与校验规则。
- `docs/信息架构.md`：数据拆分说明与新页面结构。

```bash
npm install
npm run validate      # 校验 data/*.json
npm run extract:v12   # 从 legacy/V12.html 重新抽取数据（会覆盖 data/）
```
