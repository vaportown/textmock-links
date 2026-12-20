import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { encodeLink, LIMITS, parseScript, twoSides } from "@vaportown/textmock-links";

const lines = readFileSync(new URL("../examples/story.txt", import.meta.url), "utf8");
const rows = JSON.parse(readFileSync(new URL("../examples/story.json", import.meta.url), "utf8"));

function payload(input) {
  const url = new URL(input);
  assert.equal(url.origin, "https://textmock.com");
  assert.equal(url.pathname, "/s");
  assert.equal(url.search, "");
  assert.match(url.hash, /^#1\.[A-Za-z0-9_-]+$/u);
  return JSON.parse(inflateRawSync(Buffer.from(url.hash.slice(3), "base64url")));
}

test("each speaker sees the other person's name and their own messages on the right", () => {
  const copy = structuredClone(rows);
  const views = twoSides(copy);
  assert.deepEqual(copy, rows);
  assert.deepEqual(views.map(view => view.reader), ["Kit", "Jo"]);
  assert.deepEqual(views.map(view => view.contact), ["Jo", "Kit"]);
  assert.deepEqual(twoSides(lines), views);
  assert.deepEqual(twoSides(JSON.stringify(rows)), views);
  for (const { reader, contact, url } of views) {
    const doc = payload(url);
    assert.equal(doc.name, contact);
    assert.equal(doc.v, 6);
    assert.equal(doc.dark, false);
    assert.equal(doc.clock, "9:41");
    assert.deepEqual(doc.messages, rows.map(({ by, text }, i) => ({
      id: "m" + (i + 1), from: by === reader ? "me" : "them", text
    })));
  }
});

test("a single perspective uses the same format and works with one line", () => {
  const [first] = twoSides(rows);
  assert.equal(first.url, encodeLink({
    name: "Jo", messages: rows.map(({ by, text }) => ({ from: by === "Kit" ? "me" : "them", text }))
  }));
  assert.equal(payload(encodeLink({ name: "Jo", messages: [{ from: "me", text: "Hello" }] })).messages.length, 1);
});

test("the first colon separates each name from a message, including on Windows", () => {
  const text = "\uFEFF \r\nKit :  https://example.com:123/  \r\n\r\nJo: At 10:11? \rKit: Yes.";
  assert.deepEqual(parseScript(text), [
    { by: "Kit", text: "https://example.com:123/" }, { by: "Jo", text: "At 10:11?" }, { by: "Kit", text: "Yes." }
  ]);
  assert.throws(() => parseScript("\nKit: Fine.\nNo speaker"), /Line 3/);
});

test("JSON preserves newlines, punctuation and Unicode, with consistent speaker names", () => {
  const script = JSON.stringify([
    { by: " Zoë ", text: "Hi!\n🐈" }, { by: "凛", text: "Oui, à demain." }, { by: "Zoe\u0308", text: " #1: () " }
  ]);
  const [a, b] = twoSides(script, { dark: true, clock: "17:03" });
  assert.equal(a.reader, "Zoë");
  assert.equal(b.reader, "凛");
  const doc = payload(a.url);
  assert.equal(doc.dark, true);
  assert.equal(doc.clock, "17:03");
  assert.deepEqual(doc.messages.map(row => row.text), JSON.parse(script).map(row => row.text));
});

test("invalid input never silently changes senders or discards unknown fields", () => {
  for (const invalid of [[], {}, [rows[0]], [null, rows[1]], [{ ...rows[0], by: " " }, rows[1]],
    [...rows, { by: "Zed", text: "What?" }], [...rows, { by: "Kit", text: "   " }],
    [...rows, { by: "Kit", text: "No", extra: 0 }], [...rows, { by: "Kit", text: "\uD800" }],
    [...rows, { by: "Kit\u001b", text: "No" }], new Array(2)]) {
    assert.throws(() => twoSides(invalid));
  }
  const sparse = [{ from: "me", text: "Hello" }, , { from: "them", text: "Hi" }];
  assert.throws(() => encodeLink({ name: "Jo", messages: sparse }), /Missing message 2/);
  assert.throws(() => encodeLink({ name: "Jo", messages: Array(1) }), /Missing message 1/);
  assert.throws(() => twoSides(lines, { dark: "yes" }));
  assert.throws(() => twoSides(lines, { unknown: true }));
  assert.throws(() => twoSides('[{"by":"A","by":"B","text":"Yes"},{"by":"C","text":"No"}]'), /duplicate/);
  assert.throws(() => twoSides('[{"by":"A","text":"Yes"}'), /syntax/);
  assert.throws(() => twoSides("A: Hello\nB: Hello\nC: Hello"), /third speaker/);
});

test("message, name, file and document limits are enforced before returning either view", () => {
  const long = Array.from({ length: LIMITS.messages }, (_, i) => ({ by: i % 2 ? "A" : "B", text: "OK" }));
  assert.equal(payload(twoSides(long)[0].url).messages.length, 120);
  assert.throws(() => twoSides([...long, long[0]]));
  assert.throws(() => twoSides("A".repeat(LIMITS.name + 1) + ": Y\nB: No"));
  assert.throws(() => parseScript(" ".repeat(LIMITS.inputBytes + 1)));
  assert.throws(() => twoSides("A: Yes\nB: " + "x".repeat(LIMITS.text + 1)));
  assert.throws(() => twoSides(long.map(item => ({ ...item, text: "x".repeat(LIMITS.text) }))), /size limit/);
});
