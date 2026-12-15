// AI 更新引擎的核心：把 AI 给出的“变更集”套到现有数据上，校验，并算出逐字段差异。
// 纯函数，不碰文件也不调 AI，便于测试。
import { z } from "zod";
import {
  Community, CommunitiesFile, School, SchoolsFile, Unit, UnitsFile, Zone, ZonesFile, crossCheck,
} from "../../src/data/schema";

export type Collection = "zones" | "schools" | "communities" | "units";
export const COLLECTIONS: Collection[] = ["zones", "schools", "communities", "units"];
export const COLLECTION_LABEL: Record<Collection, string> = { zones: "片区", schools: "学区", communities: "楼盘", units: "户号" };

export interface Dataset {
  zones: z.infer<typeof ZonesFile>;
  schools: z.infer<typeof SchoolsFile>;
  communities: z.infer<typeof CommunitiesFile>;
  units: z.infer<typeof UnitsFile>;
}

type Rec = Record<string, unknown> & { id: string };

const recordSchema: Record<Collection, z.ZodObject> = { zones: Zone, schools: School, communities: Community, units: Unit };
const listOf = (d: Dataset, c: Collection): Rec[] =>
  (c === "zones" ? d.zones.zones : c === "schools" ? d.schools.schools : c === "communities" ? d.communities.communities : d.units.units) as Rec[];

// ---------- AI 输出格式 ----------
export const Source = z.object({
  target: z.string().describe("被支撑的记录或字段，如 units/bt-kaisa-3-89.minPrice"),
  url: z.string().describe("来源网址；无法给出网址时写来源名称"),
  note: z.string().optional().describe("摘录或说明"),
});

export const ChangeSet = z.object({
  summary: z.string().describe("一两句中文总结本次改了什么"),
  changes: z.object({
    zones: z.array(z.record(z.string(), z.unknown())).optional(),
    schools: z.array(z.record(z.string(), z.unknown())).optional(),
    communities: z.array(z.record(z.string(), z.unknown())).optional(),
    units: z.array(z.record(z.string(), z.unknown())).optional(),
  }),
  sources: z.array(Source),
  warnings: z.array(z.string()).describe("查不到、有疑问或需要人工核实的地方"),
});
export type ChangeSet = z.infer<typeof ChangeSet>;

// ---------- 各命令允许改动的范围 ----------
export interface Policy {
  /** 每个集合允许修改的字段；"*" 表示全部字段 */
  patch: Partial<Record<Collection, string[] | "*">>;
  /** 允许新增记录的集合 */
  create: Collection[];
}

export interface ApplyResult {
  next: Dataset;
  diff: DiffEntry[];
  errors: string[];
  warnings: string[];
}

export type DiffEntry =
  | { kind: "create"; collection: Collection; id: string; record: Rec }
  | { kind: "update"; collection: Collection; id: string; field: string; before: unknown; after: unknown };

const PROVENANCE = new Set(["updatedAt", "sources"]);
/** 价格类字段变动超过这个比例会提醒人工核实 */
const BIG_CHANGE = 0.3;
const NUMERIC_WATCH = new Set(["minPrice", "maxPrice", "publicHighRate", "top4Rate", "top10Rate", "drawdownPct"]);

