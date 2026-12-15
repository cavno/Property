// 数据模型：data/*.json 的唯一类型定义与校验规则。
// 前端（第二步）和 AI 更新引擎（第三步）都从这里导入类型，
// AI 写回的数据必须先通过这里的校验才能合并。
import { z } from "zod";

const Meta = z.object({
  source: z.string(),
  extractedAt: z.string().optional(),
  updatedAt: z.string().optional(),
  dataAsOf: z.string(),
});

const pct = z.number().min(0).max(100);
const score = z.number().int().min(0).max(100);

// ---------- 片区 ----------
// 片区可由 AI 引擎新增，所以不用固定枚举；id 用英文小写短名
export const ZoneId = z.string().regex(/^[a-z][a-z0-9-]*$/);
export const ZoneName = z.string().min(2);

// 每条记录的来源与更新时间（AI 引擎写入；V12 迁移来的数据没有）
const Provenance = {
  updatedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  sources: z.array(z.string()).optional(),
};

const Bullet = z.object({ label: z.string(), text: z.string().min(1) });

export const Zone = z.object({
  id: ZoneId,
  name: ZoneName,
  title: z.string(),
  order: z.number().int(),
  priceCeiling: z.object({ min: z.number().positive(), max: z.number().positive(), unit: z.literal("万/㎡") }),
  highlights: z.array(Bullet).min(1),
  ...Provenance,
});

export const ZonesFile = z.object({
  _meta: Meta,
  zones: z.array(Zone),
  resilienceLaws: z.array(z.object({ title: z.string(), text: z.string() })),
});

// ---------- 学区 ----------
export const SchoolTier = z.enum(["T1_TOP", "T1_5_STRONG", "T2_SOLID"]);
const StageTier = z.enum(["T1", "T1_OR_T2", "T1_5", "T1_5_PLUS_T0", "T2"]);

export const School = z.object({
  id: z.string().regex(/^[A-Z0-9_]+$/),
  name: z.string(),
  shortName: z.string(),
  covers: z.string(),
  systemType: z.string(),
  publicHighRate: pct, // 中考公办普高率 %
  rateRange: z.string(),
  trend3Y: z.array(pct).length(3), // 对应 cityBaseline.years
  top4Rate: pct, // 四大率 %
  top10Rate: pct, // 十大率 %
  cutoffScore: z.string(),
  peerGrade: z.string(),
  lockPolicy: z.string(),
  highlight: z.string(),
  overallTierCode: SchoolTier,
  overallTierBadge: z.string(),
  tierColorClass: z.string(),
  cityRankNote: z.string(),
  primaryTierCode: StageTier,
  primaryTierLabel: z.string(),
  primaryDesc: z.string(),
  middleTierCode: StageTier,
  middleTierLabel: z.string(),
  middleDesc: z.string(),
  ...Provenance,
});

export const SchoolsFile = z.object({
  _meta: Meta,
  schools: z.array(School),
  cityBaseline: z.object({ label: z.string(), years: z.array(z.string()), publicHighRate: z.array(pct) }),
});

