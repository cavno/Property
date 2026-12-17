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
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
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
      <div className="mt-1.5 text-xs text-ink-2">
        符合条件 <b className="text-ink">{count}</b> {unitLabel}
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

/** 预算上限 + 全部分组筛选项。手机抽屉与电脑侧栏共用 */
function FilterGroups({ idPrefix, collapsible }: { idPrefix: string; collapsible?: boolean }) {
  const { filters, setFilter, setMaxPrice } = useApp();
  return (
    <>
      {GROUPS.map((g) => {
        const defs = FILTERS.filter((f) => f.group === g);
        const active = defs.filter((d) => (filters.sel[d.key] ?? []).length > 0).length;
        const body = (
          <>
            {g === "common" && (
              <div className="py-2" id={`${idPrefix}-max`}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-medium">预算上限</span>
                  <span className="font-semibold text-coral-deep">{filters.maxPrice >= MAX_PRICE.max ? "不限" : `≤ ${filters.maxPrice} 万`}</span>
                </div>
                <input
                  type="range"
                  min={MAX_PRICE.min}
                  max={MAX_PRICE.max}
                  step={MAX_PRICE.step}
                  value={filters.maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full accent-coral"
                />
              </div>
            )}
            {defs.map((def) => (
              <FilterField key={def.key} id={`${idPrefix}-${def.key}`} def={def} values={filters.sel[def.key] ?? []} onChange={(v) => setFilter(def.key, v)} />
            ))}
          </>
        );
        if (!collapsible)
          return (
            <section key={g}>
              <h3 className="eyebrow sticky top-0 z-10 bg-card pb-1 pt-4">{GROUP_LABELS[g]}</h3>
              {body}
            </section>
          );
        return (
          <details key={g} open={g === "common"} className="group border-t border-line first:border-t-0">
            <summary className="flex cursor-pointer list-none items-center justify-between py-3">
              <span className="eyebrow">{GROUP_LABELS[g]}</span>
              <span className="flex items-center gap-2 text-xs text-ink-3">
                {active > 0 && <span className="rounded-full bg-coral px-1.5 font-semibold leading-4 text-white">{active}</span>}
                <span className="transition group-open:rotate-90">›</span>
              </span>
            </summary>
            <div className="pb-3">{body}</div>
          </details>
        );
      })}
    </>
  );
}

/** 手机：底部抽屉 */
export function FilterSheet({ focus, onClose }: { focus: string; onClose: () => void }) {
  const { filters, resetFilters } = useApp();
  const count = filterUnits(filters, data).length;

  useEffect(() => {
    if (focus !== "all") document.getElementById(`m-${focus}`)?.scrollIntoView({ block: "start" });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [focus, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end" role="dialog" aria-modal>
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div className="relative flex max-h-[88vh] w-full flex-col rounded-t-[var(--radius-l)] bg-card">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="font-serif text-base font-semibold">筛选条件</h2>
          <button onClick={resetFilters} className="text-xs text-ink-2 hover:text-coral-deep">
            恢复默认
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-4">
          <FilterGroups idPrefix="m" />
        </div>
        <div className="pb-safe border-t border-line px-5 py-3">
          <button onClick={onClose} className="w-full rounded-full bg-ink py-3 text-sm font-semibold text-paper">
            查看 {count} 套户号
          </button>
        </div>
      </div>
    </div>
  );
}

/** 电脑：常驻左侧的筛选栏，改动即时生效 */
export function FilterSidebar() {
  const { filters, resetFilters } = useApp();
  const count = filterUnits(filters, data).length;
  const n = activeCount(filters);
  return (
    <aside className="sticky top-[92px] flex max-h-[calc(100vh-116px)] flex-col rounded-[var(--radius-l)] border border-line bg-card">
      <div className="flex items-baseline justify-between border-b border-line px-5 py-4">
        <div>
          <div className="font-serif text-lg font-semibold">筛选条件</div>
          <div className="mt-0.5 text-xs text-ink-2">
            符合 <b className="text-ink">{count}</b> 套户号{n > 0 && ` · ${n} 项条件`}
          </div>
        </div>
        <button onClick={resetFilters} className="text-xs text-ink-2 hover:text-coral-deep">
          恢复默认
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-5">
        <FilterGroups idPrefix="d" collapsible />
      </div>
    </aside>
  );
}

function FilterField({ id, def, values, onChange }: { id: string; def: FilterDef; values: string[]; onChange: (v: string[]) => void }) {
  const { filters } = useApp();
  const opts = optionsFor(def, filters, data);
  const toggle = (v: string) => onChange(values.includes(v) ? values.filter((x) => x !== v) : [...values, v]);
  return (
    <div id={id} className="scroll-mt-10 py-2">
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <span className="font-medium">{def.label}</span>
        {values.length > 0 && (
          <button onClick={() => onChange([])} className="text-[11px] text-ink-3 hover:text-coral-deep">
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
