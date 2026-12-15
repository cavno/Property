// 校验 data/*.json：字段类型 + 跨文件引用。用法：npm run validate
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import {
  ZonesFile, SchoolsFile, CommunitiesFile, UnitsFile, GlossaryFile, ConfigFile, crossCheck,
} from "../src/data/schema";

const dir = join(import.meta.dirname, "..", "data");
let failed = false;

function load<T extends z.ZodType>(file: string, schema: T): z.infer<T> {
  const raw = JSON.parse(readFileSync(join(dir, file), "utf8"));
  const r = schema.safeParse(raw);
  if (!r.success) {
    failed = true;
    console.error(`✗ ${file}`);
    for (const issue of r.error.issues) console.error(`   ${issue.path.join(".")}: ${issue.message}`);
    return raw;
  }
  console.log(`✓ ${file}`);
  return r.data;
}

const zones = load("zones.json", ZonesFile);
const schools = load("schools.json", SchoolsFile);
const communities = load("communities.json", CommunitiesFile);
const units = load("units.json", UnitsFile);
load("glossary.json", GlossaryFile);
load("config.json", ConfigFile);

const errs = crossCheck({ zones, schools, communities, units });
if (errs.length) {
  failed = true;
  console.error(`✗ 跨文件检查 ${errs.length} 处问题:`);
  errs.forEach((e) => console.error("   " + e));
} else {
  console.log(`✓ 跨文件检查：${zones.zones.length} 片区 / ${schools.schools.length} 学区 / ${communities.communities.length} 楼盘 / ${units.units.length} 户号`);
}
process.exit(failed ? 1 : 0);
