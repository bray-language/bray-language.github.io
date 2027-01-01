import fs from "node:fs";
import path from "node:path";
import docs from "./imported/docs.json" with { type: "json" };

const ROOT = path.resolve("src/content/docs");

/**
 * Turns the relative links of the imported docs into links of this site. Files that the site doesn't show are linked on
 * GitHub, at the commit that the docs come from. A link to a missing file stops the build.
 */
export function docsLinks() {
  return (tree, file) => {
    const page = path.relative(ROOT, file.path).split(path.sep).join("/");
    const imported = docs.sections.some((section) => page.startsWith(`${section.folder}/`));

    if (imported) {
      visit(tree, page);
    }
  };
}

function visit(node, page) {
  if ((node.type === "link" || node.type === "definition") && !/^(?:[a-z]+:|#|\/)/.test(node.url)) {
    node.url = resolve(node.url, page);
  }

  for (const child of node.children ?? []) {
    visit(child, page);
  }
}

function resolve(url, page) {
  const [link, anchor] = url.split("#");
  const target = path.posix.join("docs", path.posix.dirname(page), link);
  const published = target.replace(/^docs\//, "");
  const hash = anchor === undefined ? "" : `#${anchor}`;

  if (target.endsWith(".md") && fs.existsSync(path.join(ROOT, published))) {
    return `/${published.replace(/(?:index)?\.md$/, "").replace(/\/?$/, "/")}${hash}`;
  }

  if (fs.existsSync(path.join("public", published))) {
    return `/${published}`;
  }

  if (fs.existsSync(path.join(docs.checkout, target))) {
    return `${docs.repository}/blob/${docs.commit}/${target}${hash}`;
  }

  throw new Error(`docs/${page} links to ${url}, which doesn't exist.`);
}
