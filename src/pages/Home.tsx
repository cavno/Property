import { useState } from "react";
import { data, dataUpdatedAt } from "../data";
import { FilterBar } from "../components/Filters";
import { UnitCard } from "../components/UnitCard";
import { WeightPanel } from "../components/WeightPanel";
import { Empty, PageHeader, SLink, SectionTitle } from "../components/ui";
import { filterUnits } from "../logic/filters";
import { topPicks } from "../logic/scoring";
import { useApp } from "../state/AppState";

export default function Home() {
  const { filters, weights } = useApp();
  const [n, setN] = useState(4);
  const picks = topPicks(filters, weights, data, n);
  const total = filterUnits(filters, data).length;
  return (
    <>
      <PageHeader
        title="深圳置业决策"
        subtitle={`${data.zones.length} 片区 · ${data.schools.length} 学区 · ${data.communities.length} 楼盘 · ${data.units.length} 户号 · 数据更新于 ${dataUpdatedAt}`}
        right={
          <SLink to="/glossary" className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs text-slate-600 ring-1 ring-slate-200">
            📖 看房百科
          </SLink>
        }
      />
      <WeightPanel />
      <div className="mt-3">
        <FilterBar count={total} />
      </div>
      <SectionTitle right={<span className="text-[11px] text-slate-400">已排除直面主干道户号</span>}>🏆 加权严选</SectionTitle>
      {picks.length === 0 ? (
        <Empty>当前条件下没有匹配的户号，试试放宽筛选或提高预算。</Empty>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {picks.map((p, i) => (
            <UnitCard key={p.unit.id} unit={p.unit} score={p.score} rank={i + 1} />
          ))}
        </div>
      )}
      <div className="mt-3 flex gap-2">
        {picks.length === n && (
          <button onClick={() => setN(n + 4)} className="flex-1 rounded-xl bg-white py-2.5 text-sm text-indigo-700 ring-1 ring-slate-200">
            再看 4 套
          </button>
        )}
        <SLink to="/listings" className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-center text-sm font-semibold text-white">
          看全部 {total} 套户号
        </SLink>
      </div>
    </>
  );
}
