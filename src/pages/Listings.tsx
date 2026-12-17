import { useState } from "react";
import { data } from "../data";
import { CommunityCard } from "../components/CommunityCard";
import { FilterBar, FilterSidebar } from "../components/Filters";
import { UnitCard } from "../components/UnitCard";
import { UnitTable } from "../components/UnitTable";
import { Empty, PageHeader, useIsDesktop } from "../components/ui";
import { filterUnits } from "../logic/filters";
import { rankUnits, type Ranked } from "../logic/scoring";
import { useApp } from "../state/AppState";

type View = "table" | "cards" | "communities";
type Sort = "score" | "price" | "commute" | "school";

const SORTS: Record<Sort, [string, (a: Ranked, b: Ranked) => number]> = {
  score: ["加权分", () => 0],
  price: ["总价从低到高", (a, b) => a.unit.minPrice - b.unit.minPrice],
  commute: ["通勤最短", (a, b) => comm(a).commuteMins - comm(b).commuteMins],
  school: ["普高率最高", (a, b) => school(b).publicHighRate - school(a).publicHighRate],
};
const comm = (r: Ranked) => data.communityById.get(r.unit.communityId)!;
const school = (r: Ranked) => data.schoolById.get(comm(r).schoolKey)!;

export default function Listings() {
  const { filters, weights } = useApp();
  const desktop = useIsDesktop();
  const [view, setView] = useState<View>(desktop ? "table" : "cards");
  const [sort, setSort] = useState<Sort>("score");
  const ranked = rankUnits(filterUnits(filters, data), weights);
  const sorted = sort === "score" ? ranked : [...ranked].sort(SORTS[sort][1]);
  const effectiveView: View = !desktop && view === "table" ? "cards" : view;

  // 按楼盘聚合：只列出至少有一套户号符合的楼盘，按其最高分排序
  const byCommunity = new Map<string, { matched: number; best: number }>();
  for (const r of ranked) {
    const e = byCommunity.get(r.unit.communityId);
    if (e) e.matched++;
    else byCommunity.set(r.unit.communityId, { matched: 1, best: r.score });
  }

  const views: [View, string][] = desktop
    ? [["table", "表格"], ["cards", "卡片"], ["communities", "按楼盘"]]
    : [["cards", "按户号"], ["communities", "按楼盘"]];
  const toggle = (
    <div className="flex rounded-full border border-line-2 bg-card p-0.5 text-xs">
      {views.map(([v, label]) => (
        <button key={v} onClick={() => setView(v)} className={`rounded-full px-3 py-1 lg:px-4 lg:py-1.5 ${effectiveView === v ? "bg-ink font-semibold text-paper" : "text-ink-2"}`}>
          {label}
        </button>
      ))}
    </div>
  );
  const sortSelect = effectiveView !== "communities" && (
    <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-full border border-line-2 bg-card px-3 py-1.5 text-xs text-ink">
      {Object.entries(SORTS).map(([k, [label]]) => (
        <option key={k} value={k}>
          排序：{label}
        </option>
      ))}
    </select>
  );

  const content =
    ranked.length === 0 ? (
      <Empty>没有符合条件的房源，试试放宽筛选。</Empty>
    ) : effectiveView === "table" ? (
      <UnitTable rows={sorted} />
    ) : (
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2 lg:gap-4">
        {effectiveView === "cards"
          ? sorted.map((r) => <UnitCard key={r.unit.id} unit={r.unit} score={r.score} rank={ranked.indexOf(r) + 1} />)
          : [...byCommunity].map(([id, e]) => <CommunityCard key={id} c={data.communityById.get(id)!} matched={e.matched} bestScore={e.best} />)}
      </div>
    );

  if (desktop) {
    return (
      <>
        <PageHeader eyebrow="Listings · 房源" title="全部房源" subtitle={`符合当前条件 ${ranked.length} 套户号，分布在 ${byCommunity.size} 个楼盘`} />
        <div className="grid grid-cols-[280px_minmax(0,1fr)] gap-8">
          <FilterSidebar />
          <div>
            <div className="mb-4 flex items-center justify-end gap-3">
              {sortSelect}
              {toggle}
            </div>
            {content}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="房源" right={toggle} />
      <FilterBar count={effectiveView === "communities" ? byCommunity.size : ranked.length} unitLabel={effectiveView === "communities" ? "个楼盘" : "套户号"} />
      {sortSelect && <div className="mt-2">{sortSelect}</div>}
      <div className="mt-3">{content}</div>
    </>
  );
}
