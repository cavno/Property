// 数据入口：把 data/*.json 读进来，提供带索引的只读数据集。
import zonesJson from "../../data/zones.json";
import schoolsJson from "../../data/schools.json";
import communitiesJson from "../../data/communities.json";
import unitsJson from "../../data/units.json";
import glossaryJson from "../../data/glossary.json";
import configJson from "../../data/config.json";
import type { Community, School, Unit, Zone, WeightKey } from "./schema";

export type { Community, School, Unit, Zone, WeightKey };

export interface Data {
  zones: Zone[];
  schools: School[];
  communities: Community[];
  units: Unit[];
  zoneById: Map<string, Zone>;
  schoolById: Map<string, School>;
  communityById: Map<string, Community>;
  unitById: Map<string, Unit>;
}

export function buildData(zones: Zone[], schools: School[], communities: Community[], units: Unit[]): Data {
  return {
    zones: [...zones].sort((a, b) => a.order - b.order),
    schools,
    communities,
    units,
    zoneById: new Map(zones.map((z) => [z.id, z])),
    schoolById: new Map(schools.map((s) => [s.id, s])),
    communityById: new Map(communities.map((c) => [c.id, c])),
    unitById: new Map(units.map((u) => [u.id, u])),
  };
}

// JSON 在 npm run validate / 测试中已用 zod 校验，这里直接断言类型，避免把 zod 打进前端包
export const data: Data = buildData(
  zonesJson.zones as Zone[],
  schoolsJson.schools as School[],
  communitiesJson.communities as Community[],
  unitsJson.units as Unit[],
);

export const resilienceLaws = zonesJson.resilienceLaws;
export const cityBaseline = schoolsJson.cityBaseline;
export const glossary = glossaryJson.sections;
export const defaultCompareIds = unitsJson.defaultCompareIds;
export const weightConfig = configJson.weights as { key: WeightKey; label: string; min: number; max: number; default: number }[];
export const filterOptionsRaw = configJson.filterOptions as Record<string, { value: string; label: string; default?: boolean }[]>;
/** 各数据文件中最近一次更新日期（AI 引擎写入 _meta.updatedAt；没有则用原始数据年份） */
const metas = [zonesJson._meta, schoolsJson._meta, communitiesJson._meta, unitsJson._meta] as { updatedAt?: string; dataAsOf: string }[];
export const dataUpdatedAt = metas.map((m) => m.updatedAt).filter(Boolean).sort().at(-1) ?? metas[0].dataAsOf;
