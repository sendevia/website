import type { Theme } from "vitepress";
import MaterialTheme, { registerLayouts } from "@sendevia/vitepress-theme";

import ToolsLayout from "./layouts/Tools.vue";

/** 继承独立主题并注册站点专属工具箱布局 */
export default {
  extends: MaterialTheme,
  enhanceApp({ app }) {
    registerLayouts(app, {
      tools: ToolsLayout,
    });
  },
} satisfies Theme;
