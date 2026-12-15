// 四个 AI 命令：各自的改动范围（Policy）和提示词组装。
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Dataset, Policy } from "./engine";

const PROMPT_DIR = join(import.meta.dirname, "..", "..", "ai", "prompts");
const COMMUTE_TARGET = "坂田贝尔路地铁站（10号线）";

const ENUM_GUIDE = `- regGen 建筑新规代际：GEN0 2014 前老规高赠送 / GEN1 2014-2022 传统规 / GEN2 2023 首批新规 / GEN3 2024.05 二批新规
- densityGrade：LOW 容积率≤3.8 / MID ≤4.8 / HIGH 更高
- purityGrade 产权纯度：S 全盘 0 回迁 0 保障 / A 分期隔离或仅含人才房 / B 混合
- hasResettlement 村民回迁房：ZERO 无 / PHASE_ISOLATED 有但分期物理隔离 / MIXED 混杂
- villageGrade 城中村距离：S >500m / A 120~300m 且有山体或宽路隔离 / B 贴临 <50m
- commGrade：S_MALL 下楼即大型商场 / A_STREET 街铺为主
- resilienceGrade 抗跌：HIGH 回撤≤23% 或新规折让 / MID ≤27% / LOW 更深
- elevatorGrade：COMFORT 1梯2户、2梯3户 / BALANCE 2梯4~5户、3梯4户 / DENSE 3梯5~6户
- schoolTierCode / overallTierCode 学区梯队：T1_TOP 第一梯队 / T1_5_STRONG 准一梯队 / T2_SOLID 第二梯队
- primaryTierCode / middleTierCode：T1 / T1_OR_T2 / T1_5 / T1_5_PLUS_T0 / T2
- assetTier：刚需上车 / 主流刚改 / 品质改善
- noiseLevel：QUIET 不临街 / SUB_ROAD 临支路 / MAIN_ROAD 直面主干道或高架铁路
- acousticGrade：ABSOLUTE_QUIET 内园且距干道>180m / INNER_CANYON_ECHO 围合内园 110~170m / SUB_ROAD / MAIN_ROAD
- layoutType：3室2厅1卫 / 3室2厅2卫 / 3+1室2厅2卫 / 4室2厅2卫 / 4室2厅3卫
- structureType：南北通透·板式 / 竖厅·动静分区 / 大横厅·LDKB一体 / 双龙抱珠·零走廊 / 三开间朝南
- orientation：正南 / 东南 / 西南`;

function render(file: string, vars: Record<string, string>): string {
  const fill = (t: string) => t.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? "");
  const common = readFileSync(join(PROMPT_DIR, "_common.md"), "utf8");
  const task = readFileSync(join(PROMPT_DIR, file), "utf8");
  return fill(task) + "\n\n---\n\n" + fill(common);
}

const json = (v: unknown) => "```json\n" + JSON.stringify(v, null, 2) + "\n```";

export interface CommandPlan {
  title: string;
  prompt: string;
  policy: Policy;
}

export interface CommandArgs {
  positional: string[];
  zone?: string;
  note?: string;
  communities?: string;
  today: string;
}

export const COMMANDS = ["add-community", "add-zone", "update-prices", "update-schools"] as const;
export type CommandName = (typeof COMMANDS)[number];

