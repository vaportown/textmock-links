import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { twoSides } from "@vaportown/textmock-links";

const root = fileURLToPath(new URL("..", import.meta.url));
const fixture = readFileSync(new URL("../examples/story.txt", import.meta.url), "utf8");

function run(args, input = "") {
  const result = spawnSync(process.execPath, ["cli.mjs", ...args], {
    cwd: root, input, encoding: "utf8", timeout: 8000, windowsHide: true
  });
  assert.ifError(result.error);
  return result;
}

test("the help describes the offline demo and warns that the link contains the story", () => {
  const result = run(["--help"]);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /--demo/);
  assert.match(result.stdout, /Anyone with the link/);
});

test("file, stdin, demo and one-speaker output agree with the library", () => {
  const pair = twoSides(fixture);
  for (const args of [["--demo"], ["examples/story.json"], ["examples/story.txt"], ["-"]]) {
    const result = run([...args, "--json"], fixture);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, "");
    assert.deepEqual(JSON.parse(result.stdout), pair);
  }
  const output = run(["--as", "Jo", "--demo"]);
  assert.equal(output.stdout, pair[1].url + "\n");
  const normal = run(["--demo"]);
  assert.equal(normal.stdout, pair.map(item => item.reader + "\n" + item.url).join("\n\n") + "\n");
});

test("options affect both views", () => {
  const result = run(["-", "--json", "--clock", "08:03", "--dark"], fixture);
  assert.deepEqual(JSON.parse(result.stdout), twoSides(fixture, { dark: true, clock: "08:03" }));
});

test("failed input has a useful error and never echoes the script, speaker or path", () => {
  for (const [args, input, reason] of [
    [["-"], "Kit: SENTINEL\nJo: Yes\nMissing speaker", /Line 3/],
    [["-"], Buffer.from([0xff]), /UTF-8/],
    [["-"], '[{"by":"SENTINEL",', /JSON/],
    [["--as", "SENTINEL", "--demo"], "", /match one/],
    [["--as", "SENTINEL", "--json", "--demo"], "", /either/],
    [["--unknown"], "", /Unknown option/],
    [["--clock"], "", /value/],
    [["examples"], "", /regular file/],
    [["SENTINEL.txt"], "", /Could not read/],
    [["examples/story.json", "SENTINEL"], "", /one input/]
  ]) {
    const result = run(args, input);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, reason);
    assert.doesNotMatch(result.stderr, /SENTINEL|https:\/\//);
  }
});
