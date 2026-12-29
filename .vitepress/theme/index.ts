import type { Theme } from "vitepress";
import { createPinia } from "pinia";

import Default from "./layouts/Default.vue";
import NotFound from "./layouts/NotFound.vue";
import AnchorLink from "./components/AnchorLink.vue";
import { registerM3eComponents } from "./utils/m3e";

/** VitePress 自定义主题入口 */
export default {
  Layout: Default,
  NotFound,
  async enhanceApp({ app }) {
    app.use(createPinia());
    await registerM3eComponents();
    app.component("AnchorLink", AnchorLink);
  },
} satisfies Theme;
