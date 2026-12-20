import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { twoSides } from "@vaportown/textmock-links";

const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const demo = readFileSync(new URL("../examples/story.txt", import.meta.url), "utf8");
const unpack = link => JSON.parse(inflateRawSync(Buffer.from(link.hash.slice(3), "base64url")));

test("the README opens both views of the shipped example and only those demos have labels", () => {
  const views = twoSides(demo);
  const links = [...readme.matchAll(/\[Open (Kit|Jo)’s phone\]\(([^)]+)\)/gu)];
  assert.equal(links.length, 2);
  for (const [i, [, reader, href]] of links.entries()) {
    const link = new URL(href);
    const expected = new URL(views[i].url);
    assert.equal(reader, views[i].reader);
    assert.equal(expected.search, "");
    assert.equal(link.origin, "https://textmock.com");
    assert.equal(link.pathname, "/s");
    assert.equal(link.username + link.password, "");
    assert.deepEqual([...link.searchParams], [
      ["ref", "textmock-links-v1"], ["utm_source", "github"], ["utm_medium", "referral"],
      ["utm_campaign", "textmock-links-v1"], ["utm_content", reader.toLowerCase()]
    ]);
    assert.match(link.hash, /^#1\.[A-Za-z0-9_-]+$/u);
    assert.deepEqual(unpack(link), unpack(expected));
  }
});

test("the documented plain text example is valid and the archive uses this version", () => {
  const script = /```text\n([\s\S]+?)\n```/.exec(readme)?.[1];
  assert.deepEqual(twoSides(script).map(view => view.reader), ["Jo", "Kit"]);
  const {version} = JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));
  const archive = "https://github.com/vaportown/textmock-links/releases/download/v" + version + "/textmock-links.tgz";
  assert.equal(readme.split("\n").find(line => line.startsWith("npm install ")), "npm install " + archive);
});
