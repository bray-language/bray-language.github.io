// Checks that every link inside the built site leads to a page, and to a place on it if the link names one.
import fs from "node:fs";
import path from "node:path";

const SITE = "dist";

const pages = new Map(
  fs
    .readdirSync(SITE, { recursive: true })
    .filter((file) => file.endsWith(".html"))
    .map((file) => [file.split(path.sep).join("/"), fs.readFileSync(path.join(SITE, file), "utf8")]),
);
const places = new Map([...pages].map(([file, html]) => [file, new Set(attribute(html, "id"))]));
const broken = [];

for (const [file, html] of pages) {
  for (const href of new Set(attribute(html, "href"))) {
    const url = new URL(href, `https://site/${file.replace(/index\.html$/, "")}`);

    if (url.host !== "site") {
      continue;
    }

    const target = decodeURIComponent(url.pathname).slice(1).replace(/(^|\/)$/, "$1index.html");
    const place = decodeURIComponent(url.hash).slice(1);

    if (!fs.existsSync(path.join(SITE, target)) || (place && !places.get(target)?.has(place))) {
      broken.push(`${file}: ${href}`);
    }
  }
}

if (broken.length > 0) {
  throw new Error(`These links lead nowhere:\n${broken.join("\n")}`);
}

console.log(`Checked the links of ${pages.size} pages.`);

function attribute(html, name) {
  return [...html.matchAll(new RegExp(`<[a-z][^>]*\\s${name}="([^"]*)"`, "g"))].map(([, value]) =>
    value.replaceAll("&amp;", "&").replaceAll("&#38;", "&"),
  );
}
