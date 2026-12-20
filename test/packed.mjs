// Verify what a user can actually install. No registry, network calls or lifecycle scripts.
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { twoSides } from "@vaportown/textmock-links";

const folder = mkdtempSync(join(tmpdir(), "textmock-links-"));
const run = (program, args, cwd) => execFileSync(program, args, {
  cwd, timeout: 30000, encoding: "utf8",
  env: { ...process.env, npm_config_offline: "true", npm_config_ignore_scripts: "true", npm_config_audit: "false", npm_config_fund: "false" }
});
try {
  const [pack] = JSON.parse(run("npm", ["pack", "--json", "--pack-destination", folder], process.cwd()));
  assert.deepEqual(pack.files.map(file => file.path).sort(), [
    "LICENSE", "README.md", "cli.mjs", "index.d.mts", "index.mjs", "lib/textmock-link.mjs",
    "examples/story.json", "examples/story.ts", "examples/story.txt", "package.json"
  ].sort());
  writeFileSync(join(folder, "package.json"), '{"private":true,"type":"module"}\n');
  run("npm", ["install", "--no-save", join(folder, pack.filename)], folder);
  const expected = twoSides(readFileSync(new URL("../examples/story.txt", import.meta.url), "utf8"));
  const command = join(folder, "node_modules", ".bin", "textmock-links");
  assert.deepEqual(JSON.parse(run(command, ["--demo", "--json"], folder)), expected);
  const demo = 'import { twoSides } from "@vaportown/textmock-links"; console.log(twoSides("A: Morning\\nB: Almost").length)';
  writeFileSync(join(folder, "demo.mjs"), demo);
  assert.equal(run(process.execPath, ["demo.mjs"], folder).trim(), "2");
  console.log("Installed archive, executable and module passed.");
} finally {
  rmSync(folder, { recursive: true, force: true });
}
