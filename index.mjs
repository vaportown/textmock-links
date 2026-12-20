import { LIMITS, encodeLink as encode, parseInput } from "./lib/textmock-link.mjs";

export { LIMITS };

/** Sparse arrays would otherwise produce a link with null messages the editor cannot open. */
export function encodeLink(input) {
  const messages = input?.messages;
  if (Array.isArray(messages) && messages.length <= LIMITS.messages) {
    for (let i = 0; i < messages.length; i++) {
      if (!Object.hasOwn(messages, i)) throw new Error("Missing message " + (i + 1) + ".");
    }
  }
  return encode(input);
}

function name(value, where) {
  if (typeof value === "string" && value.isWellFormed() &&
      !/[\p{Cc}\p{Bidi_Control}\u2028\u2029]/u.test(value)) {
    const normalized = value.trim().normalize("NFC");
    if (normalized && normalized.length <= LIMITS.name) return normalized;
  }
  throw new Error(where + " needs a speaker name of 1 to " + LIMITS.name + " characters.");
}

function checked(lines) {
  if (!Array.isArray(lines) || !lines.length || lines.length > LIMITS.messages) {
    throw new Error("Use 1 to " + LIMITS.messages + " messages.");
  }
  const names = new Set();
  const result = Array.from(lines, (line, i) => {
    const where = "Message " + (i + 1);
    if (typeof line !== "object" || line === null || Array.isArray(line) ||
        !Object.hasOwn(line, "by") || !Object.hasOwn(line, "text") || Object.keys(line).length !== 2) {
      throw new Error(where + " needs exactly two fields, by and text.");
    }
    const by = name(line.by, where);
    names.add(by);
    if (names.size > 2) throw new Error(where + " introduces a third speaker. Check the two names.");
    const text = line.text;
    if (typeof text !== "string" || !text.trim() || !text.isWellFormed() ||
        text.length > LIMITS.text || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(text)) {
      throw new Error(where + " needs 1 to " + LIMITS.text + " characters of text.");
    }
    return { by, text };
  });
  if (names.size !== 2) throw new Error("Use exactly two speakers. Give each at least one message.");
  return result;
}

/** Parse either a JSON array of { by, text } pairs or one "Speaker: message" per line. */
export function parseScript(source) {
  if (typeof source !== "string" || Buffer.byteLength(source) > LIMITS.inputBytes) {
    throw new Error("Use a text or JSON script of at most " + LIMITS.inputBytes + " bytes.");
  }
  source = source.replace(/^\uFEFF/, "");
  if (/^\s*[\[{]/u.test(source)) {
    let parsed;
    try {
      parsed = parseInput(source);
    } catch {
      throw new Error("Check the JSON syntax and remove duplicate fields.");
    }
    return checked(parsed);
  }

  const messages = [];
  let number = 0;
  for (const match of source.matchAll(/[^\r\n]*(?:\r\n?|\n|$)/g)) {
    number++;
    const line = match[0].trim();
    if (!line) continue;
    const split = line.indexOf(":");
    if (split < 1 || !line.slice(split + 1).trim()) {
      throw new Error("Line " + number + " needs a speaker, a colon and a message.");
    }
    if (messages.length >= LIMITS.messages) throw new Error("Use up to " + LIMITS.messages + " messages.");
    messages.push({ by: line.slice(0, split), text: line.slice(split + 1).trim() });
  }
  return checked(messages);
}

/** Create links in order of first appearance. The phone shows the other person's name. */
export function twoSides(script, options = {}) {
  const lines = typeof script === "string" ? parseScript(script) : checked(script);
  if (!options || typeof options !== "object" || Array.isArray(options) ||
      Object.keys(options).some(key => key !== "dark" && key !== "clock")) {
    throw new Error("The supported options are dark and clock.");
  }
  const readers = [...new Set(lines.map(line => line.by))];
  return readers.map((reader, i) => {
    const contact = readers[1 - i];
    const messages = lines.map(({ by, text }) => ({ from: by === reader ? "me" : "them", text }));
    const url = encodeLink({ name: contact, messages, dark: options.dark, clock: options.clock });
    return { reader, contact, url };
  });
}
