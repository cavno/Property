import { useNavigate } from "react-router";
import { data } from "../data";
import type { Ranked } from "../logic/scoring";
import { useApp } from "../state/AppState";
import { CompareButton } from "./UnitCard";
import { TierBadge } from "./ui";

const NOISE_DOT = { QUIET: "bg-olive", SUB_ROAD: "bg-ochre", MAIN_ROAD: "bg-coral" } as const;

/** 电脑端户号表格：一屏看更多，点行进入楼盘 */
export function UnitTable({ rows }: { rows: Ranked[] }) {
  const nav = useNavigate();
  const { search } = useApp();
  return (
    <div className="overflow-hidden rounded-[var(--radius-l)] border border-line bg-card">
      <table className="w-full table-fixed text-sm">
        <colgroup>
          <col className="w-11" />
          <col />
          <col className="w-[92px]" />
          <col className="w-[84px]" />
          <col className="w-[118px]" />
          <col className="w-[64px] xl:w-[170px]" />
          <col className="w-[92px]" />
          <col className="w-[60px]" />
          <col className="w-[104px]" />
        </colgroup>
        <thead>
          <tr className="border-b border-line bg-panel/60 text-left font-mono text-[11px] uppercase tracking-wider text-ink-2">
            <th className="py-3 pl-4 font-normal">#</th>
            <th className="py-3 font-normal">楼盘 · 楼栋</th>
            <th className="py-3 font-normal">户型</th>
            <th className="py-3 font-normal">实得</th>
            <th className="py-3 font-normal">总价</th>
            <th className="py-3 font-normal">学区</th>
            <th className="py-3 font-normal">地铁 · 通勤</th>
            <th className="py-3 text-right font-normal">分</th>
            <th className="py-3 pr-4" />
          </tr>
        </thead>
        <tbody>
          {rows.map(({ unit: u, score }, i) => {
            const c = data.communityById.get(u.communityId)!;
            const s = data.schoolById.get(c.schoolKey)!;
            return (
              <tr
                key={u.id}
                onClick={() => nav(`/community/${encodeURIComponent(c.id)}${search}`)}
                className="cursor-pointer border-b border-line last:border-0 hover:bg-paper"
              >
                <td className="py-3.5 pl-4 font-mono text-xs text-ink-3">{i + 1}</td>
                <td className="py-3.5 pr-4">
                  <div className="truncate font-serif text-[15px] font-semibold text-ink">{c.name}</div>
                  <div className="flex items-center gap-1.5 truncate text-xs text-ink-2" title={`${u.building} · ${u.noiseLabel}`}>
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${NOISE_DOT[u.noiseLevel]}`} />
                    <span className="truncate">{c.zone} · {u.building}</span>
                  </div>
                </td>
                <td className="py-3.5 pr-2 text-xs text-ink-2">
                  <div className="whitespace-nowrap">{u.layoutType}</div>
                  <div className="truncate text-ink-3">{u.orientation}</div>
                </td>
                <td className="py-3.5 pr-2 text-xs tabular-nums text-ink-2">
                  <div>{u.usableArea}㎡</div>
                  <div className="text-ink-3">建 {u.area}</div>
                </td>
                <td className="whitespace-nowrap py-3.5 pr-2 font-semibold tabular-nums text-coral-deep">{u.minPrice}~{u.maxPrice}万</td>
                <td className="py-3.5 pr-3">
                  <div className="flex items-center gap-1.5">
                    <TierBadge code={c.schoolTierCode} dual={c.isDualT1} />
                    <span className="hidden truncate text-xs text-ink-2 xl:inline">{s.shortName}</span>
                  </div>
                </td>
                <td className="whitespace-nowrap py-3.5 text-xs tabular-nums text-ink-2">
                  {c.metroMeters}m · {c.commuteMins}分
                </td>
                <td className="py-3.5 text-right font-serif text-lg font-semibold tabular-nums">{score}</td>
                <td className="py-3.5 pl-3 pr-4 text-right" onClick={(e) => e.stopPropagation()}>
                  <CompareButton id={u.id} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="flex items-center gap-4 border-t border-line bg-panel/40 px-4 py-2.5 text-[11px] text-ink-3">
        <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-olive" />不临街</span>
        <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-ochre" />临支路</span>
        <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-coral" />临主干道</span>
        <span className="ml-auto">点击行查看楼盘详情</span>
      </div>
    </div>
  );
}
