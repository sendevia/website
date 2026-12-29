import type { Theme } from "vitepress";
import { createPinia } from "pinia";

import Default from "./layouts/Default.vue";
import NotFound from "./layouts/NotFound.vue";
import { registerM3eComponents } from "./utils/m3e";

import AnchorLink from "./components/AnchorLink.vue";
import AppBar from "./components/AppBar.vue";
import ArticleMasonry from "./components/ArticleMasonry.vue";
import Footer from "./components/Footer.vue";
import Header from "./components/Header.vue";
import ImageViewer from "./components/ImageViewer.vue";
import NavBar from "./components/NavBar.vue";
import PageIndicator from "./components/PageIndicator.vue";
import PrevNext from "./components/PrevNext.vue";
import ScrollToTop from "./components/ScrollToTop.vue";

export default {
  Layout: Default,
  NotFound: NotFound,
  async enhanceApp({ app }) {
    app.use(createPinia());
    await registerM3eComponents();
    app.component("MainLayout", Default);
    app.component("AnchorLink", AnchorLink);
    app.component("AppBar", AppBar);
    app.component("ArticleMasonry", ArticleMasonry);
    app.component("Footer", Footer);
    app.component("Header", Header);
    app.component("ImageViewer", ImageViewer);
    app.component("NavBar", NavBar);
    app.component("PageIndicator", PageIndicator);
    app.component("PrevNext", PrevNext);
    app.component("ScrollToTop", ScrollToTop);
  },
} satisfies Theme;
