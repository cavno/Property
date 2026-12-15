import { useEffect, useState } from "react";
import { data } from "../data";
import { FILTERS, GROUP_LABELS, MAX_PRICE, activeCount, filterUnits, optionsFor, type FilterDef, type FilterGroup } from "../logic/filters";
import { useApp } from "../state/AppState";
import { Chip } from "./ui";

/** 列表页顶部：常用条件一排 + “筛选”按钮 */
export function FilterBar({ count, unitLabel = "套" }: { count: number; unitLabel?: string }) {
  const { filters } = useApp();
  const [open, setOpen] = useState<string | null>(null);
  const n = activeCount(filters);
  const common = FILTERS.filter((f) => f.group === "common");
  return (
    <>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        <Chip active={n > 0} onClick={() => setOpen("all")}>
          ⚙︎ 筛选{n > 0 ? ` · ${n}` : ""}
        </Chip>
        {common.map((def) => {
          const v = filters.sel[def.key] ?? [];
          const label = v.length === 0 ? def.label : v.length === 1 ? shortLabel(def, v[0]) : `${def.label}·${v.length}`;
          return (
            <Chip key={def.key} active={v.length > 0} onClick={() => setOpen(def.key)}>
              {label} ▾
            </Chip>
          );
        })}
      </div>
      <div className="mt-1.5 text-xs text-slate-500">
        符合条件 <b className="text-slate-800">{count}</b> {unitLabel}
        {filters.maxPrice < MAX_PRICE.max && <span> · 预算 ≤ {filters.maxPrice} 万</span>}
      </div>
      {open && <FilterSheet focus={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function shortLabel(def: FilterDef, value: string) {
  const o = optionsFor(def, { sel: {}, maxPrice: MAX_PRICE.max }, data).find((x) => x.value === value);
  const text = (o?.label ?? value).replace(/^[^\p{L}\p{N}≤≥]+/u, "").replace(/\s*\(.*$/, "").replace(/^仅看\s*/, "");
  return text.length > 9 ? text.slice(0, 9) + "…" : text;
}

const GROUPS: FilterGroup[] = ["common", "school", "community", "unit"];

/** 全部筛选条件：手机为底部抽屉，电脑为右侧抽屉 */
export function FilterSheet({ focus, onClose }: { focus: string; onClose: () => void }) {
  const { filters, setFilter, setMaxPrice, resetFilters } = useApp();
  const count = filterUnits(filters, data).length;

  useEffect(() => {
    if (focus !== "all") document.getElementById(`f-${focus}`)?.scrollIntoView({ block: "start" });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [focus, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end" role="dialog" aria-modal>
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} />
      <div className="relative flex max-h-[88vh] w-full flex-col rounded-t-3xl bg-white md:max-h-none md:w-[440px] md:rounded-none">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h2 className="text-base font-bold">筛选条件</h2>
          <button onClick={resetFilters} className="text-xs text-slate-500 hover:text-indigo-600">
            恢复默认
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-4">
          {GROUPS.map((g) => (
            <section key={g}>
              <h3 className="sticky top-0 z-10 bg-white pb-1 pt-4 text-xs font-bold tracking-wide text-indigo-600">{GROUP_LABELS[g]}</h3>
              {g === "common" && (
                <div className="py-2" id="f-max">
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-medium">预算上限</span>
                    <span className="text-rose-600">{filters.maxPrice >= MAX_PRICE.max ? "不限" : `≤ ${filters.maxPrice} 万`}</span>
                  </div>
                  <input
                    type="range"
                    min={MAX_PRICE.min}
                    max={MAX_PRICE.max}
                    step={MAX_PRICE.step}
                    value={filters.maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              )}
              {FILTERS.filter((f) => f.group === g).map((def) => (
                <FilterField key={def.key} def={def} values={filters.sel[def.key] ?? []} onChange={(v) => setFilter(def.key, v)} />
              ))}
            </section>
          ))}
        </div>
        <div className="pb-safe border-t border-slate-100 px-5 py-3">
          <button onClick={onClose} className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white">
            查看 {count} 套户号
          </button>
        </div>
      </div>
    </div>
  );
}

function FilterField({ def, values, onChange }: { def: FilterDef; values: string[]; onChange: (v: string[]) => void }) {
  const { filters } = useApp();
  const opts = optionsFor(def, filters, data);
  const toggle = (v: string) => onChange(values.includes(v) ? values.filter((x) => x !== v) : [...values, v]);
  return (
    <div id={`f-${def.key}`} className="scroll-mt-10 py-2">
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <span className="font-medium">{def.label}</span>
        {values.length > 0 && (
          <button onClick={() => onChange([])} className="text-[11px] text-slate-400 hover:text-indigo-600">
            不限
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Chip active={values.length === 0} onClick={() => onChange([])}>
          不限
        </Chip>
        {opts.map((o) => (
          <Chip key={o.value} active={values.includes(o.value)} onClick={() => toggle(o.value)}>
            {o.label}
          </Chip>
        ))}
      </div>
    </div>
  );
}

