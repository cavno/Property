import { data, type Community } from "../data";
import { Card, SLink, Tag, TierBadge } from "./ui";

export function CommunityCard({ c, matched, bestScore }: { c: Community; matched?: number; bestScore?: number }) {
  const s = data.schoolById.get(c.schoolKey)!;
  const units = data.units.filter((u) => u.communityId === c.id);
  const lo = Math.min(...units.map((u) => u.minPrice));
  const hi = Math.max(...units.map((u) => u.maxPrice));
  return (
    <SLink to={`/community/${encodeURIComponent(c.id)}`} className="block h-full">
      <Card hover className="h-full p-3.5 lg:p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate font-serif text-[15px] font-semibold text-ink lg:text-[17px]">{c.name}</div>
            <div className="text-xs text-ink-2">
              {c.zone} · {c.isNewBuild ? "新房" : "二手"} · {c.buildYear}
            </div>
          </div>
          {bestScore !== undefined && (
            <div className="shrink-0 text-right">
              <div className="font-serif text-lg font-semibold text-ink">{bestScore}</div>
              <div className="text-[10px] text-ink-3">最高分</div>
            </div>
          )}
        </div>
        <div className="mt-1.5 text-sm font-semibold text-coral-deep">
          {lo}~{hi} 万
          <span className="ml-2 text-xs font-normal text-ink-2">
            {matched !== undefined ? `${matched}/${units.length} 套户号符合` : `${units.length} 套户号`}
          </span>
        </div>
        <div className="mt-1.5 flex items-center gap-1.5">
          <TierBadge code={c.schoolTierCode} dual={c.isDualT1} />
          <span className="truncate text-xs text-ink-2">{s.shortName} · 普高率 {s.publicHighRate}%</span>
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1">
          <Tag tone="indigo">地铁{c.metroMeters}m · 通勤{c.commuteMins}分</Tag>
          <Tag tone={c.hasResettlement === "ZERO" ? "green" : c.hasResettlement === "PHASE_ISOLATED" ? "amber" : "rose"}>{c.purityLabel}</Tag>
          {!c.isNewBuild && <Tag tone={c.drawdownPct <= 23 ? "green" : "slate"}>回撤 -{c.drawdownPct}%</Tag>}
          <Tag>车位 1:{c.parkingRatio}</Tag>
        </div>
      </Card>
    </SLink>
  );
}
