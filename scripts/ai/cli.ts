// AI 更新引擎命令行入口。
//
//   npm run ai -- add-community <楼盘名> [--zone 片区] [--note 补充说明]
//   npm run ai -- add-zone <片区名> [--communities "楼盘A,楼盘B"] [--note 补充说明]
//   npm run ai -- update-prices [楼盘名 ...]      不写楼盘名 = 全部
//   npm run ai -- update-schools [学区id ...]     不写 = 全部
//   npm run ai -- apply <ai-runs/目录 或 changeset.json>   应用之前保存的草稿
//
// 通用选项：
//   --model <名称>      指定 Antigravity 模型（agy models 可列出）
//   --agy-args "<参数>"  原样传给 agy 的额外参数
//   --prompt-only       只生成提示词，不调用 AI（可贴到 Antigravity IDE 里手动跑）
//   --mock <文件>        不调用 AI，直接读取文件中的 AI 输出（测试用）
//   --dry-run           只看差异，不写入
//   --yes               不询问，直接写入
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { createInterface } from "node:readline/promises";
import { z } from "zod";
import { COMMANDS, plan, type CommandName } from "./commands";
import { ChangeSet, applyChanges, formatDiff, type Dataset, type Policy } from "./engine";
import { runAgy } from "./agy";
import { CommunitiesFile, SchoolsFile, UnitsFile, ZonesFile } from "../../src/data/schema";

const ROOT = join(import.meta.dirname, "..", "..");
const DATA = join(ROOT, "data");
const RUNS = join(ROOT, "ai-runs");
const FILES = { zones: "zones.json", schools: "schools.json", communities: "communities.json", units: "units.json" } as const;

function parseArgs(argv: string[]) {
  const positional: string[] = [];
  const opts: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const nextVal = argv[i + 1];
      if (["prompt-only", "dry-run", "yes"].includes(key)) opts[key] = true;
      else if (nextVal !== undefined) (opts[key] = nextVal), i++;
      else throw new Error(`参数 ${a} 缺少取值`);
    } else positional.push(a);
  }
  return { cmd: positional.shift(), positional, opts };
}

export function loadDataset(dir = DATA): Dataset {
  const read = (f: string) => JSON.parse(readFileSync(join(dir, f), "utf8"));
  return {
    zones: ZonesFile.parse(read(FILES.zones)),
    schools: SchoolsFile.parse(read(FILES.schools)),
    communities: CommunitiesFile.parse(read(FILES.communities)),
    units: UnitsFile.parse(read(FILES.units)),
  };
}

function saveDataset(d: Dataset, changed: Set<keyof Dataset>, dir = DATA) {
  for (const k of changed) writeFileSync(join(dir, FILES[k]), JSON.stringify(d[k], null, 2) + "\n");
}

const today = () => new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10); // 北京时间日期
const stamp = () => new Date().toISOString().replace(/[-:]/g, "").replace(/\..*/, "").replace("T", "-");

/** 从 AI 原始输出里取出变更集：优先 structured_output，其次 response 里的 JSON */
export function extractChangeSet(raw: unknown): unknown {
  if (raw && typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    if (o.structured_output) return o.structured_output;
    if ("changes" in o) return o;
    if (typeof o.response === "string") return extractChangeSet(o.response);
  }
  if (typeof raw === "string") {
    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
    const text = fenced ? fenced[1] : raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1);
    return JSON.parse(text);
  }
  throw new Error("无法从 AI 输出中找到 JSON 结果");
}

async function confirm(q: string) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const ans = (await rl.question(q)).trim().toLowerCase();
  rl.close();
  return ans === "y" || ans === "yes" || ans === "是";
}

