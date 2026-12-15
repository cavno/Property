// 六维加权评分：从 V12 的 getWeights / calcWeightedScore 原样移植。
import type { Data, Unit, WeightKey } from "../data";
import { weightConfig } from "../data";
import { filterUnits, type Filters } from "./filters";

export const WEIGHT_KEYS: WeightKey[] = ["edu", "quiet", "commute", "space", "comm", "asset"];
export type Weights = Record<WeightKey, number>; // 原始滑杆值（百分比点数）

export function defaultWeights(): Weights {
  return Object.fromEntries(weightConfig.map((w) => [w.key, w.default])) as Weights;
}

/** 归一化为占比；与 V12 一致：总和为 0 时按 100 计 */
export function normalize(w: Weights): Weights {
  const total = WEIGHT_KEYS.reduce((s, k) => s + w[k], 0) || 100;
  return Object.fromEntries(WEIGHT_KEYS.map((k) => [k, w[k] / total])) as Weights;
}

export function scoreUnit(u: Unit, w: Weights): number {
  const n = normalize(w);
  const raw = WEIGHT_KEYS.reduce((s, k) => s + u.scores[k] * n[k], 0);
  return Math.round(raw * 10) / 10;
}

export interface Ranked {
  unit: Unit;
  score: number;
}

/** 按加权分从高到低；同分保持数据原有顺序（与 V12 的稳定排序一致） */
export function rankUnits(units: Unit[], w: Weights): Ranked[] {
  return units.map((unit) => ({ unit, score: scoreUnit(unit, w) })).sort((a, b) => b.score - a.score);
}

/** 首页严选：V12 的 TOP 榜会额外排除直面主干道的户号 */
export function topPicks(f: Filters, w: Weights, d: Data, n = 4): Ranked[] {
  return rankUnits(filterUnits(f, d, { excludeMainRoad: true }), w).slice(0, n);
}
