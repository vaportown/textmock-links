#!/usr/bin/env node
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { LIMITS, twoSides } from "./index.mjs";

const help = `Usage: textmock-links [--dark] [--clock 9:41] [--as NAME | --json] FILE
       textmock-links --demo

Write one "Speaker: message" per line or use a JSON array of { by, text } pairs.
Use - for stdin. --demo uses a short fictional script.
--as NAME prints just one URL. --json prints two objects with reader, contact and url.
Links include the full conversation. Anyone with the link can read it.
`;

async function readScript(path) {
  let stream = process.stdin;
  if (path !== "-") {
    const file = await stat(path);
    if (!file.isFile()) throw new Error("Use a regular file or pass - to read stdin.");
    if (file.size > LIMITS.inputBytes) throw new Error("The file exceeds " + LIMITS.inputBytes + " bytes.");
    stream = createReadStream(path);
  }
  const chunks = [];
  let length = 0;
  for await (const part of stream) {
    length += part.length;
    if (length > LIMITS.inputBytes) throw new Error("Input exceeds " + LIMITS.inputBytes + " bytes.");
    chunks.push(part);
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks));
  } catch {
    throw new Error("Save the script as UTF-8 and try again.");
  }
}

async function main(args) {
  if (!args.length || args.includes("--help") || args.includes("-h")) return help;
  if (Number(process.versions.node.split(".")[0]) < 24) throw new Error("Use Node.js 24 or later.");
  const options = {};
  let path, reader, json = false;
  const seen = new Set();
  const input = value => {
    if (path !== undefined) throw new Error("Choose just one input file, - or --demo.");
    path = value;
  };
  const value = flag => {
    const item = args.shift();
    if (!item || item.startsWith("--")) throw new Error(flag + " needs a value.");
    return item;
  };
  while (args.length) {
    const arg = args.shift();
    if (seen.has(arg)) throw new Error("Use each option once.");
    seen.add(arg);
    if (arg === "--demo") input(new URL("./examples/story.txt", import.meta.url));
    else if (arg === "--dark") options.dark = true;
    else if (arg === "--clock") options.clock = value(arg);
    else if (arg === "--as") reader = value(arg).trim().normalize("NFC");
    else if (arg === "--json") json = true;
    else if (arg.startsWith("-") && arg !== "-") throw new Error("Unknown option. Use --help for usage.");
    else input(arg);
  }
  if (!path) throw new Error("Choose an input file, - or --demo.");
  if (json && reader !== undefined) throw new Error("Choose either --as or --json.");
  const views = twoSides(await readScript(path), options);
  if (reader !== undefined) {
    const chosen = views.find(view => view.reader === reader);
    if (!chosen) throw new Error("The name after --as must match one of the two speakers.");
    return chosen.url + "\n";
  }
  if (json) return JSON.stringify(views, null, 2) + "\n";
  return views.map(({reader, url}) => reader + "\n" + url).join("\n\n") + "\n";
}

try {
  process.stdout.write(await main(process.argv.slice(2)));
} catch (error) {
  // File system messages can contain the input path.
  const message = error.code ? "Could not read the script. Check the file and its permissions." : error.message;
  process.stderr.write("textmock-links: " + message + "\n");
  process.exitCode = 1;
}
