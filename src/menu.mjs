import docs from "./imported/docs.json" with { type: "json" };

export const REPOSITORY = docs.repository;

const href = (slug) => `/${slug}/`;
const [beginners, rustDevelopers, specification, tools] = docs.sections;

export const LEARN = "/learn/";
export const LEARN_BRAY = guide(beginners);
export const RUST_GUIDE = guide(rustDevelopers);
export const SPECIFICATION = href(specification.folder);
export const TOOLS = href(tools.items[0].slug);

function guide({ label, items }) {
  return { label, href: href(items[0].slug), parts: items.length };
}

/** The part of the docs that a page belongs to, such as the specification. */
export const sectionOf = (id) => docs.sections.find(({ folder }) => id === folder || id.startsWith(`${folder}/`));
