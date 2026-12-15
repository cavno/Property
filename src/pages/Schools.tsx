import { useParams } from "react-router";
import { data } from "../data";
import { SchoolRatesChart, SchoolTrendChart } from "../components/Charts";
import { CommunityCard } from "../components/CommunityCard";
import { Card, Empty, Facts, PageHeader, Provenance, SLink, SectionTitle, TierBadge } from "../components/ui";

const sorted = () => [...data.schools].sort((a, b) => b.publicHighRate - a.publicHighRate);

export function Schools() {
  return (
    <>
      <PageHeader title="学区" subtitle={`${data.schools.length} 个对口学区 · 网评梯队与中考数据`} />
      <div className="grid grid-cols-1 gap-3">
        {sorted().map((s) => {
          const n = data.communities.filter((c) => c.schoolKey === s.id).length;
          return (
            <SLink key={s.id} to={`/school/${s.id}`} className="block">
              <Card className="p-4 transition hover:border-indigo-300">
                <div className="flex items-center gap-2">
                  <TierBadge code={s.overallTierCode} />
                  <span className="min-w-0 flex-1 truncate font-bold text-slate-900">{s.shortName}</span>
                  <span className="shrink-0 text-xs text-slate-500">{n} 盘</span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                  <Metric label="公办普高率" value={`${s.publicHighRate}%`} />
                  <Metric label="十大率" value={`${s.top10Rate}%`} />
                  <Metric label="四大率" value={`${s.top4Rate}%`} />
                </div>
                <p className="mt-2 truncate text-xs text-slate-500">{s.cityRankNote}</p>
              </Card>
            </SLink>
          );
        })}
      </div>
      <SectionTitle>升学率对比</SectionTitle>
      <Card className="p-3">
        <SchoolRatesChart />
      </Card>
      <SectionTitle>近三年公办普高率</SectionTitle>
      <Card className="p-3">
        <SchoolTrendChart />
      </Card>
    </>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 py-1.5">
      <div className="text-sm font-bold text-slate-900">{value}</div>
      <div className="text-[10px] text-slate-500">{label}</div>
    </div>
  );
}

export function SchoolDetail() {
  const { id = "" } = useParams();
  const s = data.schoolById.get(id);
  if (!s) return <Empty>找不到这个学区。</Empty>;
  const communities = data.communities.filter((c) => c.schoolKey === s.id);
  return (
    <>
      <PageHeader back title={s.shortName} subtitle={s.overallTierBadge} />
      <Card className="p-4">
        <p className="text-sm font-medium text-slate-800">{s.name}</p>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.highlight}</p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <Metric label="公办普高率" value={`${s.publicHighRate}%`} />
          <Metric label="十大率" value={`${s.top10Rate}%`} />
          <Metric label="四大率" value={`${s.top4Rate}%`} />
        </div>
        <Provenance updatedAt={s.updatedAt} sources={s.sources} />
      </Card>
      <SectionTitle>详细指标</SectionTitle>
      <Card className="p-4">
        <Facts
          items={[
            ["学制", s.systemType],
            ["全市排位", s.cityRankNote],
            ["近三年普高率", `${s.trend3Y.join("% → ")}%（${s.rateRange}）`],
            ["录取积分", s.cutoffScore],
            ["小学", `${s.primaryTierLabel}：${s.primaryDesc}`],
            ["初中", `${s.middleTierLabel}：${s.middleDesc}`],
            ["生源", s.peerGrade],
            ["学位锁定", s.lockPolicy],
          ]}
        />
      </Card>
      <SectionTitle>对口楼盘</SectionTitle>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {communities.map((c) => (
          <CommunityCard key={c.id} c={c} />
        ))}
      </div>
    </>
  );
}
