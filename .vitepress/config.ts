import { defineConfig } from "vitepress";
import packageJson from "../package.json" with { type: "json" };

import type { ThemeConfig } from "./theme/types/theme.ts";
import { registerMarkdownPlugins } from "./markdown/index.ts";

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
      allowed: ["id", "class"],
    },
    cjkFriendlyEmphasis: true,
    codeCopyButton: {
      tooltipText: "复制代码",
      copiedText: "已复制",
    },
    config(md) {
      registerMarkdownPlugins(md);
    },
    image: {
      lazyLoad: true,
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
  },
});
