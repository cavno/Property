import { describe, expect, it } from "vitest";
import { applyChanges, formatDiff, type ChangeSet, type Policy } from "../scripts/ai/engine";
import { COMMANDS, plan } from "../scripts/ai/commands";
import { buildAgyArgs } from "../scripts/ai/agy";
import { extractChangeSet, loadDataset } from "../scripts/ai/cli";

const base = loadDataset();
const TODAY = "2026-12-15";
const PRICES: Policy = {
  patch: { units: ["minPrice", "maxPrice", "priceRange"], communities: ["drawdownPct", "priceCeilingVerify", "resilienceGrade"], zones: ["priceCeiling"] },
  create: [],
};
const ADD: Policy = { patch: {}, create: ["communities", "units", "schools"] };
const cs = (changes: ChangeSet["changes"], sources: ChangeSet["sources"] = []): ChangeSet => ({ summary: "测试", changes, sources, warnings: [] });

const u0 = base.units.units.find((u) => u.id === "jkhc-6-89")!; // priceRange 带括号备注
const c0 = base.communities.communities[0];

describe("applyChanges", () => {
  it("改价格：逐字段差异、文案同步、来源与更新时间", () => {
    const r = applyChanges(
      base,
      cs({ units: [{ id: u0.id, minPrice: 330, maxPrice: 365 }] }, [{ target: `units/${u0.id}.minPrice`, url: "https://fdc.zjj.sz.gov.cn/x" }]),
      PRICES,
      TODAY,
    );
    expect(r.errors).toEqual([]);
    expect(r.diff.map((d) => (d.kind === "update" ? d.field : d.kind))).toEqual(["minPrice", "maxPrice"]);
    const u = r.next.units.units.find((x) => x.id === u0.id)!;
    expect(u.priceRange).toBe("330~365 万 (86㎡版308万起)");
    expect(u.updatedAt).toBe(TODAY);
    expect(u.sources).toEqual(["https://fdc.zjj.sz.gov.cn/x"]);
    expect(r.next.units._meta.updatedAt).toBe(TODAY);
    expect(r.next.schools._meta.updatedAt).toBeUndefined();
    // 原数据不被修改
    expect(base.units.units.find((x) => x.id === u0.id)!.minPrice).toBe(u0.minPrice);
    expect(formatDiff(r.diff)).toContain(`${u0.minPrice}  →  330`);
  });

  it("没有来源或变动过大时提醒", () => {
    const r = applyChanges(base, cs({ units: [{ id: u0.id, minPrice: Math.round(u0.minPrice * 1.5) }] }), PRICES, TODAY);
    expect(r.warnings.some((w) => w.includes("没有给出来源"))).toBe(true);
    expect(r.warnings.some((w) => w.includes("请人工核实"))).toBe(true);
  });

  it("越权字段、越权新增、不合法数值都会被拦下", () => {
    expect(applyChanges(base, cs({ units: [{ id: u0.id, layoutType: "4室2厅2卫" }] }), PRICES, TODAY).errors[0]).toContain("不允许修改字段 layoutType");
    expect(applyChanges(base, cs({ units: [{ id: "new-1", minPrice: 1 }] }), PRICES, TODAY).errors[0]).toContain("不允许新增");
    expect(applyChanges(base, cs({ schools: [{ id: "SHENZHONG_LG", publicHighRate: 90 }] }), PRICES, TODAY).errors[0]).toContain("不允许修改学区");
    expect(applyChanges(base, cs({ units: [{ id: u0.id, minPrice: 500, maxPrice: 400 }] }), PRICES, TODAY).errors.join()).toContain("minPrice > maxPrice");
    expect(applyChanges(base, cs({ units: [{ id: u0.id, minPrice: -1 }] }), PRICES, TODAY).errors.join()).toContain("minPrice");
  });

  it("新增楼盘与户号：完整记录通过，缺字段或学区梯队不一致则拒绝", () => {
    const community = { ...c0, id: "测试花园", name: "测试花园" };
    const unit = { ...base.units.units.find((u) => u.communityId === c0.id)!, id: "test-garden-1-89", communityId: "测试花园" };
    const ok = applyChanges(base, cs({ communities: [community], units: [unit] }, [{ target: "communities/测试花园", url: "https://example.org" }]), ADD, TODAY);
    expect(ok.errors).toEqual([]);
    expect(ok.diff.filter((d) => d.kind === "create")).toHaveLength(2);
    expect(ok.next.communities.communities.at(-1)!.sources).toEqual(["https://example.org"]);
    expect(ok.warnings.some((w) => w.includes("户号 test-garden-1-89 没有给出任何来源"))).toBe(true);

    const noUnits = applyChanges(base, cs({ communities: [community] }), ADD, TODAY);
    expect(noUnits.errors.join()).toContain("没有任何户号");

    const badTier = applyChanges(base, cs({ communities: [{ ...community, schoolTierCode: c0.schoolTierCode === "T2_SOLID" ? "T1_TOP" : "T2_SOLID" }], units: [unit] }), ADD, TODAY);
    expect(badTier.errors.join()).toContain("schoolTierCode");

    const { plotRatio: _omit, ...partial } = community;
    expect(applyChanges(base, cs({ communities: [partial], units: [unit] }), ADD, TODAY).errors.join()).toContain("plotRatio");
  });

  it("新增片区后可以在同一批里挂楼盘", () => {
    const zone = { id: "qianhai", name: "前海", title: "前海自贸区", order: 6, priceCeiling: { min: 10, max: 15, unit: "万/㎡" }, highlights: [{ label: "定位", text: "测试" }] };
    const community = { ...c0, id: "测试前海府", name: "测试前海府", zone: "前海", zoneId: "qianhai" };
    const unit = { ...base.units.units[0], id: "qh-test-1-89", communityId: "测试前海府" };
    const r = applyChanges(base, cs({ zones: [zone], communities: [community], units: [unit] }), { patch: {}, create: ["zones", "communities", "units", "schools"] }, TODAY);
    expect(r.errors).toEqual([]);
    expect(r.next.zones.zones).toHaveLength(6);
  });
});

