import docs from "./imported/docs.json" with { type: "json" };

export const REPOSITORY = docs.repository;

const href = (slug) => `/${slug}/`;
const [guide, specification, tools] = docs.sections;

export const GUIDE = href(guide.items[0].slug);
export const SPECIFICATION = href(specification.folder);
export const TOOLS = href(tools.items[0].slug);

/** The part of the docs that a page belongs to, such as the specification. */
export const sectionOf = (id) => docs.sections.find(({ folder }) => id === folder || id.startsWith(`${folder}/`));
