import { useParams } from "react-router";
import { data, resilienceLaws } from "../data";
import { ResilienceChart } from "../components/Charts";
import { CommunityCard } from "../components/CommunityCard";
import { Card, Empty, PageHeader, Provenance, SLink, SectionTitle } from "../components/ui";

export function Zones() {
  return (
    <>
      <PageHeader title="片区" subtitle="未来十年天花板 · 2021 至今抗跌实证" />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {data.zones.map((z) => {
          const n = data.communities.filter((c) => c.zoneId === z.id).length;
          return (
            <SLink key={z.id} to={`/zone/${z.id}`} className="block">
              <Card className="h-full p-4 transition hover:border-indigo-300">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-bold text-slate-900">{z.title}</span>
                  <span className="shrink-0 text-xs text-slate-500">{n} 盘</span>
                </div>
                <div className="mt-0.5 text-sm font-semibold text-rose-600">
                  天花板 {z.priceCeiling.min}~{z.priceCeiling.max} 万/㎡
                </div>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">{z.highlights[0]?.text}</p>
              </Card>
            </SLink>
          );
        })}
      </div>
      <SectionTitle>二手盘抗跌排行</SectionTitle>
      <Card className="p-3">
        <ResilienceChart />
      </Card>
      <SectionTitle>抗跌三大规律</SectionTitle>
      <Card className="space-y-2 p-4 text-sm leading-relaxed">
        {resilienceLaws.map((l, i) => (
          <p key={i}>
            <b>{i + 1}. {l.title}：</b>
            <span className="text-slate-600">{l.text}</span>
          </p>
        ))}
      </Card>
    </>
  );
}

export function ZoneDetail() {
  const { id = "" } = useParams();
  const z = data.zoneById.get(id);
  if (!z) return <Empty>找不到这个片区。</Empty>;
  const communities = data.communities.filter((c) => c.zoneId === z.id);
  return (
    <>
      <PageHeader back title={z.title} subtitle={`天花板 ${z.priceCeiling.min}~${z.priceCeiling.max} 万/㎡ · ${communities.length} 盘`} />
      <Card className="space-y-2.5 p-4 text-sm leading-relaxed">
        {z.highlights.map((h) => (
          <p key={h.label}>
            <b className="text-slate-900">{h.label}：</b>
            <span className="text-slate-600">{h.text}</span>
          </p>
        ))}
        <Provenance updatedAt={z.updatedAt} sources={z.sources} />
      </Card>
      {communities.some((c) => !c.isNewBuild) && (
        <>
          <SectionTitle>抗跌表现</SectionTitle>
          <Card className="p-3">
            <ResilienceChart zoneName={z.name} />
          </Card>
        </>
      )}
      <SectionTitle>片区楼盘</SectionTitle>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {communities.map((c) => (
          <CommunityCard key={c.id} c={c} />
        ))}
      </div>
    </>
  );
}
