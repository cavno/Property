import { useState } from "react";
import { data, type Unit } from "../data";
import { useApp } from "../state/AppState";
import { Card, Provenance, SLink, Tag, TierBadge, plain } from "./ui";

const NOISE_TONE = { QUIET: "green", SUB_ROAD: "amber", MAIN_ROAD: "rose" } as const;

export function CompareButton({ id }: { id: string }) {
  const { compare, toggleCompare, compareFull } = useApp();
  const on = compare.includes(id);
  const disabled = !on && compareFull;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => {
        e.preventDefault();
        toggleCompare(id);
      }}
      title={disabled ? "对比篮最多 5 套" : undefined}
      className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
        on ? "bg-indigo-600 text-white" : disabled ? "bg-slate-100 text-slate-300" : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
      }`}
    >
      {on ? "✓ 已加对比" : "+ 对比"}
    </button>
  );
}

export function UnitCard({ unit: u, score, rank, showCommunity = true, dimmed }: { unit: Unit; score: number; rank?: number; showCommunity?: boolean; dimmed?: boolean }) {
  const [open, setOpen] = useState(false);
  const c = data.communityById.get(u.communityId)!;
  const s = data.schoolById.get(c.schoolKey)!;
  return (
    <Card className={`p-3.5 ${dimmed ? "opacity-50" : ""} ${rank === 1 ? "border-indigo-400 ring-1 ring-indigo-200" : ""}`}>
      <div className="flex items-start gap-3">
        <div className="flex w-12 shrink-0 flex-col items-center rounded-xl bg-indigo-50 py-1.5">
          <span className="text-lg font-bold leading-none text-indigo-700">{score}</span>
          <span className="mt-0.5 text-[10px] text-indigo-500">{rank ? `第${rank}` : "分"}</span>
        </div>
        <div className="min-w-0 flex-1">
          {showCommunity && (
            <SLink to={`/community/${encodeURIComponent(c.id)}`} className="block truncate text-[15px] font-bold text-slate-900 hover:text-indigo-700">
              {c.name}
              <span className="ml-1.5 text-xs font-normal text-slate-400">{c.zone}</span>
            </SLink>
          )}
          <div className={`truncate ${showCommunity ? "text-xs text-slate-600" : "text-sm font-semibold text-slate-900"}`}>
            {u.building} · {u.unitCode}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            <span className="text-base font-bold text-rose-600">{u.minPrice}~{u.maxPrice}万</span>
            <Tag>{u.layoutType}</Tag>
            <Tag>{u.area}㎡ · 实得{u.usableArea}㎡</Tag>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            <TierBadge code={c.schoolTierCode} dual={c.isDualT1} />
            <span className="truncate text-xs text-slate-600">{s.shortName}</span>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            <Tag tone={NOISE_TONE[u.noiseLevel]}>{plain(u.noiseLabel).split("·")[0].trim()}</Tag>
            <Tag>{u.orientation} · {plain(u.structureType)}</Tag>
            <Tag tone="indigo">地铁{c.metroMeters}m · 通勤{c.commuteMins}分</Tag>
          </div>
        </div>
        <CompareButton id={u.id} />
      </div>

      <button type="button" onClick={() => setOpen(!open)} className="mt-2 w-full text-left text-xs text-indigo-600">
        {open ? "收起 ▲" : "户号详情 ▼"}
      </button>
      {open && (
        <div className="mt-2 space-y-1.5 border-t border-slate-100 pt-2 text-xs leading-relaxed text-slate-600">
          <p>{u.twoKidsNote}</p>
          <p>🔇 {u.specialNoise}（{u.roadDistMeters}）</p>
          {u.echoNote && <p>🔉 {u.echoNote}</p>}
          <p>{u.unitResettleCheck}</p>
          <p>{u.unitVillageCheck}</p>
          <p>{u.unitCommNoiseCheck}</p>
          <p>🏢 本栋 {u.bldgFloors} 层 · {u.bldgElevator} · 得房率 {u.usableRateNum}%</p>
          <ScoreBars scores={u.scores} />
          <Provenance updatedAt={u.updatedAt} sources={u.sources} />
        </div>
      )}
    </Card>
  );
}

const SCORE_LABELS: [keyof Unit["scores"], string][] = [
  ["edu", "学位"],
  ["quiet", "静谧"],
  ["commute", "通勤"],
  ["space", "空间"],
  ["comm", "社区"],
  ["asset", "保值"],
];

export function ScoreBars({ scores }: { scores: Unit["scores"] }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-1 pt-1 sm:grid-cols-3">
      {SCORE_LABELS.map(([k, label]) => (
        <div key={k} className="flex items-center gap-1.5">
          <span className="w-7 shrink-0 text-[11px] text-slate-500">{label}</span>
          <div className="h-1.5 flex-1 rounded-full bg-slate-100">
            <div className="h-1.5 rounded-full bg-indigo-500" style={{ width: `${scores[k]}%` }} />
          </div>
          <span className="w-6 text-right text-[11px] tabular-nums text-slate-600">{scores[k]}</span>
        </div>
      ))}
    </div>
  );
}
