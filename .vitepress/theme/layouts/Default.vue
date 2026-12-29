<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from "vue";
import { useData, useRoute } from "vitepress";
import { useTitle, useMutationObserver } from "@vueuse/core";
import { getFormattedRandomPhrase } from "../utils/phrases";
import { usePostStore } from "../stores/posts";
import { useSearchStore } from "../stores/search";
import { useThemeStore } from "../stores/theme";
import { isClient } from "../utils/env";
import { useScreenWidth } from "../composables/useScreenWidth";
import ArticleLayout from "./Article.vue";
import NotFoundLayout from "./NotFound.vue";
import ToolsLayout from "./Tools.vue";
import SearchOverlay from "../components/SearchOverlay.vue";
import SplashScreen from "../components/SplashScreen.vue";

/** 全局站点数据与路由状态 */
const { site, page, frontmatter, theme } = useData();
const route = useRoute();
const postStore = usePostStore();
const searchStore = useSearchStore();
const themeStore = useThemeStore();
const isRedirecting = ref(false);
const pageTitle = useTitle();
const randomGreeting = ref("你好，欢迎来访");
const { isAboveBreakpoint } = useScreenWidth();

/** 布局组件映射表 */
const layoutMap = {
  article: ArticleLayout,
  tools: ToolsLayout,
} as const;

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
  const mainEl = document.querySelector<HTMLElement>("main");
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
    const post = postStore.getPostById(match[1]);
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

/**
 * 根据当前页头印象色或默认配置同步主题种子色
 */
async function syncThemeColor(): Promise<void> {
  if (isRedirecting.value || route.path.startsWith("/p/")) return;
  await nextTick();
  const headerEl = document.querySelector<HTMLElement>(".Header .carousel-container");
  const colorAttr = headerEl?.getAttribute("impression-color");
  themeStore.setSeedColor(colorAttr ?? frontmatter.value.color, theme.value.defaultColor);
}

if (isClient()) {
  useMutationObserver(
    () => document.querySelector<HTMLElement>(".Header .carousel-container"),
    () => {
      void syncThemeColor();
    },
    {
      attributes: true,
      attributeFilter: ["impression-color"],
    },
  );
}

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

/**
 * 路由过渡完成后刷新动态配色
 */
function onAfterEnter(): void {
  if (!isRedirecting.value) {
    void syncThemeColor();
  }
}

onMounted(() => {
  if (isClient()) {
    randomGreeting.value = getFormattedRandomPhrase();
    if (!route.path.startsWith("/p/")) {
      void syncThemeColor();
    }
  }
});
</script>

<template>
  <div class="MainLayout" :inert="searchStore.isSearchActive">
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
        <AppBar v-if="!isAboveBreakpoint" />
        <SearchOverlay />
      </template>
    </ClientOnly>

    <Transition v-if="!isRedirecting" name="layout" mode="out-in" @after-enter="onAfterEnter">
      <div id="content-flow" class="content-flow" :key="route.path">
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
        <component v-else :is="currentLayout" />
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
