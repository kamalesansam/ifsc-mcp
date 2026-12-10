import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { fileSource } from "./src/node-source.ts";
import { fillSlots, siteSlots } from "./src/site.ts";

// Writes the featured lookup, the steps and the register into the HTML from the dataset in
// public/data (npm run data), so the first view needs no data request.
function dataSlots(): Plugin {
  let slots: Record<string, string> | undefined;
  return {
    name: "ifsc-data-slots",
    async transformIndexHtml(html) {
      slots ??= await siteSlots(fileSource(resolve("public/data")));
      return fillSlots(html, slots);
    },
  };
}

// Preloads the headline face, the largest text on the first screen, by its built file name.
function preloadVoice(): Plugin {
  return {
    name: "preload-voice",
    transformIndexHtml: {
      order: "post",
      handler(_html, ctx) {
        const file = Object.keys(ctx.bundle ?? {}).find((name) =>
          /libre-caslon-display-latin-400-normal.*\.woff2$/.test(name),
        );
        if (!file) return [];
        return [
          {
            tag: "link",
            attrs: {
              rel: "preload",
              as: "font",
              type: "font/woff2",
              crossorigin: "",
              href: `/ifsc-mcp/${file}`,
            },
            injectTo: "head-prepend",
          },
        ];
      },
    },
  };
}

export default defineConfig({
  base: "/ifsc-mcp/",
  plugins: [dataSlots(), preloadVoice()],
  build: {
    target: "es2023",
    assetsInlineLimit: 0,
    rollupOptions: { input: { main: resolve("index.html"), notfound: resolve("404.html") } },
  },
});
