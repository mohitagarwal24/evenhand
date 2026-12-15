import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";

const root = import.meta.dirname;
const pages = ["index", "markets", "market", "create", "portfolio", "court", "jury", "build", "demo", "deck"];

function partials() {
  const load = (name) => readFileSync(resolve(root, "partials", `${name}.html`), "utf8");
  return {
    name: "evenhand-partials",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const page = html.match(/<body[^>]*data-page="([^"]+)"/)?.[1] ?? "";
        return html.replace(/<!--\s*@(\w+)\s*-->/g, (_, name) =>
          load(name).replace(/data-nav="([^"]+)"/g, (match, target) =>
            target === page ? `${match} aria-current="page"` : match));
      },
    },
  };
}

export default defineConfig({
  plugins: [partials()],
  build: {
    rollupOptions: {
      input: Object.fromEntries(pages.map((page) => [page, resolve(root, `${page}.html`)])),
    },
  },
});