async function review(base: Dataset, csRaw: unknown, policy: Policy, runDir: string, opts: Record<string, string | boolean>) {
  const parsed = ChangeSet.safeParse(csRaw);
  if (!parsed.success) {
    console.error("✗ AI 输出不符合约定格式：");
    for (const i of parsed.error.issues) console.error(`   ${i.path.join(".")}: ${i.message}`);
    return 1;
  }
  const cs = parsed.data;
  writeFileSync(join(runDir, "changeset.json"), JSON.stringify(cs, null, 2) + "\n");
  writeFileSync(join(runDir, "policy.json"), JSON.stringify(policy, null, 2) + "\n");
  const r = applyChanges(base, cs, policy, today());
  const diffText = formatDiff(r.diff);
  writeFileSync(join(runDir, "diff.txt"), diffText + "\n");

  console.log(`\n■ AI 总结：${cs.summary}\n`);
  console.log("■ 改动：");
  console.log(diffText);
  if (cs.sources.length) {
    console.log("\n■ 来源：");
    for (const s of cs.sources) console.log(`   ${s.target}  ${s.url}${s.note ? `（${s.note}）` : ""}`);
  }
  if (r.warnings.length) {
    console.log("\n■ 需要留意：");
    for (const w of r.warnings) console.log(`   ⚠ ${w}`);
  }
  console.log(`\n草稿已保存：${relative(ROOT, runDir)}/`);
  if (r.errors.length) {
    console.error("\n✗ 校验未通过，未写入数据：");
    for (const e of r.errors) console.error(`   ${e}`);
    console.error("\n可以修改草稿里的 changeset.json 后运行：npm run ai -- apply " + relative(ROOT, runDir));
    return 1;
  }
  if (r.diff.length === 0) return 0;
  if (opts["dry-run"]) {
    console.log("\n（--dry-run：未写入）");
    return 0;
  }
  if (!opts.yes && !(await confirm(`\n确认写入以上 ${r.diff.length} 项改动？(y/N) `))) {
    console.log("已取消，数据未改动。");
    return 0;
  }
  saveDataset(r.next, new Set(r.diff.map((d) => d.collection)));
  console.log("✓ 已写入 data/。运行 npm run dev 查看效果，确认后提交到 git。");
  return 0;
}

export async function main(argv: string[]): Promise<number> {
  const { cmd, positional, opts } = parseArgs(argv);
  const base = loadDataset();

  if (cmd === "apply") {
    const target = positional[0];
    if (!target) throw new Error("请给出草稿目录或 changeset.json 路径");
    const isDir = statSync(target).isDirectory();
    const runDir = isDir ? target : dirname(target);
    const cs = JSON.parse(readFileSync(isDir ? join(target, "changeset.json") : target, "utf8"));
    const policyFile = join(runDir, "policy.json");
    if (!existsSync(policyFile)) throw new Error("草稿目录里缺少 policy.json，无法确定允许的改动范围");
    return review(base, cs, JSON.parse(readFileSync(policyFile, "utf8")), runDir, opts);
  }

  if (!cmd || !(COMMANDS as readonly string[]).includes(cmd)) {
    console.log(`用法：npm run ai -- <${COMMANDS.join(" | ")} | apply> [参数]\n详见 docs/AI更新引擎.md`);
    return cmd ? 1 : 0;
  }

  const p = plan(cmd as CommandName, {
    positional,
    zone: opts.zone as string | undefined,
    note: opts.note as string | undefined,
    communities: opts.communities as string | undefined,
    today: today(),
  }, base);

  const runDir = join(RUNS, `${stamp()}-${cmd}`);
  mkdirSync(runDir, { recursive: true });
  const schemaFile = join(runDir, "schema.json");
  writeFileSync(join(runDir, "prompt.md"), p.prompt);
  writeFileSync(schemaFile, JSON.stringify(z.toJSONSchema(ChangeSet), null, 2));
  writeFileSync(join(runDir, "policy.json"), JSON.stringify(p.policy, null, 2) + "\n");
  console.log(`■ ${p.title}`);

  if (opts["prompt-only"]) {
    console.log(`提示词：${relative(ROOT, runDir)}/prompt.md\n输出格式：${relative(ROOT, runDir)}/schema.json`);
    console.log(`拿到 AI 输出后，存为 ${relative(ROOT, runDir)}/changeset.json，再运行：npm run ai -- apply ${relative(ROOT, runDir)}`);
    return 0;
  }

  let raw: unknown;
  if (typeof opts.mock === "string") {
    raw = JSON.parse(readFileSync(opts.mock, "utf8"));
  } else {
    console.log("正在调用 Antigravity CLI（联网查询可能需要几分钟）…");
    raw = await runAgy({
      prompt: p.prompt,
      schemaFile,
      runDir,
      model: opts.model as string | undefined,
      extraArgs: typeof opts["agy-args"] === "string" ? (opts["agy-args"] as string).split(/\s+/).filter(Boolean) : [],
    });
  }
  writeFileSync(join(runDir, "response.json"), JSON.stringify(raw, null, 2));
  let cs: unknown;
  try {
    cs = extractChangeSet(raw);
  } catch (e) {
    console.error(`✗ ${(e as Error).message}；原始输出见 ${relative(ROOT, runDir)}/response.json`);
    return 1;
  }
  return review(base, cs, p.policy, runDir, opts);
}

if (process.argv[1] && import.meta.filename === process.argv[1]) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (e) => {
      console.error(`✗ ${(e as Error).message}`);
      process.exit(1);
    },
  );
}