// ---------- 楼盘（社区） ----------
export const Community = z.object({
  id: z.string(), // 目前等于楼盘名
  name: z.string(),
  zoneId: ZoneId,
  zone: ZoneName,
  isNewBuild: z.boolean(),
  phaseSummary: z.string(),
  buildYear: z.string(),
  // 建筑新规代际：GEN0 老规高赠送 / GEN1 2014-2022 / GEN2 2023 新规 / GEN3 2024.05 新规
  regGen: z.enum(["GEN0", "GEN1", "GEN2", "GEN3"]),
  regLabel: z.string(),
  usableAvg: z.string(),
  plotRatio: z.number().positive(), // 容积率
  densityGrade: z.enum(["LOW", "MID", "HIGH"]),
  densityLabel: z.string(),
  totalFloors: z.string(),
  elevatorRatio: z.string(),
  buildingSpacing: z.string(),
  parkingRatio: z.number().positive(), // 车位比 1:x
  parkingLabel: z.string(),
  purityGrade: z.enum(["S", "A", "B"]),
  hasResettlement: z.enum(["ZERO", "PHASE_ISOLATED", "MIXED"]), // 回迁房
  hasSubsidized: z.boolean(), // 保障房
  resettlementDetail: z.string(),
  purityLabel: z.string(),
  assetTier: z.enum(["刚需上车", "主流刚改", "品质改善"]),
  residentProfile: z.string(),
  villageGrade: z.enum(["S", "A", "B"]), // 距城中村
  villageDistText: z.string(),
  urbanInterface: z.string(),
  commGrade: z.enum(["S_MALL", "A_STREET"]),
  samWalk: z.boolean(),
  purePodium: z.boolean(),
  podiumType: z.string(),
  supermarketInfo: z.string(),
  wetMarketInfo: z.string(),
  metroMeters: z.number().int().nonnegative(),
  metroStation: z.string(),
  metroDist: z.string(),
  commuteMins: z.number().int().positive(), // 到贝尔路站
  commuteRoute: z.string(),
  tenYearBeta: z.string(),
  resilienceGrade: z.enum(["HIGH", "MID", "LOW"]),
  drawdownPct: pct, // 2021 峰值至今回撤 %
  priceCeilingVerify: z.string(),
  propertyInfo: z.string(),
  schoolKey: z.string(),
  maxFloorNum: z.number().int().positive(),
  elevatorGrade: z.enum(["COMFORT", "BALANCE", "DENSE"]),
  // 以下 5 项由 schoolKey 派生，V12 冗余存储；第二步改为运行时计算
  schoolTierCode: SchoolTier,
  schoolOverallBadge: z.string(),
  primaryTierBadge: z.string(),
  middleTierBadge: z.string(),
  isDualT1: z.boolean(),
  schoolTierSummary: z.string(),
  ...Provenance,
});

export const CommunitiesFile = z.object({ _meta: Meta, communities: z.array(Community) });

// ---------- 户号 ----------
export const Unit = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  communityId: z.string(),
  phase: z.string(),
  building: z.string(),
  unitCode: z.string(),
  layoutType: z.enum(["3室2厅1卫", "3室2厅2卫", "3+1室2厅2卫", "4室2厅2卫", "4室2厅3卫"]),
  structureType: z.enum(["南北通透·板式", "竖厅·动静分区", "大横厅·LDKB一体", "双龙抱珠·零走廊", "三开间朝南"]),
  area: z.number().positive(), // 建面 ㎡
  usableRateNum: pct, // 得房率 %
  usableArea: z.number().positive(), // 套内 ㎡
  orientation: z.enum(["正南", "东南", "西南"]),
  noiseLevel: z.enum(["QUIET", "SUB_ROAD", "MAIN_ROAD"]),
  noiseLabel: z.string(),
  roadDistMeters: z.string(),
  specialNoise: z.string(),
  minPrice: z.number().positive(), // 万
  maxPrice: z.number().positive(), // 万
  priceRange: z.string(),
  twoKidsNote: z.string(),
  scores: z.object({ quiet: score, edu: score, commute: score, space: score, comm: score, asset: score }),
  unitResettleCheck: z.string(),
  unitVillageCheck: z.string(),
  unitCommNoiseCheck: z.string(),
  bldgFloors: z.number().int().positive(),
  bldgElevator: z.string(),
  arterialDistMeters: z.number().nonnegative(),
  acousticGrade: z.enum(["ABSOLUTE_QUIET", "INNER_CANYON_ECHO", "SUB_ROAD", "MAIN_ROAD"]),
  echoNote: z.string().optional(),
  ...Provenance,
});

export const UnitsFile = z.object({
  _meta: Meta,
  units: z.array(Unit),
  defaultCompareIds: z.array(z.string()),
});

// ---------- 百科与配置 ----------
export const GlossaryFile = z.object({
  _meta: Meta,
  sections: z.array(z.object({ order: z.number().int(), title: z.string(), items: z.array(Bullet) })),
});

