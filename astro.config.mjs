import starlight from "@astrojs/starlight";
import { unified } from "@astrojs/markdown-remark";
import { defineConfig } from "astro/config";
import { shikiConfig } from "./src/code.mjs";
import { docsLinks } from "./src/docs-links.mjs";
import docs from "./src/imported/docs.json" with { type: "json" };

const component = (name) => `./src/components/${name}.astro`;

/** The landing page of a chapter stands first in its group, and the menu uses it as the link of the group. */
const sidebarItem = ({ slug, label, items }) =>
  items ? { label, items: [{ slug, label }, ...items.map(sidebarItem)] } : { slug, label };

export default defineConfig({
  site: "https://bray-language.github.io",
  trailingSlash: "always",
  markdown: { shikiConfig, processor: unified({ remarkPlugins: [docsLinks], smartypants: false }) },
  integrations: [
    starlight({
      title: "Bray",
      description: "Bray is a compiled systems programming language. Nothing important happens by accident.",
      favicon: "/favicon.svg",
      // Until the first release, search engines are asked to stay out. They only see this request if they can load the
      // pages, so a robots.txt file must not keep them away.
      head: [{ tag: "meta", attrs: { name: "robots", content: "noindex" } }],
      customCss: ["./src/styles/fonts.css", "./src/styles/site.css"],
      expressiveCode: false,
      markdown: { headingLinks: false },
      tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 2 },
      sidebar: docs.sections.map(({ label, items }) => ({ label, items: items.map(sidebarItem) })),
      components: {
        ContentPanel: component("ContentPanel"),
        Footer: component("PageEnd"),
        Header: component("Menu"),
        Hero: component("Hero"),
        MarkdownContent: component("MarkdownContent"),
        PageFrame: component("PageFrame"),
        PageSidebar: component("Empty"),
        PageTitle: component("PageTitle"),
        Sidebar: component("Sidebar"),
        ThemeProvider: component("ThemeProvider"),
        TwoColumnContent: component("ContentPanel"),
      },
    }),
  ],
});
