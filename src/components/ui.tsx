import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { useApp } from "../state/AppState";

/** 站内链接：自动带上当前筛选/权重/对比状态 */
export function SLink({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  const { search } = useApp();
  return (
    <Link to={to + search} className={className}>
      {children}
    </Link>
  );
}

export function useBack() {
  const nav = useNavigate();
  return () => nav(-1);
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}>{children}</div>;
}

export function PageHeader({ title, subtitle, back, right }: { title: string; subtitle?: ReactNode; back?: boolean; right?: ReactNode }) {
  const goBack = useBack();
  return (
    <header className="sticky top-0 z-20 -mx-4 mb-3 border-b border-slate-200 bg-slate-50/90 px-4 py-3 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:px-0 md:backdrop-blur-none">
      <div className="flex items-center gap-2">
        {back && (
          <button onClick={goBack} className="-ml-1 rounded-lg px-1.5 py-0.5 text-lg text-slate-500 hover:bg-slate-200" aria-label="返回">
            ‹
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold text-slate-900">{title}</h1>
          {subtitle && <div className="truncate text-xs text-slate-500">{subtitle}</div>}
        </div>
        {right}
      </div>
    </header>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2 mt-5 flex items-center justify-between">
      <h2 className="text-sm font-bold text-slate-700">{children}</h2>
      {right}
    </div>
  );
}

export function Chip({ active, onClick, children }: { active?: boolean; onClick?: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
        active ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-indigo-400"
      }`}
    >
      {children}
    </button>
  );
}

const TIER_STYLE: Record<string, string> = {
  T1_TOP: "bg-purple-100 text-purple-800",
  T1_5_STRONG: "bg-indigo-100 text-indigo-800",
  T2_SOLID: "bg-teal-100 text-teal-800",
};
const TIER_SHORT: Record<string, string> = { T1_TOP: "T1", T1_5_STRONG: "T1.5", T2_SOLID: "T2" };

export function TierBadge({ code, dual }: { code: string; dual?: boolean }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[11px] font-bold ${TIER_STYLE[code] ?? "bg-slate-100"}`}>
      {dual ? "双T1" : TIER_SHORT[code] ?? code}
    </span>
  );
}

export function Tag({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "green" | "amber" | "rose" | "indigo" }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-800",
    rose: "bg-rose-50 text-rose-700",
    indigo: "bg-indigo-50 text-indigo-700",
  };
  return <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium ${tones[tone]}`}>{children}</span>;
}

/** 键值事实表，两列网格 */
export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-4 gap-y-2.5 text-sm sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-[11px] text-slate-400">{k}</dt>
          <dd className="text-slate-800">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">{children}</div>;
}

/** 去掉文案开头的 emoji 装饰，列表里更干净 */
export const plain = (s: string) => s.replace(/^[\p{Extended_Pictographic}️\s★]+/u, "").trim();

/** 数据来源与更新时间（AI 引擎写入） */
export function Provenance({ updatedAt, sources }: { updatedAt?: string; sources?: string[] }) {
  if (!updatedAt && !sources?.length) return null;
  return (
    <div className="mt-2 text-[11px] text-slate-400">
      {updatedAt && <span>更新于 {updatedAt}</span>}
      {sources?.map((s, i) => (
        <span key={i}>
          {" · "}
          {/^https?:\/\//.test(s) ? (
            <a href={s} target="_blank" rel="noreferrer" className="underline hover:text-indigo-600">
              来源{i + 1}
            </a>
          ) : (
            s
          )}
        </span>
      ))}
    </div>
  );
}