describe("命令与提示词", () => {
  it("四个命令都能生成完整提示词", () => {
    for (const cmd of COMMANDS) {
      const p = plan(cmd, { positional: cmd.startsWith("add") ? ["测试名称"] : [], today: TODAY }, base);
      expect(p.prompt).not.toMatch(/\{\{\w+\}\}/);
      expect(p.prompt).toContain("fdc.zjj.sz.gov.cn");
      expect(p.prompt.length).toBeGreaterThan(500);
    }
  });

  it("参数错误给出中文提示", () => {
    expect(() => plan("add-community", { positional: [c0.id], today: TODAY }, base)).toThrow("已存在");
    expect(() => plan("add-community", { positional: ["x"], zone: "火星", today: TODAY }, base)).toThrow("找不到片区");
    expect(() => plan("update-prices", { positional: ["不存在的盘"], today: TODAY }, base)).toThrow("找不到楼盘");
  });

  it("agy 参数：无头 + JSON 输出 + Schema；超长提示词改走文件", () => {
    const args = buildAgyArgs({ prompt: "hi", schemaFile: "/s.json", runDir: "/tmp", model: "m1" });
    expect(args).toEqual(["-p", "hi", "--output-format", "json", "--json-schema", "/s.json", "--model", "m1"]);
    const long = buildAgyArgs({ prompt: "长".repeat(30000), schemaFile: "/s.json", runDir: "/tmp" });
    expect(long[1]).toContain("/tmp/prompt.md");
  });

  it("从 agy 的各种输出形态里取出结果", () => {
    const body = { summary: "s", changes: {}, sources: [], warnings: [] };
    expect(extractChangeSet({ status: "SUCCESS", structured_output: body })).toEqual(body);
    expect(extractChangeSet({ status: "SUCCESS", response: "结果如下：\n```json\n" + JSON.stringify(body) + "\n```" })).toEqual(body);
    expect(extractChangeSet(body)).toEqual(body);
  });
});
