import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { CommunitiesFile, ConfigFile, GlossaryFile, SchoolsFile, UnitsFile, ZonesFile, crossCheck } from "../src/data/schema";

const load = (f: string) => JSON.parse(readFileSync(join(import.meta.dirname, "..", "data", f), "utf8"));

it("data/*.json 通过模型校验与跨文件检查", () => {
  const zones = ZonesFile.parse(load("zones.json"));
  const schools = SchoolsFile.parse(load("schools.json"));
  const communities = CommunitiesFile.parse(load("communities.json"));
  const units = UnitsFile.parse(load("units.json"));
  GlossaryFile.parse(load("glossary.json"));
  ConfigFile.parse(load("config.json"));
  expect(crossCheck({ zones, schools, communities, units })).toEqual([]);
});
