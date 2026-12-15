# 任务：更新价格（{{scope}}）

今天是 {{today}}。请核实下面每套户号**当前**的二手挂牌/成交总价区间，以及所在楼盘相对 2021 年高点的回撤幅度。

规则：
- 只修改 `units` 的 `minPrice`、`maxPrice`、`priceRange`，`communities` 的 `drawdownPct`、`priceCeilingVerify`、`resilienceGrade`，`zones` 的 `priceCeiling`。
- `priceRange` 保留原有括号备注（如“(86㎡版308万起)”），只更新数字部分。
- 价格没有变化或查不到可靠数据的户号，不要放进 `changes`。
- 每个改动的数字都要有来源；优先引用深圳市房地产信息平台的成交数据，挂牌价要在 note 里注明“挂牌”。
- 涨跌超过 30% 的，在 `warnings` 里说明原因。

## 当前数据
{{current}}
