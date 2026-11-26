import type { NextConfig } from "next";
import createMDX from "@next/mdx";
import { BASE_PATH } from "./src/siteConfig";

const nextConfig: NextConfig = {
  output: "export",
  basePath: BASE_PATH,
  // GitHub Pages serves "x/index.html" for "/x/"; a sibling "x.html" + "x/" folder pair is ambiguous there.
  trailingSlash: true,
  images: { unoptimized: true },
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withMDX = createMDX({});

export default withMDX(nextConfig);
