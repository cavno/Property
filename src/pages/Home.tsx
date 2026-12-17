import { useState } from "react";
import { data, dataUpdatedAt } from "../data";
import { FilterBar, FilterSidebar } from "../components/Filters";
import { UnitCard } from "../components/UnitCard";
import { WeightPanel } from "../components/WeightPanel";
import { Empty, PageHeader, SLink, SectionTitle, btnGhost, btnPrimary, useIsDesktop } from "../components/ui";
import { filterUnits } from "../logic/filters";
import { topPicks } from "../logic/scoring";
import { useApp } from "../state/AppState";

export default function Home() {
  const { filters, weights } = useApp();
  const desktop = useIsDesktop();
  const [n, setN] = useState(desktop ? 6 : 4);
  const step = desktop ? 6 : 4;
  const picks = topPicks(filters, weights, data, n);
  const total = filterUnits(filters, data).length;
  const stats = `${data.zones.length} 片区 · ${data.schools.length} 学区 · ${data.communities.length} 楼盘 · ${data.units.length} 户号 · 数据更新于 ${dataUpdatedAt}`;

  const pickList =
    picks.length === 0 ? (
      <Empty>当前条件下没有匹配的户号，试试放宽筛选或提高预算。</Empty>
    ) : (
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2 lg:gap-4">
        {picks.map((p, i) => (
          <UnitCard key={p.unit.id} unit={p.unit} score={p.score} rank={i + 1} />
        ))}
      </div>
    );
  const actions = (
    <div className="mt-4 flex gap-2 lg:gap-3">
      {picks.length === n && (
        <button onClick={() => setN(n + step)} className={`${btnGhost} flex-1 lg:flex-none`}>
          再看 {step} 套
        </button>
      )}
      <SLink to="/listings" className={`${btnPrimary} flex-1 lg:flex-none`}>
        看全部 {total} 套户号
      </SLink>
    </div>
  );

  if (desktop) {
    return (
      <>
        <PageHeader eyebrow="Decision · 加权严选" title="按你家的权重，挑出最合适的房子" subtitle={stats} />
        <div className="grid grid-cols-[300px_minmax(0,1fr)] gap-8">
          <div className="space-y-4">
            <WeightPanel defaultOpen />
            <FilterSidebar />
          </div>
          <div>
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="font-serif text-2xl font-semibold">严选 TOP {picks.length}</h2>
              <span className="text-xs text-ink-3">已排除直面主干道的户号 · 调整左侧权重和条件即时重排</span>
            </div>
            {pickList}
            {actions}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="深圳置业决策"
        subtitle={stats}
        right={
          <SLink to="/glossary" className="rounded-full border border-line-2 bg-card px-3 py-1 text-xs text-ink-2">
            看房百科
          </SLink>
        }
      />
      <WeightPanel />
      <div className="mt-3">
        <FilterBar count={total} />
      </div>
      <SectionTitle right={<span className="text-[11px] text-ink-3">已排除直面主干道户号</span>}>加权严选</SectionTitle>
      {pickList}
      {actions}
    </>
  );
}
