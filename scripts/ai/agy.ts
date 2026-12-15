// 调用 Antigravity CLI（agy）的无头模式。
// 文档：https://antigravity.google/docs/cli/headless
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

export interface AgyOptions {
  prompt: string;
  schemaFile: string;
  runDir: string;
  model?: string;
  extraArgs?: string[];
}

/** Windows 命令行长度上限约 32K 字符，超出时改为让 agy 读取提示词文件 */
const MAX_ARG_CHARS = 28000;

export function buildAgyArgs(o: AgyOptions): string[] {
  let prompt = o.prompt;
  if (prompt.length > MAX_ARG_CHARS) {
    const file = join(o.runDir, "prompt.md");
    writeFileSync(file, o.prompt);
    prompt = `请完整阅读文件 ${file} 并严格按其中的要求完成任务，最终只输出符合 JSON Schema 的结果。`;
  }
  const args = ["-p", prompt, "--output-format", "json", "--json-schema", o.schemaFile];
  if (o.model) args.push("--model", o.model);
  return [...args, ...(o.extraArgs ?? [])];
}

export function runAgy(o: AgyOptions): Promise<unknown> {
  const bin = process.env.AGY_BIN || "agy";
  const args = buildAgyArgs(o);
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { stdio: ["ignore", "pipe", "pipe"], shell: process.platform === "win32" && !process.env.AGY_BIN });
    let out = "";
    let err = "";
    child.stdout.on("data", (b) => (out += b));
    child.stderr.on("data", (b) => {
      err += b;
      process.stderr.write(b);
    });
    child.on("error", (e) =>
      reject(
        (e as NodeJS.ErrnoException).code === "ENOENT"
          ? new Error(`找不到 ${bin}。请先安装 Antigravity CLI：https://antigravity.google/product/antigravity-cli ，或用 AGY_BIN 指定路径`)
          : e,
      ),
    );
    child.on("close", (code) => {
      writeFileSync(join(o.runDir, "agy-stderr.log"), err);
      if (code !== 0) return reject(new Error(`agy 退出码 ${code}，详见 agy-stderr.log`));
      try {
        const res = JSON.parse(out);
        if (res.status && res.status !== "SUCCESS") return reject(new Error(`agy 状态 ${res.status}：${res.error ?? ""}`));
        resolve(res);
      } catch {
        resolve(out); // 非 JSON 时交给上层从文本里找
      }
    });
  });
}
