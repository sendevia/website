import { defineConfig } from "vitepress";
import packageJson from "../package.json" with { type: "json" };

import type { ThemeConfig } from "../types/types.ts";

import { align } from "@mdit/plugin-align";
import { anchor } from "./theme/utils/mdCustomAnchor.ts";
import { footnote } from "@mdit/plugin-footnote";
import { imgMark } from "@mdit/plugin-img-mark";
import { sectionWrapper } from "./theme/utils/mdSectionWrapper.ts";
import { symbol } from "./theme/utils/mdSymbol.ts";
import { tab } from "@mdit/plugin-tab";
import { table } from "./theme/utils/mdTable.ts";
import { tasklist } from "@mdit/plugin-tasklist";

export default defineConfig<ThemeConfig>({
  base: "/",
  cleanUrls: true,
  rewrites: {
    "posts/index.md": "index.md",
    "posts/tools/index.md": "tools/index.md",
  },
  lang: "zh-CN",
  title: "sendevia 的小站",
  titleTemplate: ":title",
  description: "随便写写的博客",
  srcExclude: ["AGENTS.md"],
  markdown: {
    attrs: {
      allowedAttributes: ["id", "class"],
    },
    cjkFriendlyEmphasis: true,
    codeCopyButtonTitle: "复制代码",
    config(md) {
      md.use(align);
      md.use(anchor, { levels: [1, 2, 3, 4] });
      md.use(footnote);
      md.use(imgMark);
      md.use(sectionWrapper);
      md.use(symbol);
      md.use(tab, { name: "tabs" });
      md.use(table);
      md.use(tasklist, { label: true });
    },
    image: {
      lazyLoading: true,
    },
    lineNumbers: false,
    theme: "material-theme",
    codeTransformers: [
      {
        pre(node) {
          node.properties.tabindex = "0";
          node.properties.role = "region";
          node.properties["aria-label"] = "代码块";
        },
      },
    ],
    math: true,
  },
  head: [
    ["meta", { name: "color-scheme", content: "light dark" }],
    [
      "script",
      {},
      `(()=>{try{var m=document.cookie.match(/(?:^|; )theme_preference=([^;]*)/);var p=m?decodeURIComponent(m[1]):"auto";var d=p==="dark"||(p!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.add(d?"dark":"light");r.style.colorScheme=d?"dark":"light";}catch(_){}})();`,
    ],
    ["noscript", {}, `<style>.SplashScreen{display:none!important;}</style>`],
    [
      "link",
      {
        rel: "preload",
        href: "/assets/fonts/MaterialSymbolsOutlined.woff2",
        as: "font",
        type: "font/woff2",
        crossorigin: "anonymous",
      },
    ],
    ["link", { rel: "preconnect", href: "https://fonts.googleapis.com" }],
    ["link", { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" }],
    [
      "link",
      {
        href: "https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@200..800&display=swap",
        rel: "stylesheet",
      },
    ],
    [
      "link",
      {
        href: "https://fonts.googleapis.com/css2?family=Google+Sans+Flex:opsz,wght@6..144,1..1000&display=swap",
        rel: "stylesheet",
      },
    ],
    [
      "link",
      {
        href: "https://fonts.googleapis.com/css2?family=Cascadia+Code:ital,wght@0,200..700;1,200..700&display=swap",
        rel: "stylesheet",
      },
    ],
  ],
  metaChunk: true,
  lastUpdated: true,
  themeConfig: {
    defaultColor: "#39c5bb",
    defaultImpression: "/assets/images/121337686_p0.webp",
    siteVersion: packageJson.version || "0.0.0",
    navSegment: [
      {
        text: "首页",
        icon: "home",
        link: "/",
      },
      {
        text: "AincradMix",
        icon: "borg",
        link: "/posts/AincradMix",
      },
      {
        text: "作品集",
        icon: "auto_awesome_mosaic",
        link: "https://ug.link/sendevia/photo/share/?id=4&pagetype=share&uuid=b6f1b05f-5027-451b-b21f-81cae88125e9",
      },
      {
        text: "工具",
        icon: "build",
        link: "/tools/",
      },
    ],
  } satisfies ThemeConfig,
  vue: {
    template: {
      compilerOptions: {
        isCustomElement: (tag) => tag.startsWith("m3e-"),
      },
    },
  },
  vite: {
    build: {
      minify: true,
    },
    plugins: [],
    define: {
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "true",
    },
  },
});
