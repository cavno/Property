#!/usr/bin/env node
// 一次性迁移脚本：从 legacy/V12.html 抽取全部数据，写成 data/*.json。
// 用法：node scripts/extract-v12.mjs
// 重复运行结果一致；迁移完成后 data/ 才是唯一数据源，V12.html 只作存档。
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(root, "legacy/V12.html"), "utf8");
const outDir = join(root, "data");
mkdirSync(outDir, { recursive: true });

const SNAPSHOT = { source: "legacy/V12.html", extractedAt: "2026-12-15", dataAsOf: "2026" };

// ---------- 1. 三个 JS 数据常量 ----------
function evalConst(name, open, close) {
  const start = html.indexOf(`const ${name} = ${open}`);
  if (start < 0) throw new Error(`找不到 ${name}`);
  const end = html.indexOf(`\n${close};`, start);
  const literal = html.slice(start + `const ${name} = `.length, end + 2);
  return vm.runInNewContext(`(${literal})`);
}
const SCHOOLS = evalConst("SCHOOL_DISTRICTS", "{", "}");
const COMMUNITIES = evalConst("COMMUNITIES_MACRO", "{", "}");
const UNITS = evalConst("UNITS_DATA", "[", "]");

// ---------- HTML 小工具 ----------
const stripTags = (s) =>
  s.replace(/<[^>]+>/g, "").replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
function sectionHtml(id) {
  const start = html.indexOf(`<section id="${id}"`);
  const end = html.indexOf("</section>", start);
  return html.slice(start, end);
}
// "<strong>• 🏭 产业与技术落地：</strong>正文" -> { label, text }
function parseBullet(pHtml) {
  const text = stripTags(pHtml);
  const m = text.match(/^•\s*(?:\p{Extended_Pictographic}️?\s*)?([^：]+)：\s*(.*)$/u);
  return m ? { label: m[1].trim(), text: m[2].trim() } : { label: "", text };
}

// ---------- 2. 片区（原为 HTML 写死） ----------
// HTML 卡片标题 -> 社区数据里的 zone 字段值
const ZONE_KEYS = [
  { id: "bantian", zone: "坂田片区" },
  { id: "baigelong", zone: "布吉百鸽笼" },
  { id: "shuijing", zone: "水径/石芽岭" },
  { id: "dayun", zone: "龙岗大运" },
  { id: "jingtian", zone: "福田景田" },
];
const sector = sectionHtml("section-sector");
const cardRe = /<span[^>]*>📍 (\d)\. ([^<(]+)\((\d+)盘\)<\/span>\s*<span[^>]*>天花板 ([^<]+)<\/span>\s*<\/div>([\s\S]*?)<\/div>/g;
const zones = [];
for (const m of sector.matchAll(cardRe)) {
  const idx = Number(m[1]) - 1;
  const key = ZONE_KEYS[idx];
  const [lo, hi] = m[4].replace("万/㎡", "").split("~").map(Number);
  const communityCount = Object.values(COMMUNITIES).filter((c) => c.zone === key.zone).length;
  if (communityCount !== Number(m[3])) throw new Error(`片区 ${key.zone} 楼盘数不一致: ${communityCount} vs ${m[3]}`);
  zones.push({
    id: key.id,
    name: key.zone,
    title: m[2].trim(),
    order: idx + 1,
    priceCeiling: { min: lo, max: hi, unit: "万/㎡" },
    highlights: [...m[5].matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((p) => parseBullet(p[1])),
  });
}
if (zones.length !== 5) throw new Error(`片区解析数量异常: ${zones.length}`);
const lawsBlock = sector.slice(sector.indexOf("三大铁律"));
const resilienceLaws = [...lawsBlock.matchAll(/<p><strong>\d\.\s*([^<]+?)：<\/strong>([\s\S]*?)<\/p>/g)].map((m) => ({
  title: m[1].trim(),
  text: stripTags(m[2]),
}));

// ---------- 3. 看房百科 ----------
const glossaryHtml = sectionHtml("section-glossary");
const glossary = [];
const glossRe = /<div class="[^"]*font-bold[^"]*">([①②③④⑤⑥])\s*([^<]+)<\/div>([\s\S]*?)(?=<div class="[^"]*font-bold[^"]*">[①②③④⑤⑥]|<\/details>)/g;
for (const m of glossaryHtml.matchAll(glossRe)) {
  glossary.push({
    order: "①②③④⑤⑥".indexOf(m[1]) + 1,
    title: m[2].trim(),
    // 第③节有个 <p> 未闭合，按 <p 切分更稳
    items: m[3].split(/<p[^>]*>/).slice(1).map((p) => parseBullet(p.replace(/<\/p>[\s\S]*$/, ""))),
  });
}
if (glossary.length !== 6) throw new Error(`百科解析数量异常: ${glossary.length}`);

// ---------- 4. 筛选项选项列表（原为 <select> 写死） ----------
const filterOptions = {};
for (const m of html.matchAll(/<select id="(\w+)"[^>]*>([\s\S]*?)<\/select>/g)) {
  filterOptions[m[1]] = [...m[2].matchAll(/<option value="([^"]*)"([^>]*)>([^<]*)<\/option>/g)].map((o) => ({
    value: o[1],
    label: o[3].trim(),
    ...(/\bselected\b/.test(o[2]) ? { default: true } : {}),
  }));
}

// ---------- 5. 决策权重默认值 ----------
const weightLabels = { wEdu: "edu", wQuiet: "quiet", wCommute: "commute", wSpace: "space", wComm: "comm", wAsset: "asset" };
const weights = [];
for (const [domId, key] of Object.entries(weightLabels)) {
  const input = html.match(new RegExp(`<input id="${domId}" type="range" min="(\\d+)" max="(\\d+)" value="(\\d+)"`));
  const labelM = html.match(new RegExp(`<span[^>]*>([^<]+)</span>\\s*<span id="${domId}Val"`));
  weights.push({ key, label: stripTags(labelM[1]), min: +input[1], max: +input[2], default: +input[3] });
}

// ---------- 6. 规范化并写出 ----------
const schools = Object.entries(SCHOOLS).map(([id, s]) => ({ id, ...s }));
const communities = Object.entries(COMMUNITIES).map(([name, c]) => {
  const zone = ZONE_KEYS.find((z) => z.zone === c.zone);
  return { id: name, name, zoneId: zone.id, ...c };
});
const units = UNITS.map(({ project, ...u }) => ({ id: u.id, communityId: project, ...u }));

const write = (file, body) => {
  writeFileSync(join(outDir, file), JSON.stringify({ _meta: SNAPSHOT, ...body }, null, 2) + "\n");
  console.log(`写出 data/${file}`);
};
write("zones.json", { zones, resilienceLaws });
write("schools.json", {
  schools,
  // 学区趋势图中的全市公办普高基准线（原 initCharts 里写死）
  cityBaseline: { label: "全市公办普高基准线", years: ["2024", "2025", "2026"], publicHighRate: [52.0, 53.0, 53.5] },
});
write("communities.json", { communities });
write("units.json", {
  units,
  // V12 打开时默认放进对比篮的户号
  defaultCompareIds: ["jt-vanke-2-89", "bt-xinyi-5-89", "vanke-3-89", "horoy-6-89", "galaxy-6-89"],
});
write("glossary.json", { sections: glossary });
write("config.json", { weights, filterOptions });
console.log(`片区 ${zones.length} / 学区 ${schools.length} / 楼盘 ${communities.length} / 户号 ${units.length} / 百科 ${glossary.length} 节 / 筛选项 ${Object.keys(filterOptions).length}`);
