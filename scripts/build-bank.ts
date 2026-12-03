/**
 * Bundle content/prompts/*.json into content/bank.generated.json, validated.
 * The app imports the bundle so deploys never depend on reading files at runtime.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PromptFileSchema, type PromptFile } from "../src/contracts/prompt";

const dir = join(process.cwd(), "content", "prompts");
const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
const bank: PromptFile[] = [];
const errors: string[] = [];
for (const f of files) {
  const parsed = PromptFileSchema.safeParse(JSON.parse(readFileSync(join(dir, f), "utf8")));
  if (!parsed.success) {
    errors.push(`${f}: ${parsed.error.issues.map((i) => i.message).join("; ")}`);
    continue;
  }
  if (parsed.data.id + ".json" !== f) errors.push(`${f}: id ${parsed.data.id} does not match file name`);
  bank.push(parsed.data);
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
writeFileSync(join(process.cwd(), "content", "bank.generated.json"), JSON.stringify(bank) + "\n");
console.log(`bank: ${bank.length} prompts`);
