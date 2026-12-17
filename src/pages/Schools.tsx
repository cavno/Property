import { useParams } from "react-router";
import { data } from "../data";
import { SchoolRatesChart, SchoolTrendChart } from "../components/Charts";
import { CommunityCard } from "../components/CommunityCard";
import { Card, Empty, Facts, PageHeader, Provenance, SLink, SectionTitle, TierBadge } from "../components/ui";

const sorted = () => [...data.schools].sort((a, b) => b.publicHighRate - a.publicHighRate);

export function Schools() {
  return (
    <>
      <PageHeader eyebrow="Schools · 学区" title="学区" subtitle={`${data.schools.length} 个对口学区 · 网评梯队与中考数据`} />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 lg:gap-4">
        {sorted().map((s) => {
          const n = data.communities.filter((c) => c.schoolKey === s.id).length;
          return (
            <SLink key={s.id} to={`/school/${s.id}`} className="block h-full">
              <Card hover className="h-full p-4 lg:p-5">
                <div className="flex items-center gap-2">
                  <TierBadge code={s.overallTierCode} />
                  <span className="min-w-0 flex-1 truncate font-serif text-[16px] font-semibold text-ink">{s.shortName}</span>
                  <span className="shrink-0 text-xs text-ink-2">{n} 盘</span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                  <Metric label="公办普高率" value={`${s.publicHighRate}%`} />
                  <Metric label="十大率" value={`${s.top10Rate}%`} />
                  <Metric label="四大率" value={`${s.top4Rate}%`} />
                </div>
                <p className="mt-2 truncate text-xs text-ink-2">{s.cityRankNote}</p>
              </Card>
            </SLink>
          );
        })}
      </div>
      <div className="lg:grid lg:grid-cols-2 lg:gap-6">
        <div>
          <SectionTitle>升学率对比</SectionTitle>
          <Card className="p-3 lg:p-5">
            <SchoolRatesChart />
          </Card>
        </div>
        <div>
          <SectionTitle>近三年公办普高率</SectionTitle>
          <Card className="p-3 lg:p-5">
            <SchoolTrendChart />
          </Card>
        </div>
      </div>
    </>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-s)] bg-panel/70 py-1.5">
      <div className="font-serif text-base font-semibold text-ink">{value}</div>
      <div className="text-[10px] text-ink-2">{label}</div>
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
      <PageHeader back eyebrow="School · 学区" title={s.shortName} subtitle={s.overallTierBadge} />
      <Card className="p-4">
        <p className="text-sm font-medium text-ink">{s.name}</p>
        <p className="mt-2 text-sm leading-relaxed text-ink-2">{s.highlight}</p>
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
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 lg:gap-4">
        {communities.map((c) => (
          <CommunityCard key={c.id} c={c} />
        ))}
      </div>
    </>
  );
}
