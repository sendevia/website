<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef, watch } from "vue";
import { useData, useRoute } from "vitepress";
import { useTitle } from "@vueuse/core";
import type { ThemeConfig } from "../types";
import { getFormattedRandomPhrase } from "../utils/phrases";
import { usePostsStore } from "../stores/posts";
import { useThemeStore } from "../stores/theme";
import { isClient } from "../utils/env";
import { useViewport } from "../composables/useViewport";
import { provideContentScroll } from "../composables/useContentScroll";
import ArticleLayout from "./Article.vue";
import NotFoundLayout from "./NotFound.vue";
import ToolsLayout from "./Tools.vue";
import NavBar from "../components/NavBar.vue";
import AppBar from "../components/AppBar.vue";
import ArticleMasonry from "../components/ArticleMasonry.vue";
import Footer from "../components/Footer.vue";
import ScrollToTop from "../components/ScrollToTop.vue";
import SearchOverlay from "../components/SearchOverlay.vue";
import SplashScreen from "../components/SplashScreen.vue";

/** 全局站点数据与路由状态 */
const { site, page, frontmatter, theme } = useData<ThemeConfig>();
/** 当前路由对象 */
const route = useRoute();
/** 文章索引仓库 */
const postsStore = usePostsStore();
/** 主题状态仓库 */
const themeStore = useThemeStore();
/** 是否正在执行短链重定向 */
const isRedirecting = ref(false);
/** 响应式文档标题 */
const pageTitle = useTitle();
/** 首页问候语 */
const randomGreeting = ref("你好，欢迎来访");
/** 是否处于桌面端导航宽度 */
const { isDesktopNav } = useViewport();
/** 主内容滚动容器模板引用 */
const contentFlowRef = useTemplateRef<HTMLElement>("contentFlowRef");

provideContentScroll(contentFlowRef);

/** 布局组件映射表 */
const layoutMap = {
  article: ArticleLayout,
  tools: ToolsLayout,
} as const;

/** 支持的布局键名 */
type LayoutKey = keyof typeof layoutMap;

/** 计算当前路由对应的内容布局 */
const currentLayout = computed(() => {
  if (isRedirecting.value) return null;
  if (frontmatter.value.home) return null;
  if (page.value.isNotFound) return NotFoundLayout;
  const key = (frontmatter.value.layout ?? "article") as LayoutKey;
  return layoutMap[key] ?? ArticleLayout;
});

/**
 * 跳过重复导航并将焦点移至主内容区
 * @param event - 点击事件
 */
function skipToMain(event: MouseEvent): void {
  event.preventDefault();
  const mainEl = contentFlowRef.value?.querySelector<HTMLElement>("main");
  if (mainEl) {
    mainEl.focus();
    mainEl.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

/**
 * 检查短链路径并跳转至完整文章地址
 * @param path - 当前访问路径
 * @returns 是否触发了重定向
 */
function checkAndRedirect(path: string): boolean {
  if (isRedirecting.value) return true;
  if (!path.startsWith("/p/")) return false;

  const match = path.match(/^\/p\/([a-zA-Z0-9]+)\/?$/);
  if (match) {
    const post = postsStore.getPostById(match[1]);
    if (post) {
      isRedirecting.value = true;
      if (isClient()) {
        pageTitle.value = `跳转中 | ${site.value.title}`;
        window.location.replace(post.url);
      }
      return true;
    }
  }
  return false;
}

watch(
  () =>
    [frontmatter.value.color, theme.value.defaultColor, isRedirecting.value, route.path] as const,
  ([color, defaultColor, redirecting, path]) => {
    if (redirecting || path.startsWith("/p/")) return;
    themeStore.setSeedColor(color, defaultColor);
  },
  { immediate: true },
);

watch(
  () => route.path,
  (newPath) => {
    if (!checkAndRedirect(newPath)) {
      isRedirecting.value = false;
    }
  },
  { immediate: true },
);

watch(
  () => frontmatter.value.home,
  (isHome) => {
    if (isHome && isClient()) {
      randomGreeting.value = getFormattedRandomPhrase();
    }
  },
);

onMounted(() => {
  if (isClient()) {
    randomGreeting.value = getFormattedRandomPhrase();
  }
});
</script>

<template>
  <div class="MainLayout">
    <a href="#content-flow" class="skip-link visually-hidden" @click="skipToMain">
      跳转到主要内容
    </a>
    <SplashScreen />
    <ClientOnly>
      <Teleport to="body">
        <m3e-theme
          :color="themeStore.seedColor"
          :scheme="themeStore.resolvedScheme"
          variant="tonal-spot"
          motion="expressive"
          strong-focus
        />
      </Teleport>
      <template v-if="!isRedirecting">
        <NavBar />
        <AppBar v-if="!isDesktopNav" />
        <SearchOverlay />
      </template>
    </ClientOnly>

    <Transition v-if="!isRedirecting" name="layout" mode="out-in">
      <div id="content-flow" ref="contentFlowRef" :key="route.path" class="content-flow">
        <main v-if="frontmatter.home" class="home-content" tabindex="-1">
          <div class="avatar-box">
            <p class="greeting">
              {{ randomGreeting }}
            </p>
            <img
              src="/assets/images/avatar_transparent.webp"
              alt=""
              aria-hidden="true"
              width="300"
              height="300"
              fetchpriority="high"
            />
            <span aria-hidden="true"></span>
          </div>
          <hgroup class="title">
            <h1>欢迎访问 {{ site.title }}</h1>
            <p class="subtitle">这是一个{{ site.description }}</p>
          </hgroup>
          <ArticleMasonry />
        </main>
        <component :is="currentLayout" v-else />
        <ClientOnly>
          <ScrollToTop />
        </ClientOnly>
        <Footer />
      </div>
    </Transition>
  </div>
</template>

<style lang="scss">
@use "../styles/Main";
@use "../styles/layouts/Default";
</style>
