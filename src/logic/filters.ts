// 筛选逻辑：从 V12 的 isCommunityPassingMacro / getFilteredUnits 原样移植。
// 语义：每个筛选项是一组选中值，组内取并集（满足任一即可），组间取交集；空数组 = 不限。
import type { Community, Data, Unit } from "../data";
import { filterOptionsRaw } from "../data";

export type FilterGroup = "common" | "school" | "community" | "unit";

export interface FilterDef {
  key: string; // 网址参数名
  v12Id: string; // V12 中的 <select> id，用于对照
  label: string;
  group: FilterGroup;
  level: "community" | "unit";
}

export const FILTERS: FilterDef[] = [
  // 常用：放在筛选栏外面
  { key: "zone", v12Id: "macroZoneFilter", label: "片区", group: "common", level: "community" },
  { key: "price", v12Id: "filterPriceBracket", label: "总价", group: "common", level: "unit" },
  { key: "layout", v12Id: "filterLayout", label: "户型", group: "common", level: "unit" },
  { key: "schoolTier", v12Id: "macroSchoolTierFilter", label: "学区梯队", group: "common", level: "community" },
  { key: "commute", v12Id: "filterCommute", label: "通勤", group: "common", level: "unit" },
  { key: "noise", v12Id: "filterNoise", label: "噪音", group: "common", level: "unit" },
  // 学区与交通
  { key: "schoolRate", v12Id: "macroSchoolRateFilter", label: "公办普高率", group: "school", level: "community" },
  { key: "metro", v12Id: "macroMetroDistFilter", label: "地铁步行距离", group: "school", level: "community" },
  // 社区品质
  { key: "newOld", v12Id: "macroNewOldFilter", label: "新房/二手", group: "community", level: "community" },
  { key: "reg", v12Id: "macroRegFilter", label: "建筑代际", group: "community", level: "community" },
  { key: "purity", v12Id: "macroPurityFilter", label: "回迁/保障房", group: "community", level: "community" },
  { key: "village", v12Id: "macroVillageFilter", label: "城中村距离", group: "community", level: "community" },
  { key: "comm", v12Id: "macroCommFilter", label: "商业配套", group: "community", level: "community" },
  { key: "density", v12Id: "macroDensityFilter", label: "密度", group: "community", level: "community" },
  { key: "parking", v12Id: "macroParkingFilter", label: "车位比", group: "community", level: "community" },
  { key: "assetTier", v12Id: "macroTierFilter", label: "产品定位", group: "community", level: "community" },
  { key: "resilience", v12Id: "macroResilienceFilter", label: "抗跌表现", group: "community", level: "community" },
  { key: "floor", v12Id: "macroFloorFilter", label: "楼盘最高层数", group: "community", level: "community" },
  { key: "elevator", v12Id: "macroElevatorFilter", label: "梯户比", group: "community", level: "community" },
  // 楼栋与户型
  { key: "project", v12Id: "filterProject", label: "楼盘", group: "unit", level: "unit" },
  { key: "building", v12Id: "filterBuilding", label: "楼栋", group: "unit", level: "unit" },
  { key: "structure", v12Id: "filterStructure", label: "厅型", group: "unit", level: "unit" },
  { key: "orientation", v12Id: "filterOrientation", label: "朝向", group: "unit", level: "unit" },
  { key: "usable", v12Id: "filterUsableRate", label: "得房率", group: "unit", level: "unit" },
  { key: "bldgSpec", v12Id: "filterBldgSpec", label: "本栋规格", group: "unit", level: "unit" },
];

export const GROUP_LABELS: Record<FilterGroup, string> = {
  common: "常用",
  school: "学区与交通",
  community: "社区品质",
  unit: "楼栋与户型",
};

export interface Option {
  value: string;
  label: string;
}

