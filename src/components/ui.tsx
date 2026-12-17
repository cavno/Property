import { useEffect, useState, type ReactNode } from "react";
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

/** 电脑端（≥1024px）与手机端分别布局 */
const DESKTOP_QUERY = "(min-width: 1024px)";
export function useIsDesktop() {
  const [v, setV] = useState(() => typeof window !== "undefined" && window.matchMedia(DESKTOP_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const on = () => setV(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return v;
}

export function Card({ children, className = "", hover }: { children: ReactNode; className?: string; hover?: boolean }) {
  return (
    <div className={`rounded-[var(--radius-m)] border border-line bg-card ${hover ? "transition hover:border-line-2 hover:shadow-[var(--shadow-pop)]" : ""} ${className}`}>
      {children}
    </div>
  );
}

/** 页面标题。手机：吸顶紧凑标题栏；电脑：cavno 式小标题 + 大号衬线标题 */
export function PageHeader({ title, subtitle, back, right, eyebrow }: { title: string; subtitle?: ReactNode; back?: boolean; right?: ReactNode; eyebrow?: string }) {
  const goBack = useBack();
  return (
    <header className="sticky top-0 z-20 -mx-4 mb-3 border-b border-line bg-paper/90 px-4 py-3 backdrop-blur lg:static lg:mx-0 lg:mb-8 lg:border-0 lg:bg-transparent lg:px-0 lg:pb-0 lg:pt-2 lg:backdrop-blur-none">
      {eyebrow && (
        <div className="mb-3 hidden lg:block">
          <div className="eyebrow">{eyebrow}</div>
        </div>
      )}
      <div className="flex items-center gap-2 lg:items-end lg:gap-6">
        {back && (
          <button onClick={goBack} className="-ml-1 rounded-lg px-1.5 py-0.5 text-lg text-ink-2 hover:bg-panel lg:mb-1.5 lg:rounded-full lg:border lg:border-line-2 lg:px-3 lg:py-1 lg:text-sm" aria-label="返回">
            ‹<span className="hidden lg:inline"> 返回</span>
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-serif text-lg font-semibold text-ink lg:text-[40px] lg:leading-tight lg:tracking-tight">{title}</h1>
          {subtitle && <div className="truncate text-xs text-ink-2 lg:mt-2 lg:text-[15px]">{subtitle}</div>}
        </div>
        {right && <div className="shrink-0 lg:mb-1.5">{right}</div>}
      </div>
    </header>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2 mt-6 flex items-center justify-between lg:mb-4 lg:mt-12">
      <h2 className="font-serif text-base font-semibold text-ink lg:text-2xl">{children}</h2>
      {right}
    </div>
  );
}

export function Chip({ active, onClick, children }: { active?: boolean; onClick?: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`max-w-full shrink-0 rounded-full border px-3 py-1.5 text-left text-xs font-medium transition ${
        active ? "border-ink bg-ink text-paper" : "border-line-2 bg-card text-ink hover:border-ink-3"
      }`}
    >
      {children}
    </button>
  );
}

/** cavno 式按钮：主按钮墨黑胶囊，次按钮描边胶囊 */
export const btnPrimary = "inline-flex items-center justify-center rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper transition hover:bg-ink/85";
export const btnGhost = "inline-flex items-center justify-center rounded-full border border-line-2 bg-card px-5 py-2.5 text-sm text-ink transition hover:border-ink-3";

const TIER_STYLE: Record<string, string> = {
  T1_TOP: "bg-coral-soft text-coral-deep",
  T1_5_STRONG: "bg-ochre-soft text-ochre",
  T2_SOLID: "bg-olive-soft text-olive",
};
const TIER_SHORT: Record<string, string> = { T1_TOP: "T1", T1_5_STRONG: "T1.5", T2_SOLID: "T2" };

export function TierBadge({ code, dual }: { code: string; dual?: boolean }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[11px] font-bold ${TIER_STYLE[code] ?? "bg-panel"}`}>
      {dual ? "双T1" : TIER_SHORT[code] ?? code}
    </span>
  );
}

export function Tag({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "green" | "amber" | "rose" | "indigo" }) {
  const tones = {
    slate: "bg-panel text-ink-2",
    green: "bg-olive-soft text-olive",
    amber: "bg-ochre-soft text-ochre",
    rose: "bg-coral-soft text-coral-deep",
    indigo: "bg-panel text-ink-2",
  };
  return <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium ${tones[tone]}`}>{children}</span>;
}

/** 键值事实表，两列网格 */
export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-4 gap-y-2.5 text-sm sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-[11px] text-ink-3">{k}</dt>
          <dd className="text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-[var(--radius-m)] border border-dashed border-line-2 p-8 text-center text-sm text-ink-2">{children}</div>;
}

/** 去掉文案开头的 emoji 装饰，列表里更干净 */
export const plain = (s: string) => s.replace(/^[\p{Extended_Pictographic}️\s★]+/u, "").trim();

/** 数据来源与更新时间（AI 引擎写入） */
export function Provenance({ updatedAt, sources }: { updatedAt?: string; sources?: string[] }) {
  if (!updatedAt && !sources?.length) return null;
  return (
    <div className="mt-2 text-[11px] text-ink-3">
      {updatedAt && <span>更新于 {updatedAt}</span>}
      {sources?.map((s, i) => (
        <span key={i}>
          {" · "}
          {/^https?:\/\//.test(s) ? (
            <a href={s} target="_blank" rel="noreferrer" className="underline hover:text-coral-deep">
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
