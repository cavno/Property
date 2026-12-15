// 全局状态（筛选、权重、对比篮）全部存在网址参数里：
// 刷新不丢，复制链接发给家人就能看到同样的结果。
import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import { data, defaultCompareIds } from "../data";
import { DEFAULT_SELECTION, FILTERS, MAX_PRICE, dynamicOptions, type Filters } from "../logic/filters";
import { WEIGHT_KEYS, defaultWeights, type Weights } from "../logic/scoring";

const SEP = "|";
const MAX_COMPARE = 5;

export function parseState(params: URLSearchParams) {
  const sel: Record<string, string[]> = {};
  for (const def of FILTERS) {
    const raw = params.get(def.key);
    if (raw === null) sel[def.key] = DEFAULT_SELECTION[def.key] ?? [];
    else sel[def.key] = raw === "" ? [] : raw.split(SEP);
  }
  const max = Number(params.get("max"));
  const filters: Filters = { sel, maxPrice: max >= MAX_PRICE.min && max <= MAX_PRICE.max ? max : MAX_PRICE.max };

  const weights = defaultWeights();
  const w = params.get("w")?.split(".").map(Number);
  if (w && w.length === WEIGHT_KEYS.length && w.every((x) => Number.isFinite(x) && x >= 0)) {
    WEIGHT_KEYS.forEach((k, i) => (weights[k] = w[i]));
  }

  const c = params.get("c");
  const compare = (c ? c.split(",") : []).filter((id) => data.unitById.has(id));
  return { filters, weights, compare };
}

export function writeState(params: URLSearchParams, s: { filters: Filters; weights: Weights; compare: string[] }) {
  const p = new URLSearchParams(params);
  for (const def of FILTERS) {
    const v = s.filters.sel[def.key] ?? [];
    const dflt = DEFAULT_SELECTION[def.key] ?? [];
    if (v.join(SEP) === dflt.join(SEP)) p.delete(def.key);
    else p.set(def.key, v.join(SEP));
  }
  if (s.filters.maxPrice >= MAX_PRICE.max) p.delete("max");
  else p.set("max", String(s.filters.maxPrice));
  const dw = defaultWeights();
  if (WEIGHT_KEYS.every((k) => s.weights[k] === dw[k])) p.delete("w");
  else p.set("w", WEIGHT_KEYS.map((k) => s.weights[k]).join("."));
  if (s.compare.length === 0) p.delete("c");
  else p.set("c", s.compare.join(","));
  return p;
}

/** 楼盘/楼栋的选择要随其它条件收窄（与 V12 一致：失效的选项自动去掉） */
function pruneDynamic(f: Filters): Filters {
  let next = f;
  for (const key of ["project", "building"]) {
    const valid = new Set(dynamicOptions(key, next, data).map((o) => o.value));
    const cur = next.sel[key] ?? [];
    const kept = cur.filter((v) => valid.has(v));
    if (kept.length !== cur.length) next = { ...next, sel: { ...next.sel, [key]: kept } };
  }
  return next;
}

interface AppState {
  filters: Filters;
  weights: Weights;
  compare: string[];
  setFilter: (key: string, values: string[]) => void;
  setMaxPrice: (v: number) => void;
  resetFilters: () => void;
  setWeight: (key: keyof Weights, v: number) => void;
  resetWeights: () => void;
  toggleCompare: (id: string) => void;
  clearCompare: () => void;
  loadExampleCompare: () => void;
  /** 当前状态的查询串，用于站内链接保留状态 */
  search: string;
  compareFull: boolean;
}

const Ctx = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [params, setParams] = useSearchParams();
  const state = useMemo(() => parseState(params), [params]);

  const update = useCallback(
    (fn: (s: ReturnType<typeof parseState>) => ReturnType<typeof parseState>) =>
      setParams((prev) => writeState(prev, fn(parseState(prev))), { replace: true }),
    [setParams],
  );

  const value = useMemo<AppState>(
    () => ({
      ...state,
      setFilter: (key, values) => update((s) => ({ ...s, filters: pruneDynamic({ ...s.filters, sel: { ...s.filters.sel, [key]: values } }) })),
      setMaxPrice: (v) => update((s) => ({ ...s, filters: { ...s.filters, maxPrice: v } })),
      resetFilters: () => update((s) => ({ ...s, filters: { sel: { ...DEFAULT_SELECTION }, maxPrice: MAX_PRICE.max } })),
      setWeight: (key, v) => update((s) => ({ ...s, weights: { ...s.weights, [key]: v } })),
      resetWeights: () => update((s) => ({ ...s, weights: defaultWeights() })),
      toggleCompare: (id) =>
        update((s) => ({
          ...s,
          compare: s.compare.includes(id) ? s.compare.filter((x) => x !== id) : s.compare.length >= MAX_COMPARE ? s.compare : [...s.compare, id],
        })),
      clearCompare: () => update((s) => ({ ...s, compare: [] })),
      loadExampleCompare: () => update((s) => ({ ...s, compare: [...defaultCompareIds] })),
      search: params.toString() ? `?${params.toString()}` : "",
      compareFull: state.compare.length >= MAX_COMPARE,
    }),
    [state, update, params],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp 必须在 AppStateProvider 内使用");
  return v;
}
