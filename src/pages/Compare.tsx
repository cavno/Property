import type { ReactNode } from "react";
import { data, type Unit } from "../data";
import { Empty, PageHeader, SLink, TierBadge } from "../components/ui";
import { scoreUnit } from "../logic/scoring";
import { useApp } from "../state/AppState";

type Row = [label: string, render: (u: Unit) => ReactNode, num?: (u: Unit) => number, dir?: "high" | "low"];

export default function Compare() {
  const { compare, weights, toggleCompare, clearCompare, loadExampleCompare } = useApp();
  const units = compare.map((id) => data.unitById.get(id)!).filter(Boolean);
  const comm = (u: Unit) => data.communityById.get(u.communityId)!;
  const school = (u: Unit) => data.schoolById.get(comm(u).schoolKey)!;

  // 第三、四个元素：取数值并标出最优（high 越大越好，low 越小越好）
  const rows: Row[] = [
    ["加权总分", (u) => <b className="text-indigo-700">{scoreUnit(u, weights)}</b>, (u) => scoreUnit(u, weights), "high"],
    ["总价（万）", (u) => `${u.minPrice}~${u.maxPrice}`, (u) => u.minPrice, "low"],
    ["户型", (u) => u.layoutType],
    ["厅型 / 朝向", (u) => `${u.structureType} · ${u.orientation}`],
    ["建面 / 实得（㎡）", (u) => `${u.area} / ${u.usableArea}`, (u) => u.usableArea, "high"],
    ["得房率", (u) => `${u.usableRateNum}%`, (u) => u.usableRateNum, "high"],
    ["噪音", (u) => u.noiseLabel],
    ["距主干道", (u) => `${u.arterialDistMeters}m`, (u) => u.arterialDistMeters, "high"],
    ["本栋", (u) => `${u.bldgFloors}层 · ${u.bldgElevator}`],
    ["学区", (u) => (
      <span className="inline-flex items-center gap-1">
        <TierBadge code={comm(u).schoolTierCode} dual={comm(u).isDualT1} />
        {school(u).shortName}
      </span>
    )],
    ["公办普高率", (u) => `${school(u).publicHighRate}%`, (u) => school(u).publicHighRate, "high"],
    ["地铁步行", (u) => `${comm(u).metroMeters}m`, (u) => comm(u).metroMeters, "low"],
    ["通勤", (u) => `${comm(u).commuteMins}分钟`, (u) => comm(u).commuteMins, "low"],
    ["回迁 / 保障房", (u) => comm(u).purityLabel],
    ["城中村", (u) => comm(u).villageDistText],
    ["车位比", (u) => `1:${comm(u).parkingRatio}`, (u) => comm(u).parkingRatio, "high"],
    ["容积率", (u) => comm(u).plotRatio, (u) => comm(u).plotRatio, "low"],
    ["抗跌回撤", (u) => (comm(u).isNewBuild ? "新房" : `-${comm(u).drawdownPct}%`)],
    ["学位 / 静谧 / 通勤", (u) => `${u.scores.edu} / ${u.scores.quiet} / ${u.scores.commute}`],
    ["空间 / 社区 / 保值", (u) => `${u.scores.space} / ${u.scores.comm} / ${u.scores.asset}`],
    ["购房提示", (u) => <span className="text-slate-500">{u.twoKidsNote}</span>],
  ];

  return (
    <>
      <PageHeader
        title="对比"
        subtitle={`${units.length}/5 套户号 · 在户号卡片上点“+ 对比”加入`}
        right={
          units.length > 0 && (
            <button onClick={clearCompare} className="shrink-0 text-xs text-rose-600">
              清空
            </button>
          )
        }
      />
      {units.length === 0 ? (
        <Empty>
          <p>
            对比篮是空的。去 <SLink to="/listings" className="text-indigo-600 underline">房源</SLink> 挑几套加进来，
          </p>
          <button onClick={loadExampleCompare} className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">
            或先看示例：五大片区各一套代表户
          </button>
        </Empty>
      ) : (
        <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
          <table className="w-max min-w-full border-separate border-spacing-0 text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 w-20 bg-slate-50" />
                {units.map((u) => (
                  <th key={u.id} className="w-44 border-b border-slate-200 p-2 text-left align-top font-normal">
                    <SLink to={`/community/${encodeURIComponent(u.communityId)}`} className="block text-sm font-bold text-slate-900">
                      {u.communityId}
                    </SLink>
                    <div className="text-slate-500">{u.building}</div>
                    <button onClick={() => toggleCompare(u.id)} className="mt-1 text-[11px] text-slate-400 hover:text-rose-600">
                      ✕ 移除
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, render, num, dir]) => {
                const vals = num ? units.map(num) : [];
                const best = num ? (dir === "low" ? Math.min(...vals) : Math.max(...vals)) : null;
                return (
                  <tr key={label}>
                    <th className="sticky left-0 z-10 border-b border-slate-100 bg-slate-50 py-2 pr-2 text-left align-top font-medium text-slate-500">{label}</th>
                    {units.map((u, i) => (
                      <td key={u.id} className={`w-44 border-b border-slate-100 p-2 align-top leading-relaxed ${units.length > 1 && num && vals[i] === best ? "bg-emerald-50 font-semibold text-emerald-800" : ""}`}>
                        {render(u)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