export function applyChanges(base: Dataset, cs: ChangeSet, policy: Policy, today: string): ApplyResult {
  const next: Dataset = structuredClone(base);
  const diff: DiffEntry[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];

  for (const col of COLLECTIONS) {
    const items = (cs.changes[col] ?? []) as Record<string, unknown>[];
    const list = listOf(next, col);
    const label = COLLECTION_LABEL[col];
    for (const raw of items) {
      const id = typeof raw.id === "string" ? raw.id : "";
      if (!id) {
        errors.push(`${label}: 有一条变更缺少 id`);
        continue;
      }
      const sources = cs.sources.filter((s) => s.target === `${col}/${id}` || s.target.startsWith(`${col}/${id}.`)).map((s) => s.url);
      const idx = list.findIndex((r) => r.id === id);

      if (idx < 0) {
        if (!policy.create.includes(col)) {
          errors.push(`${label} ${id}: 不存在，本命令不允许新增${label}`);
          continue;
        }
        const rec = { ...raw, updatedAt: today, sources: [...new Set(sources)] };
        const parsed = recordSchema[col].safeParse(rec);
        if (!parsed.success) {
          for (const i of parsed.error.issues) errors.push(`新增${label} ${id}: ${i.path.join(".")} ${i.message}`);
          continue;
        }
        if (sources.length === 0) warnings.push(`新增${label} ${id} 没有给出任何来源`);
        list.push(parsed.data as Rec);
        diff.push({ kind: "create", collection: col, id, record: parsed.data as Rec });
        continue;
      }

      const allowed = policy.patch[col];
      if (!allowed) {
        errors.push(`${label} ${id}: 本命令不允许修改${label}`);
        continue;
      }
      const cur = list[idx];
      const merged: Rec = { ...cur };
      let changed = false;
      for (const [field, value] of Object.entries(raw)) {
        if (field === "id" || PROVENANCE.has(field)) continue;
        if (allowed !== "*" && !allowed.includes(field)) {
          errors.push(`${label} ${id}: 本命令不允许修改字段 ${field}`);
          continue;
        }
        if (JSON.stringify(cur[field]) === JSON.stringify(value)) continue;
        if (NUMERIC_WATCH.has(field) && typeof cur[field] === "number" && typeof value === "number") {
          const ratio = Math.abs(value - (cur[field] as number)) / (cur[field] as number);
          if (ratio > BIG_CHANGE) warnings.push(`${label} ${id}.${field} 变动 ${Math.round(ratio * 100)}%（${cur[field]} → ${value}），请人工核实`);
        }
        merged[field] = value;
        diff.push({ kind: "update", collection: col, id, field, before: cur[field], after: value });
        changed = true;
      }
      if (!changed) continue;
      merged.updatedAt = today;
      merged.sources = [...new Set([...((cur.sources as string[]) ?? []), ...sources])];
      if (sources.length === 0) warnings.push(`${label} ${id} 的修改没有给出来源`);
      const parsed = recordSchema[col].safeParse(merged);
      if (!parsed.success) {
        for (const i of parsed.error.issues) errors.push(`${label} ${id}: ${i.path.join(".")} ${i.message}`);
        continue;
      }
      list[idx] = parsed.data as Rec;
    }
  }

  // 价格区间文案跟着数字走，避免 AI 只改了数字
  for (const d of diff) {
    if (d.kind === "update" && d.collection === "units" && (d.field === "minPrice" || d.field === "maxPrice")) {
      const u = next.units.units.find((x) => x.id === d.id)!;
      const touchedText = diff.some((x) => x.kind === "update" && x.id === d.id && x.field === "priceRange");
      if (!touchedText) {
        const note = u.priceRange.replace(/^\s*\d+\s*~\s*\d+\s*万\s*/, "").trim();
        u.priceRange = `${u.minPrice}~${u.maxPrice} 万${note ? " " + note : ""}`;
      }
    }
  }

  errors.push(...crossCheck(next));
  if (diff.length === 0 && errors.length === 0) warnings.push("AI 没有给出任何实际改动");
  if (diff.length) for (const f of COLLECTIONS) touchMeta(next, f, today, diff);
  return { next, diff, errors: [...new Set(errors)], warnings: [...cs.warnings, ...warnings] };
}

function touchMeta(d: Dataset, col: Collection, today: string, diff: DiffEntry[]) {
  if (!diff.some((x) => x.collection === col)) return;
  d[col]._meta = { ...d[col]._meta, updatedAt: today };
}

// ---------- 差异展示 ----------
const short = (v: unknown) => {
  const s = typeof v === "string" ? v : JSON.stringify(v);
  return s === undefined ? "（空）" : s.length > 60 ? s.slice(0, 57) + "…" : s;
};

export function formatDiff(diff: DiffEntry[]): string {
  if (diff.length === 0) return "（无改动）";
  const lines: string[] = [];
  let last = "";
  for (const d of diff) {
    const head = `${COLLECTION_LABEL[d.collection]} ${d.id}`;
    if (d.kind === "create") {
      lines.push(`＋ 新增${head}`);
      last = "";
      continue;
    }
    if (head !== last) lines.push(`～ ${head}`);
    last = head;
    lines.push(`    ${d.field}: ${short(d.before)}  →  ${short(d.after)}`);
  }
  return lines.join("\n");
}
