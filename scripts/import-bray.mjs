// Copies the published docs from a checkout of the Bray repository into this site.
//
//   npm run import -- ../bray
//
// A page keeps its path: `docs/language/types.md` becomes `/language/types/`. The title comes from the first heading,
// and the order comes from the contents lists in the docs, so neither is repeated here.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const REPOSITORY = "https://github.com/bray-language/bray";

const SECTIONS = [
  { label: "Learn Bray", folder: "guides/learn-bray", numbered: true, entries: byFileName },
  { label: "Bray for Rust developers", folder: "guides/bray-for-rust-developers", numbered: true, entries: byFileName },
  { label: "Specification", folder: "language", numbered: false, entries: fromContentsLists },
  { label: "Tools", folder: "tools", numbered: false, entries: byFileName },
];

const checkout = process.argv[2];
if (!checkout) {
  throw new Error("Name the folder of a Bray checkout, such as `npm run import -- ../bray`.");
}

const source = path.resolve(checkout, "docs");
const commit = execFileSync("git", ["-C", checkout, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();

const sections = SECTIONS.map((section) => {
  const pages = importFolder(section.folder);

  return {
    label: section.label,
    folder: section.folder,
    numbered: section.numbered,
    items: section.entries(section.folder, pages),
  };
});

fs.mkdirSync("src/imported", { recursive: true });
writeJson("src/imported/docs.json", { repository: REPOSITORY, commit, checkout: path.resolve(checkout), sections });
fs.copyFileSync(
  path.join(checkout, "editors/vscode/syntaxes/bray.tmLanguage.json"),
  "src/imported/bray.tmLanguage.json",
);

/** Copies one folder and returns the titles of its pages by their path below `docs`, without the extension. */
function importFolder(folder) {
  const pages = new Map();
  const target = path.join("src/content/docs", folder);

  fs.rmSync(target, { recursive: true, force: true });
  fs.rmSync(path.join("public", folder), { recursive: true, force: true });

  for (const entry of fs.readdirSync(path.join(source, folder), { recursive: true })) {
    const file = path.posix.join(folder, entry.split(path.sep).join("/"));

    if (path.basename(file) === "AGENTS.md") {
      continue;
    }

    if (file.endsWith(".ebnf")) {
      write(path.join("public", file), fs.readFileSync(path.join(source, file)));
    } else if (file.endsWith(".md")) {
      pages.set(file.slice(0, -".md".length), importPage(file));
    }
  }

  return pages;
}

function importPage(file) {
  const text = fs.readFileSync(path.join(source, file), "utf8").replaceAll("\r\n", "\n");
  const heading = /^# (.+)\n/.exec(text);

  if (!heading) {
    throw new Error(`docs/${file} doesn't start with a title.`);
  }

  // "Bray for Rust developers, part 1: Build an application" stands below the name of the guide in the menu.
  const title = heading[1].replace(/^.+, part \d+: /, "").replaceAll("`", "");
  const frontmatter = [
    "---",
    `title: ${JSON.stringify(title)}`,
    `editUrl: ${REPOSITORY}/edit/develop/docs/${file}`,
    "---",
    "",
  ].join("\n");

  // The specification ends each page with links for readers on GitHub. The menu of the site replaces them.
  const body = text.slice(heading[0].length).replace(/\n## Navigation\n(?:\n|(?:-|  ).*\n)*$/, "\n");

  write(path.join("src/content/docs", file), frontmatter + body);
  return title;
}

function byFileName(_folder, pages) {
  return [...pages].sort(([a], [b]) => a.localeCompare(b, "en")).map(([slug, label]) => ({ slug, label }));
}

/** The index lists the chapters, and each chapter that has a folder lists the pages in it. */
function fromContentsLists(folder, pages) {
  const left = new Map(pages);
  const index = `${folder}/index`;
  left.delete(index);

  const take = (slug) => {
    const label = left.get(slug);
    left.delete(slug);
    return { slug, label };
  };

  const chapters = linkedPages(index).filter((slug) => left.has(slug)).map(take);

  for (const chapter of chapters) {
    const sections = linkedPages(chapter.slug).filter((slug) => slug.startsWith(`${chapter.slug}/`) && left.has(slug));

    if (sections.length > 0) {
      chapter.items = sections.map(take);
    }
  }

  // A page that no contents list names, such as the specification conventions, still needs a place in the menu.
  return [...chapters, ...[...left.keys()].map(take)];
}

function linkedPages(slug) {
  const text = fs.readFileSync(path.join(source, `${slug}.md`), "utf8");
  const links = text.matchAll(/^(?:-|\d+\.) \[[^\]]+\]\(([^)#]+)\.md\)/gm);

  return [...new Set([...links].map(([, target]) => path.posix.join(path.posix.dirname(slug), target)))];
}

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function writeJson(file, value) {
  write(file, `${JSON.stringify(value, null, 2)}\n`);
}
