import { useParams } from "react-router";
import { data } from "../data";
import { UnitCard } from "../components/UnitCard";
import { Card, Empty, Facts, PageHeader, Provenance, SLink, SectionTitle, TierBadge } from "../components/ui";
import { filterUnits } from "../logic/filters";
import { rankUnits } from "../logic/scoring";
import { useApp } from "../state/AppState";

export default function CommunityDetail() {
  const { id = "" } = useParams();
  const { filters, weights } = useApp();
  const c = data.communityById.get(id);
  if (!c) return <Empty>找不到这个楼盘。</Empty>;
  const s = data.schoolById.get(c.schoolKey)!;
  const zone = data.zoneById.get(c.zoneId)!;
  const passing = new Set(filterUnits(filters, data).map((u) => u.id));
  const units = rankUnits(data.units.filter((u) => u.communityId === c.id), weights);

  return (
    <>
      <PageHeader back eyebrow={`Community · ${c.zone}`} title={c.name} subtitle={`${c.zone} · ${c.isNewBuild ? "新房" : "二手"} · ${c.buildYear} · ${c.propertyInfo}`} />
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8">
      <div>

      <Card className="p-4 lg:p-6">
        <p className="text-sm leading-relaxed text-ink-2 lg:font-serif lg:text-lg lg:leading-relaxed lg:text-ink">{c.tenYearBeta}</p>
        <p className="mt-2 text-xs text-ink-2">{c.priceCeilingVerify}</p>
        <Provenance updatedAt={c.updatedAt} sources={c.sources} />
      </Card>

      <SectionTitle>户号（{units.length}）</SectionTitle>
      <div className="grid grid-cols-1 gap-3 lg:gap-4">
        {units.map((r) => (
          <UnitCard key={r.unit.id} unit={r.unit} score={r.score} showCommunity={false} dimmed={!passing.has(r.unit.id)} />
        ))}
      </div>
      {units.some((r) => !passing.has(r.unit.id)) && <p className="mt-1.5 text-[11px] text-ink-3">灰色为不符合当前筛选条件的户号</p>}
      </div>
      <aside className="lg:-mt-12 lg:[&_dl]:grid-cols-1">

      <SectionTitle right={<SLink to={`/school/${s.id}`} className="text-xs text-coral-deep">学区详情 ›</SLink>}>对口学区</SectionTitle>
      <Card className="p-4">
        <div className="flex items-center gap-2">
          <TierBadge code={c.schoolTierCode} dual={c.isDualT1} />
          <span className="font-semibold">{s.shortName}</span>
        </div>
        <p className="mt-1 text-xs text-ink-2">{c.schoolTierSummary}</p>
        <div className="mt-3">
          <Facts
            items={[
              ["小学", c.primaryTierBadge],
              ["初中", c.middleTierBadge],
              ["公办普高率", `${s.publicHighRate}%`],
              ["四大率 / 十大率", `${s.top4Rate}% / ${s.top10Rate}%`],
            ]}
          />
        </div>
      </Card>

      <SectionTitle>社区与工程</SectionTitle>
      <Card className="p-4">
        <Facts
          items={[
            ["分期", c.phaseSummary],
            ["建筑代际", c.regLabel],
            ["得房率", c.usableAvg],
            ["密度", c.densityLabel],
            ["层数 / 梯户", `${c.totalFloors} · ${c.elevatorRatio}`],
            ["楼间距", c.buildingSpacing],
            ["车位", c.parkingLabel],
            ["产品定位", c.assetTier],
          ]}
        />
      </Card>

      <SectionTitle>产权与周边</SectionTitle>
      <Card className="p-4">
        <Facts
          items={[
            ["回迁 / 保障房", c.purityLabel],
            ["回迁详情", c.resettlementDetail],
            ["城中村", c.villageDistText],
            ["城市界面", c.urbanInterface],
            ["业主画像", c.residentProfile],
          ]}
        />
      </Card>

      <SectionTitle>配套与通勤</SectionTitle>
      <Card className="p-4">
        <Facts
          items={[
            ["地铁", `${c.metroStation} · ${c.metroMeters}m`],
            ["通勤", `${c.commuteMins} 分钟 · ${c.commuteRoute}`],
            ["底商", c.podiumType],
            ["超市", c.supermarketInfo],
            ["菜市场", c.wetMarketInfo],
          ]}
        />
      </Card>

      <SectionTitle right={<SLink to={`/zone/${zone.id}`} className="text-xs text-coral-deep">片区详情 ›</SLink>}>所在片区</SectionTitle>
      <Card className="p-4 text-sm">
        <b>{zone.title}</b> · 天花板 {zone.priceCeiling.min}~{zone.priceCeiling.max} 万/㎡
      </Card>
      </aside>
      </div>
    </>
  );
}
