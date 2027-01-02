// Code looks the same on the landing page and in the docs, so both take it from here.
import fs from "node:fs";

const grammar = (file, name) => ({ ...JSON.parse(fs.readFileSync(file, "utf8")), name });

/** Parts of a Bray program that state what may change, what a function needs, and what it promises. */
const DECISION = /&?\bmut\b|\b(?:requires|ensures)\s*\(/g;

const theme = {
  name: "bray",
  type: "dark",
  fg: "var(--ink)",
  bg: "var(--snippet)",
  settings: [
    { scope: ["keyword", "storage"], settings: { foreground: "var(--keyword)" } },
    { scope: ["keyword.operator", "storage.type.numeric"], settings: { foreground: "var(--ink)" } },
  ],
};

/** Marks the decisions in Bray code. */
const markDecisions = {
  name: "mark-decisions",
  preprocess(code, options) {
    if (options.lang !== "bray") {
      return;
    }

    // A word in a comment or a string isn't a decision. Blanks keep every position as it is.
    const plain = code.replace(/\/\/.*|"(?:[^"\\\n]|\\.)*"/g, (text) => " ".repeat(text.length));
    options.decorations ??= [];

    for (const match of plain.matchAll(DECISION)) {
      const end = match[0].endsWith("(") ? closing(plain, match.index + match[0].length) : match.index + match[0].length;
      let start = match.index;

      // Each line gets its own mark, so that the indentation stays unmarked.
      for (const line of code.slice(match.index, end).split("\n")) {
        const indent = line.length - line.trimStart().length;

        if (line.trim()) {
          options.decorations.push({ start: start + indent, end: start + line.length, properties: { class: "mark" } });
        }

        start += line.length + 1;
      }
    }
  },
};

function closing(code, start) {
  let depth = 1;

  for (let at = start; at < code.length; at += 1) {
    depth += { "(": 1, ")": -1 }[code[at]] ?? 0;

    if (depth === 0) {
      return at + 1;
    }
  }

  return code.length;
}

/** Makes each line a block of its own. A line that doesn't fit wraps, and the rest of it is indented further. */
const wrapLines = {
  name: "wrap-lines",
  span(node) {
    const [text] = node.children;

    // Browsers would also break a line inside of an arrow.
    node.children = text.value.split(/(->)/).map((value) =>
      value === "->"
        ? { type: "element", tagName: "span", properties: { class: "arrow" }, children: [{ type: "text", value }] }
        : { type: "text", value },
    );
  },
  line(node, number) {
    const text = this.source.split("\n")[number - 1] ?? "";
    const indent = text.length - text.trimStart().length + 4;

    node.properties.style = `--indent: ${indent}ch`;
    node.children.push({ type: "text", value: "\n" });
  },
  code(node) {
    node.children = node.children.filter((child) => child.type !== "text");
  },
  pre(node) {
    // The code never scrolls, so it doesn't need to be a stop for the keyboard.
    delete node.properties.tabindex;
  },
};

export const shikiConfig = {
  theme,
  langs: [grammar("src/imported/bray.tmLanguage.json", "bray"), grammar("src/ebnf.tmLanguage.json", "ebnf")],
  transformers: [markDecisions, wrapLines],
};