export function plan(cmd: CommandName, a: CommandArgs, d: Dataset): CommandPlan {
  const zones = d.zones.zones;
  const zoneBrief = zones.map((z) => ({ id: z.id, name: z.name, title: z.title, priceCeiling: z.priceCeiling }));
  const schoolBrief = d.schools.schools.map((s) => ({ id: s.id, shortName: s.shortName, covers: s.covers, overallTierCode: s.overallTierCode }));
  const base = { commuteTarget: COMMUTE_TARGET, enumGuide: ENUM_GUIDE, today: a.today };

  if (cmd === "add-community") {
    const name = a.positional[0];
    if (!name) throw new Error("请给出楼盘名，例如：npm run ai -- add-community 华润城润府");
    if (d.communities.communities.some((c) => c.id === name)) throw new Error(`楼盘「${name}」已存在；要更新价格请用 update-prices`);
    const zone = a.zone ? zones.find((z) => z.id === a.zone || z.name === a.zone) : undefined;
    if (a.zone && !zone) throw new Error(`找不到片区「${a.zone}」，可选：${zones.map((z) => z.name).join("、")}`);
    // 示例：同片区（或全部中）各取一个楼盘及其户号，让 AI 对齐格式与评分标尺
    const pool = zone ? d.communities.communities.filter((c) => c.zoneId === zone.id) : d.communities.communities;
    const examples = pool.slice(0, 2).map((c) => ({ community: c, units: d.units.units.filter((u) => u.communityId === c.id).slice(0, 2) }));
    return {
      title: `新增楼盘「${name}」`,
      policy: { patch: {}, create: ["communities", "units", "schools"] },
      prompt: render("add-community.md", {
        ...base,
        name,
        zoneHint: zone ? `用户指定它属于片区「${zone.name}」（id: ${zone.id}）。` : "用户没有指定片区，请根据位置判断属于下面哪个片区。",
        note: a.note ? `用户补充：${a.note}` : "",
        zones: json(zoneBrief),
        schools: json(schoolBrief),
        examples: json(examples),
      }),
    };
  }

  if (cmd === "add-zone") {
    const name = a.positional[0];
    if (!name) throw new Error("请给出片区名，例如：npm run ai -- add-zone 前海");
    if (zones.some((z) => z.name === name)) throw new Error(`片区「${name}」已存在`);
    const names = (a.communities ?? "").split(/[,，、]/).map((s) => s.trim()).filter(Boolean);
    return {
      title: `新增片区「${name}」`,
      policy: { patch: {}, create: names.length ? ["zones", "communities", "units", "schools"] : ["zones"] },
      prompt: render("add-zone.md", {
        ...base,
        name,
        nextOrder: String(Math.max(0, ...zones.map((z) => z.order)) + 1),
        note: a.note ? `用户补充：${a.note}` : "",
        communitiesHint: names.length
          ? `同时把这些楼盘加进来：${names.join("、")}。每个楼盘按“新增楼盘”的要求填一条 communities 记录和 1~3 条 units 记录，zone/zoneId 指向新片区；对口学校不在现有学区列表时在 schools 里新增。\n\n## 现有学区\n${json(schoolBrief)}\n\n## 楼盘与户号示例\n${json({ community: d.communities.communities[0], units: d.units.units.filter((u) => u.communityId === d.communities.communities[0].id).slice(0, 1) })}`
          : "这次只新增片区本身，不要新增楼盘。",
        zones: json(zones.slice(0, 2)),
      }),
    };
  }

  if (cmd === "update-prices") {
    const wanted = a.positional;
    const comms = wanted.length ? d.communities.communities.filter((c) => wanted.includes(c.id)) : d.communities.communities;
    const missing = wanted.filter((w) => !comms.some((c) => c.id === w));
    if (missing.length) throw new Error(`找不到楼盘：${missing.join("、")}`);
    const current = comms.map((c) => ({
      id: c.id,
      zone: c.zone,
      drawdownPct: c.drawdownPct,
      priceCeilingVerify: c.priceCeilingVerify,
      resilienceGrade: c.resilienceGrade,
      units: d.units.units
        .filter((u) => u.communityId === c.id)
        .map((u) => ({ id: u.id, building: u.building, layoutType: u.layoutType, area: u.area, minPrice: u.minPrice, maxPrice: u.maxPrice, priceRange: u.priceRange })),
    }));
    const zoneIds = new Set(comms.map((c) => c.zoneId));
    return {
      title: `更新价格（${wanted.length ? wanted.join("、") : `全部 ${comms.length} 个楼盘`}）`,
      policy: {
        patch: { units: ["minPrice", "maxPrice", "priceRange"], communities: ["drawdownPct", "priceCeilingVerify", "resilienceGrade"], zones: ["priceCeiling"] },
        create: [],
      },
      prompt: render("update-prices.md", {
        ...base,
        scope: wanted.length ? wanted.join("、") : `全部 ${comms.length} 个楼盘`,
        current: json({ communities: current, zones: zoneBrief.filter((z) => zoneIds.has(z.id)) }),
      }),
    };
  }

  // update-schools
  const fields = ["publicHighRate", "rateRange", "trend3Y", "top4Rate", "top10Rate", "cutoffScore", "cityRankNote", "lockPolicy", "highlight", "peerGrade", "overallTierCode", "overallTierBadge", "primaryTierCode", "primaryTierLabel", "middleTierCode", "middleTierLabel"];
  const wanted = a.positional;
  const schools = wanted.length ? d.schools.schools.filter((s) => wanted.includes(s.id) || wanted.includes(s.shortName)) : d.schools.schools;
  if (wanted.length && schools.length === 0) throw new Error(`找不到学区：${wanted.join("、")}；可用 id：${d.schools.schools.map((s) => s.id).join(", ")}`);
  return {
    title: `更新学区（${wanted.length ? schools.map((s) => s.shortName).join("、") : `全部 ${schools.length} 个`}）`,
    policy: { patch: { schools: fields }, create: [] },
    prompt: render("update-schools.md", {
      ...base,
      scope: wanted.length ? schools.map((s) => s.shortName).join("、") : `全部 ${schools.length} 个学区`,
      fields: fields.join("、"),
      years: d.schools.cityBaseline.years.join("、"),
      current: json(schools),
    }),
  };
}