export const WeightKey = z.enum(["edu", "quiet", "commute", "space", "comm", "asset"]);
export const ConfigFile = z.object({
  _meta: Meta,
  weights: z.array(
    z.object({ key: WeightKey, label: z.string(), min: z.number(), max: z.number(), default: z.number() }),
  ),
  filterOptions: z.record(
    z.string(),
    z.array(z.object({ value: z.string(), label: z.string(), default: z.boolean().optional() })),
  ),
});

export type Zone = z.infer<typeof Zone>;
export type School = z.infer<typeof School>;
export type Community = z.infer<typeof Community>;
export type Unit = z.infer<typeof Unit>;
export type WeightKey = z.infer<typeof WeightKey>;

// ---------- 跨文件一致性 ----------
export interface Dataset {
  zones: z.infer<typeof ZonesFile>;
  schools: z.infer<typeof SchoolsFile>;
  communities: z.infer<typeof CommunitiesFile>;
  units: z.infer<typeof UnitsFile>;
}

/** 返回所有跨文件引用错误；空数组表示通过 */
export function crossCheck(d: Dataset): string[] {
  const errs: string[] = [];
  const dup = (ids: string[], what: string) =>
    ids.filter((x, i) => ids.indexOf(x) !== i).forEach((x) => errs.push(`${what} id 重复: ${x}`));

  const zoneById = new Map(d.zones.zones.map((z) => [z.id, z]));
  const schoolById = new Map(d.schools.schools.map((s) => [s.id, s]));
  const commById = new Map(d.communities.communities.map((c) => [c.id, c]));
  dup(d.zones.zones.map((z) => z.id), "片区");
  dup(d.zones.zones.map((z) => z.name), "片区名称");
  dup(d.schools.schools.map((s) => s.id), "学区");
  dup(d.communities.communities.map((c) => c.id), "楼盘");
  dup(d.units.units.map((u) => u.id), "户号");

  for (const z of d.zones.zones) {
    if (z.priceCeiling.min > z.priceCeiling.max) errs.push(`片区 ${z.name}: 天花板 min > max`);
  }
  for (const c of d.communities.communities) {
    const z = zoneById.get(c.zoneId);
    if (!z) errs.push(`楼盘 ${c.id}: 片区 ${c.zoneId} 不存在`);
    else if (z.name !== c.zone) errs.push(`楼盘 ${c.id}: zone "${c.zone}" 与 zoneId ${c.zoneId} 不符`);
    const s = schoolById.get(c.schoolKey);
    if (!s) errs.push(`楼盘 ${c.id}: 学区 ${c.schoolKey} 不存在`);
    else if (s.overallTierCode !== c.schoolTierCode)
      errs.push(`楼盘 ${c.id}: schoolTierCode ${c.schoolTierCode} 与学区 ${s.id} 的 ${s.overallTierCode} 不一致`);
    if (!d.units.units.some((u) => u.communityId === c.id)) errs.push(`楼盘 ${c.id}: 没有任何户号`);
  }
  for (const u of d.units.units) {
    const c = commById.get(u.communityId);
    if (!c) errs.push(`户号 ${u.id}: 楼盘 ${u.communityId} 不存在`);
    if (u.minPrice > u.maxPrice) errs.push(`户号 ${u.id}: minPrice > maxPrice`);
    if (u.usableArea > u.area) errs.push(`户号 ${u.id}: 套内面积大于建面`);
    const implied = Math.round((u.usableArea / u.area) * 100);
    if (Math.abs(implied - u.usableRateNum) > 2)
      errs.push(`户号 ${u.id}: 得房率 ${u.usableRateNum}% 与面积推算 ${implied}% 相差过大`);
  }
  for (const id of d.units.defaultCompareIds) {
    if (!d.units.units.some((u) => u.id === id)) errs.push(`默认对比户号 ${id} 不存在`);
  }
  return errs;
}
