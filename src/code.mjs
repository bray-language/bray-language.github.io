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

/** Takes the first characters out of an element, and returns them in the same elements around them. */
function take(node, length) {
  if (node.type === "text") {
    const value = node.value.slice(0, length);
    node.value = node.value.slice(length);

    return { type: "text", value };
  }

  const children = [];

  for (const child of node.children) {
    if (length > 0) {
      const part = take(child, length);
      length -= textOf(part).length;
      children.push(part);
    }
  }

  return { ...node, children };
}

const textOf = (node) => node.value ?? node.children.map(textOf).join("");

/** Makes each line a block of its own. A line that doesn't fit wraps, and the rest of it is indented further. */
const wrapLines = {
  name: "wrap-lines",
  span(node) {
    const [text] = node.children;

    // Browsers would also break a line inside of an arrow, and inside of a word before they do it after a parenthesis.
    node.children = text.value.split(/(->|\((?!\)))/).flatMap((value) => {
      const part = { type: "text", value };

      if (value === "->") {
        return { type: "element", tagName: "span", properties: { class: "together" }, children: [part] };
      }

      return value === "(" ? [part, { type: "element", tagName: "wbr", properties: {}, children: [] }] : part;
    });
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
    // A first word that doesn't fit must not leave its indentation behind on a line of its own.
    for (const line of this.lines) {
      const { children } = take(line, textOf(line).search(/\S/) + 1);

      line.children.unshift({ type: "element", tagName: "span", properties: { class: "together" }, children });
    }

    // The code never scrolls, so it doesn't need to be a stop for the keyboard.
    delete node.properties.tabindex;
  },
};

export const shikiConfig = {
  theme,
  langs: [grammar("src/imported/bray.tmLanguage.json", "bray"), grammar("src/ebnf.tmLanguage.json", "ebnf")],
  transformers: [wrapLines],
};

/** The landing page explains the marks beside its program. In the docs, they would only be in the way. */
export const markedShikiConfig = { ...shikiConfig, transformers: [markDecisions, wrapLines] };
