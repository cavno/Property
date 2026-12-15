// 测试用“标准答案”：直接从 legacy/V12.html 取出原版筛选与评分函数的源码，
// 在 node 里运行，用桩替代 DOM。新版逻辑必须与它逐条一致。
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";

const html = readFileSync(join(import.meta.dirname, "..", "legacy", "V12.html"), "utf8");

function slice(from: string, to: string): string {
  const a = html.indexOf(from);
  const b = html.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error(`V12 源码中找不到 ${from}`);
  return html.slice(a, b);
}

const dataSrc = slice("const SCHOOL_DISTRICTS = {", "(function v12CoreEngine");
const logicSrc = slice("function calcWeightedScore", "// 渲染 10 大学区梯队对比表");

export interface V12Scenario {
  selects: Record<string, string[]>; // V12 select id -> 选中值；缺省为 ALL
  maxPrice: number;
  weights: { e: number; q: number; m: number; s: number; c: number; a: number };
}

const script = new vm.Script(`
${dataSrc}
const getMultiValues = (id) => { const v = __sc.selects[id]; return v && v.length ? v : ["ALL"]; };
const document = { getElementById: (id) => ({ value: String(__sc.maxPrice) }) };
function getWeights() {
  const { e, q, m, s, c, a } = __sc.weights;
  const total = q + e + m + s + c + a || 100;
  return { edu: e / total, quiet: q / total, commute: m / total, space: s / total, comm: c / total, asset: a / total };
}
${logicSrc}
const w = getWeights();
const scored = (list) => list.map(u => ({ id: u.id, score: calcWeightedScore(u, w) })).sort((a, b) => b.score - a.score);
__out.passingCommunities = Object.keys(COMMUNITIES_MACRO).filter(isCommunityPassingMacro);
__out.units = scored(getFilteredUnits(false));
__out.top4 = scored(getFilteredUnits(true)).slice(0, 4);
`);

export function runV12(sc: V12Scenario) {
  const out: { passingCommunities: string[]; units: { id: string; score: number }[]; top4: { id: string; score: number }[] } =
    { passingCommunities: [], units: [], top4: [] };
  script.runInNewContext({ __sc: sc, __out: out });
  return out;
}
