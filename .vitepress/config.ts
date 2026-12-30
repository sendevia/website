import { defineConfig } from "vitepress";
import type { ThemeConfig } from "@sendevia/vitepress-theme";
import baseConfig from "@sendevia/vitepress-theme/config";
import packageJson from "../package.json" with { type: "json" };

/** 站点当前版本号 */
const siteVersion = packageJson.version || "0.0.0";

export default defineConfig<ThemeConfig>({
  extends: baseConfig,
  base: "/",
  rewrites: {
    "posts/index.md": "index.md",
    "posts/tools/index.md": "tools/index.md",
  },
  lang: "zh-CN",
  title: "sendevia 的小站",
  titleTemplate: ":title",
  description: "随便写写的博客",
  srcExclude: ["AGENTS.md"],
  themeConfig: {
    defaultColor: "#39c5bb",
    defaultImpression: "/assets/images/121337686_p0.webp",
    siteVersion,
    nav: [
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
    home: {
      avatar: "/assets/images/avatar_transparent.webp",
      title: "欢迎访问 sendevia 的小站",
      subtitle: "这是一个随便写写的博客",
    },
    footer: {
      themeCredit: {
        text: "sendevia's material theme",
        link: "https://github.com/sendevia/sendevia-material-theme",
      },
      version: {
        text: siteVersion,
        link: `https://github.com/sendevia/website/releases/tag/${siteVersion}`,
      },
      items: [
        {
          text: "黑ICP备2024016516号",
          link: "https://beian.miit.gov.cn/",
        },
        {
          text: "黑公网安备23020002230215号",
          link: "https://beian.mps.gov.cn/#/query/webSearch?code=23020002230215",
        },
      ],
    },
  },
  vite: {
    build: {
      minify: true,
    },
  },
});
