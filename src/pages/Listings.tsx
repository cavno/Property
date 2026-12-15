import { useState } from "react";
import { data } from "../data";
import { CommunityCard } from "../components/CommunityCard";
import { FilterBar } from "../components/Filters";
import { UnitCard } from "../components/UnitCard";
import { Empty, PageHeader } from "../components/ui";
import { filterUnits } from "../logic/filters";
import { rankUnits } from "../logic/scoring";
import { useApp } from "../state/AppState";

export default function Listings() {
  const { filters, weights } = useApp();
  const [view, setView] = useState<"units" | "communities">("units");
  const ranked = rankUnits(filterUnits(filters, data), weights);

  // 按楼盘聚合：只列出至少有一套户号符合的楼盘，按其最高分排序
  const byCommunity = new Map<string, { matched: number; best: number }>();
  for (const r of ranked) {
    const e = byCommunity.get(r.unit.communityId);
    if (e) e.matched++;
    else byCommunity.set(r.unit.communityId, { matched: 1, best: r.score });
  }

  return (
    <>
      <PageHeader
        title="房源"
        right={
          <div className="flex shrink-0 rounded-lg bg-slate-200 p-0.5 text-xs">
            {(["units", "communities"] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} className={`rounded-md px-2.5 py-1 ${view === v ? "bg-white font-semibold shadow-sm" : "text-slate-600"}`}>
                {v === "units" ? "按户号" : "按楼盘"}
              </button>
            ))}
          </div>
        }
      />
      <FilterBar count={view === "units" ? ranked.length : byCommunity.size} unitLabel={view === "units" ? "套户号" : "个楼盘"} />
      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
        {ranked.length === 0 && <Empty>没有符合条件的房源，试试放宽筛选。</Empty>}
        {view === "units"
          ? ranked.map((r, i) => <UnitCard key={r.unit.id} unit={r.unit} score={r.score} rank={i + 1} />)
          : [...byCommunity].map(([id, e]) => <CommunityCard key={id} c={data.communityById.get(id)!} matched={e.matched} bestScore={e.best} />)}
      </div>
    </>
  );
}