// V12 下拉框的第一项是“全部”，新版用空选择表示，所以去掉；写死的楼盘计数也去掉（会随数据变化）
const cleanLabel = (s: string) => s.replace(/\s*\(\d+盘\)/, "").replace(/\s*\(\d+盘·/, " (").trim();
export function staticOptions(def: FilterDef): Option[] {
  const raw = filterOptionsRaw[def.v12Id] ?? [];
  return raw.slice(1).map((o) => ({ value: o.value, label: cleanLabel(o.label) }));
}

export type FilterState = Record<string, string[]>;

export interface Filters {
  sel: FilterState;
  maxPrice: number; // 预算上限，万
}

export const MAX_PRICE = { min: 220, max: 1500, step: 10 };

/** V12 默认只有“噪音”预选了“严避主干道” */
export const DEFAULT_SELECTION: FilterState = { noise: ["NO_MAIN"] };

export function defaultFilters(): Filters {
  return { sel: { ...DEFAULT_SELECTION }, maxPrice: MAX_PRICE.max };
}

const get = (f: Filters, key: string) => f.sel[key] ?? [];
const any = (vals: string[], pred: (v: string) => boolean) => vals.length === 0 || vals.some(pred);

export function communityPasses(c: Community, f: Filters, d: Data): boolean {
  const school = d.schoolById.get(c.schoolKey);
  if (!school) return false;
  return (
    any(get(f, "zone"), (v) => v === c.zone) &&
    any(get(f, "newOld"), (v) => (v === "NEW" && c.isNewBuild) || (v === "SECOND" && !c.isNewBuild)) &&
    any(get(f, "reg"), (v) => v === c.regGen) &&
    any(get(f, "purity"), (v) => {
      if (v === "PURE_ZERO") return c.hasResettlement === "ZERO" && !c.hasSubsidized;
      if (v === "NO_RESETTLE") return c.hasResettlement === "ZERO";
      if (v === "CLEAN_PHASE") return c.purityGrade === "S" || c.purityGrade === "A";
      return true;
    }) &&
    any(get(f, "village"), (v) => (v === "S" && c.villageGrade === "S") || (v === "A" && (c.villageGrade === "S" || c.villageGrade === "A"))) &&
    any(get(f, "comm"), (v) => {
      if (v === "S_MALL") return c.commGrade === "S_MALL";
      if (v === "SAM_WALK") return c.samWalk;
      if (v === "PURE_PODIUM") return c.purePodium;
      return true;
    }) &&
    any(get(f, "metro"), (v) => c.metroMeters <= Number(v)) &&
    any(get(f, "density"), (v) => (v === "LOW" && c.plotRatio <= 3.8) || (v === "MID" && c.plotRatio <= 4.8)) &&
    any(get(f, "parking"), (v) => c.parkingRatio >= Number(v)) &&
    any(get(f, "assetTier"), (v) => v === c.assetTier) &&
    any(get(f, "schoolRate"), (v) => school.publicHighRate >= Number(v)) &&
    any(get(f, "resilience"), (v) => (v === "HIGH" && c.resilienceGrade === "HIGH") || (v === "MID" && (c.resilienceGrade === "HIGH" || c.resilienceGrade === "MID"))) &&
    any(get(f, "floor"), (v) =>
      (v === "LOW_MID" && c.maxFloorNum <= 33) ||
      (v === "SEMI_HIGH" && c.maxFloorNum >= 34 && c.maxFloorNum <= 42) ||
      (v === "SUPER_HIGH" && c.maxFloorNum >= 43),
    ) &&
    any(get(f, "elevator"), (v) => v === c.elevatorGrade) &&
    any(get(f, "schoolTier"), (v) => {
      if (v === "DUAL_T1") return c.isDualT1;
      if (v === "T1_TOP" || v === "T1_5_STRONG" || v === "T2_SOLID") return c.schoolTierCode === v;
      if (v === "T0_BAIHE") return c.schoolKey === "XIANYI_BGL";
      return true;
    })
  );
}

export const buildingKey = (u: Unit) => `${u.communityId} - ${u.building}`;

/** 只看户号自身条件（不含楼盘级条件） */
export function unitPassesOwn(u: Unit, f: Filters, d: Data, opts: { excludeMainRoad?: boolean } = {}): boolean {
  const c = d.communityById.get(u.communityId)!;
  if (opts.excludeMainRoad && u.noiseLevel === "MAIN_ROAD") return false;
  if (u.minPrice > f.maxPrice) return false;
  const orient = get(f, "orientation").filter((v) => v !== "VALID_SOUTH");
  const orientAll = get(f, "orientation").includes("VALID_SOUTH");
  return (
    any(get(f, "project"), (v) => v === u.communityId) &&
    any(get(f, "building"), (v) => v === buildingKey(u)) &&
    any(get(f, "layout"), (v) => v === u.layoutType) &&
    any(get(f, "structure"), (v) => v === u.structureType) &&
    (orientAll || any(orient, (v) => v === u.orientation)) &&
    any(get(f, "noise"), (n) => {
      if (n === "NO_MAIN") return u.noiseLevel !== "MAIN_ROAD";
      if (n === "ABSOLUTE_QUIET" || n === "INNER_CANYON_ECHO") return u.acousticGrade === n;
      if (n === "SUB_ROAD") return u.acousticGrade === "SUB_ROAD" || u.noiseLevel === "SUB_ROAD";
      if (n === "MAIN_ROAD") return u.noiseLevel === "MAIN_ROAD";
      return true;
    }) &&
    any(get(f, "bldgSpec"), (b) => {
      const fl = u.bldgFloors || 32;
      const el = u.bldgElevator || "";
      if (b === "NO_SUPER_2T4") return fl <= 33 && !el.includes("5户") && !el.includes("6户");
      if (b === "NO_SUPER") return fl <= 33;
      if (b === "SUPER_HIGH") return fl >= 40;
      return true;
    }) &&
    any(get(f, "usable"), (r) => u.usableRateNum >= Number(r)) &&
    any(get(f, "commute"), (m) => c.commuteMins <= Number(m)) &&
    any(get(f, "price"), (br) => {
      const [lo, hi0] = br.split("-").map(Number);
      const hi = Math.min(f.maxPrice, hi0);
      return hi >= lo && u.maxPrice >= lo && u.minPrice <= hi;
    })
  );
}

export function filterUnits(f: Filters, d: Data, opts: { excludeMainRoad?: boolean } = {}): Unit[] {
  const passing = new Set(d.communities.filter((c) => communityPasses(c, f, d)).map((c) => c.id));
  return d.units.filter((u) => passing.has(u.communityId) && unitPassesOwn(u, f, d, opts));
}

export function filterCommunities(f: Filters, d: Data): Community[] {
  return d.communities.filter((c) => communityPasses(c, f, d));
}

/** 楼盘、楼栋两个筛选项的选项随其它条件变化 */
export function dynamicOptions(key: string, f: Filters, d: Data): Option[] {
  const passing = filterCommunities(f, d);
  if (key === "project") return passing.map((c) => ({ value: c.id, label: `${c.name}（${c.zone}）` }));
  if (key === "building") {
    const projects = get(f, "project");
    const ids = new Set(passing.map((c) => c.id));
    const seen = new Set<string>();
    return d.units
      .filter((u) => ids.has(u.communityId) && (projects.length === 0 || projects.includes(u.communityId)))
      .map(buildingKey)
      .filter((b) => !seen.has(b) && seen.add(b))
      .map((b) => ({ value: b, label: b }));
  }
  return [];
}

export function optionsFor(def: FilterDef, f: Filters, d: Data): Option[] {
  // 片区随数据增减（AI 引擎可新增片区），不再用 V12 写死的选项
  if (def.key === "zone") return d.zones.map((z) => ({ value: z.name, label: z.name }));
  return def.key === "project" || def.key === "building" ? dynamicOptions(def.key, f, d) : staticOptions(def);
}

/** 已生效的筛选条件数（不含默认值） */
export function activeCount(f: Filters): number {
  let n = f.maxPrice < MAX_PRICE.max ? 1 : 0;
  for (const def of FILTERS) {
    const v = get(f, def.key);
    const dflt = DEFAULT_SELECTION[def.key] ?? [];
    if (v.length && v.join("|") !== dflt.join("|")) n++;
  }
  return n;
}
