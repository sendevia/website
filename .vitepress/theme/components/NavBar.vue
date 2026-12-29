<script setup lang="ts">
import { computed, onMounted, ref, watch, nextTick } from "vue";
import { useData, useRouter } from "vitepress";
import { isClient } from "../utils/env";
import { useScreenWidth } from "../composables/useScreenWidth";
import { useSearchStore } from "../stores/search";
import { useThemeStore } from "../stores/theme";
import { getCookie, setCookie } from "../utils/cookie";

const { page, theme } = useData();
const router = useRouter();
const { screenWidth, isAboveBreakpoint } = useScreenWidth();
const searchStore = useSearchStore();
const themeStore = useThemeStore();

/** 导航栏展开状态 Cookie 键名 */
const EXPANDED_COOKIE = "navbar_expanded";

/** 桌面端导航轨是否展开 */
const isNavExpanded = ref(false);

/** 初始化桌面端导航轨展开状态 */
function initNavState(): void {
  if (!isClient()) return;
  const saved = getCookie(EXPANDED_COOKIE);
  isNavExpanded.value = saved === "true" && isAboveBreakpoint.value;
}

watch(isNavExpanded, (expanded) => {
  if (isClient()) {
    setCookie(EXPANDED_COOKIE, String(expanded));
    nextTick(() => window.dispatchEvent(new Event("resize")));
  }
});

watch(isAboveBreakpoint, (above) => {
  if (!above) isNavExpanded.value = false;
});

/** 导航项列表 */
const navSegment = computed(() => {
  const items = theme.value.navSegment;
  return Array.isArray(items) && items.length > 0 ? items : [];
});

/** 移动端底栏模式（平板横向展开，手机纵向紧凑） */
const mobileBarMode = computed(() => (screenWidth.value > 600 ? "expanded" : "compact"));

/**
 * 规范化路径以进行激活态比对
 * @param path - 原始路径
 */
function normalizePath(path: string): string {
  return path.replace(/(\/index)?\.(md|html)$/, "").replace(/\/$/, "");
}

/**
 * 判断链接是否指向当前页面
 * @param link - 目标链接
 */
function isActive(link: string): boolean {
  const currentPath = normalizePath(page.value.relativePath);
  const targetPath = normalizePath(link);
  return (
    currentPath === targetPath.replace(/^\//, "") || (targetPath === "" && currentPath === "index")
  );
}

/**
 * 判断是否为外部链接
 * @param link - 目标链接
 */
function isExternalLink(link: string): boolean {
  return /^https?:\/\//.test(link);
}

/**
 * 处理导航项点击，站内链接走 VitePress SPA 路由切换
 * @param event - 点击事件
 * @param link - 目标链接
 */
function handleNavClick(event: MouseEvent, link: string): void {
  if (isExternalLink(link)) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
    return;
  }
  event.preventDefault();
  void router.go(link);
}

/** 切换桌面端导航轨展开状态 */
function toggleNav(): void {
  if (isAboveBreakpoint.value) {
    isNavExpanded.value = !isNavExpanded.value;
  }
}

/** 切换搜索面板开关 */
function toggleSearch(): void {
  searchStore.toggle();
}

/** 循环切换明暗主题模式 */
function toggleTheme(): void {
  themeStore.cycleScheme();
}

onMounted(() => {
  initNavState();
});
</script>

<template>
  <aside v-if="isAboveBreakpoint" class="NavBar rail" aria-label="主导航">
    <m3e-nav-rail
      class="nav-rail"
      :mode="isNavExpanded ? 'expanded' : 'compact'"
      aria-label="站点导航"
    >
      <m3e-icon-button
        id="nav-rail-toggle-btn"
        toggle
        :selected="isNavExpanded"
        aria-label="切换导航栏宽度"
        @click="toggleNav"
      >
        <m3e-icon name="menu"></m3e-icon>
        <m3e-icon slot="selected" name="menu_open"></m3e-icon>
      </m3e-icon-button>
      <m3e-tooltip for="nav-rail-toggle-btn" position="after">
        {{ isNavExpanded ? "收起导航栏" : "展开导航栏" }}
      </m3e-tooltip>

      <m3e-fab
        class="search-fab"
        variant="primary-container"
        size="medium"
        :extended="isNavExpanded"
        :aria-label="searchStore.isSearchActive ? '关闭搜索' : '搜索'"
        @click="toggleSearch"
      >
        <m3e-icon :name="searchStore.isSearchActive ? 'close' : 'search'"></m3e-icon>
        <span slot="label">搜索</span>
      </m3e-fab>

      <m3e-nav-item
        v-for="item in navSegment"
        :key="item.link"
        :selected="isActive(item.link)"
        :href="item.link"
        :target="isExternalLink(item.link) ? '_blank' : undefined"
        :rel="isExternalLink(item.link) ? 'noopener noreferrer' : undefined"
        @click="handleNavClick($event, item.link)"
      >
        <m3e-icon slot="icon" :name="item.icon"></m3e-icon>
        <m3e-icon slot="selected-icon" :name="item.icon" filled></m3e-icon>
        {{ item.text }}
      </m3e-nav-item>
    </m3e-nav-rail>

    <div class="rail-footer">
      <m3e-icon-button
        id="nav-theme-btn"
        variant="standard"
        :aria-label="themeStore.currentLabel"
        @click="toggleTheme"
      >
        <m3e-icon :name="themeStore.currentIcon"></m3e-icon>
      </m3e-icon-button>
      <m3e-tooltip for="nav-theme-btn" position="after">
        {{ themeStore.currentLabel }}
      </m3e-tooltip>
    </div>
  </aside>

  <nav v-else class="NavBar bar" aria-label="主导航">
    <m3e-nav-bar class="nav-bar" :mode="mobileBarMode" aria-label="站点导航">
      <m3e-nav-item
        v-for="item in navSegment"
        :key="item.link"
        :selected="isActive(item.link)"
        :href="item.link"
        :target="isExternalLink(item.link) ? '_blank' : undefined"
        :rel="isExternalLink(item.link) ? 'noopener noreferrer' : undefined"
        @click="handleNavClick($event, item.link)"
      >
        <m3e-icon slot="icon" :name="item.icon"></m3e-icon>
        <m3e-icon slot="selected-icon" :name="item.icon" filled></m3e-icon>
        {{ item.text }}
      </m3e-nav-item>
    </m3e-nav-bar>
  </nav>
</template>

<style lang="scss">
@use "../styles/components/NavBar";
</style>
