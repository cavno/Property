// 新版筛选/评分 与 V12 原版逐条对照
import { describe, expect, it } from "vitest";
import { data } from "../src/data";
import { FILTERS, MAX_PRICE, defaultFilters, filterCommunities, filterUnits, optionsFor, buildingKey, type Filters } from "../src/logic/filters";
import { defaultWeights, rankUnits, topPicks, type Weights } from "../src/logic/scoring";
import { runV12 } from "./v12-oracle";

function toV12(f: Filters, w: Weights) {
  const selects: Record<string, string[]> = {};
  for (const def of FILTERS) if (f.sel[def.key]?.length) selects[def.v12Id] = f.sel[def.key];
  return {
    selects,
    maxPrice: f.maxPrice,
    weights: { e: w.edu, q: w.quiet, m: w.commute, s: w.space, c: w.comm, a: w.asset },
  };
}

function compare(f: Filters, w: Weights) {
  const v12 = runV12(toV12(f, w));
  expect(filterCommunities(f, data).map((c) => c.id)).toEqual(v12.passingCommunities);
  expect(rankUnits(filterUnits(f, data), w).map((r) => ({ id: r.unit.id, score: r.score }))).toEqual(v12.units);
  expect(topPicks(f, w, data).map((r) => ({ id: r.unit.id, score: r.score }))).toEqual(v12.top4);
  return v12;
}

// 可复现的伪随机数
function rng(seed: number) {
  return () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
}

describe("与 V12 原版结果一致", () => {
  it("默认条件", () => {
    const v12 = compare(defaultFilters(), defaultWeights());
    expect(v12.units.length).toBeGreaterThan(0);
    expect(v12.top4).toHaveLength(4);
  });

  it("全部不限", () => {
    const v12 = compare({ sel: {}, maxPrice: MAX_PRICE.max }, defaultWeights());
    expect(v12.units).toHaveLength(data.units.length);
  });

  it("每个筛选项的每个选项单独生效", () => {
    for (const def of FILTERS) {
      const opts =
        def.key === "project" ? data.communities.map((c) => c.id)
        : def.key === "building" ? [...new Set(data.units.map(buildingKey))]
        : optionsFor(def, { sel: {}, maxPrice: MAX_PRICE.max }, data).map((o) => o.value);
      for (const v of opts) compare({ sel: { [def.key]: [v] }, maxPrice: MAX_PRICE.max }, defaultWeights());
    }
  });

  it("500 组随机多选组合 + 随机权重 + 随机预算", () => {
    const r = rng(42);
    const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)];
    for (let i = 0; i < 500; i++) {
      const sel: Record<string, string[]> = {};
      for (const def of FILTERS) {
        if (r() > 0.25) continue;
        const opts =
          def.key === "project" ? data.communities.map((c) => c.id)
          : def.key === "building" ? [...new Set(data.units.map(buildingKey))]
          : optionsFor(def, { sel: {}, maxPrice: MAX_PRICE.max }, data).map((o) => o.value);
        const n = 1 + Math.floor(r() * 2);
        sel[def.key] = [...new Set(Array.from({ length: n }, () => pick(opts)))];
      }
      const maxPrice = r() < 0.3 ? MAX_PRICE.min + Math.floor(r() * 128) * 10 : MAX_PRICE.max;
      const w = { edu: 5 + Math.floor(r() * 46), quiet: 5 + Math.floor(r() * 41), commute: 5 + Math.floor(r() * 41), space: 5 + Math.floor(r() * 36), comm: 5 + Math.floor(r() * 36), asset: 5 + Math.floor(r() * 36) };
      compare({ sel, maxPrice }, w);
    }
  });
});
