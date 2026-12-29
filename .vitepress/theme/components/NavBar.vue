<script setup lang="ts">
import { computed, onMounted, ref, useId, watch } from "vue";
import { useData, useRouter } from "vitepress";
import type { ThemeConfig } from "../types";
import { isClient } from "../utils/env";
import { useViewport } from "../composables/useViewport";
import { useSearchStore } from "../stores/search";
import { useThemeStore } from "../stores/theme";
import { getCookie, setCookie } from "../utils/cookie";
import { isExternalLink, navigateSpa, normalizeRoutePath } from "../utils/navigation";

/** 当前页面数据与主题配置 */
const { page, theme } = useData<ThemeConfig>();
/** VitePress 路由实例 */
const router = useRouter();
/** 响应式导航与移动端断点状态 */
const { isDesktopNav, isMobileWide } = useViewport();
/** 搜索覆盖层状态仓库 */
const searchStore = useSearchStore();
/** 主题状态仓库 */
const themeStore = useThemeStore();
/** 导航轨展开按钮唯一 ID */
const toggleBtnId = useId();
/** 主题切换按钮唯一 ID */
const themeBtnId = useId();

/** 导航栏展开状态 Cookie 键名 */
const EXPANDED_COOKIE = "navbar_expanded";

/** 桌面端导航轨是否展开 */
const isNavExpanded = ref(false);

/** 初始化桌面端导航轨展开状态 */
function initNavState(): void {
  if (!isClient()) return;
  const saved = getCookie(EXPANDED_COOKIE);
  isNavExpanded.value = saved === "true" && isDesktopNav.value;
}

watch(isNavExpanded, (expanded) => {
  if (isClient()) {
    setCookie(EXPANDED_COOKIE, String(expanded));
  }
});

watch(isDesktopNav, (desktop) => {
  if (!desktop) isNavExpanded.value = false;
});

/** 导航项列表 */
const navSegment = computed(() =>
  Array.isArray(theme.value.navSegment) && theme.value.navSegment.length > 0
    ? theme.value.navSegment
    : [],
);

/** 移动端底栏模式（平板横向展开，手机纵向紧凑） */
const mobileBarMode = computed(() => (isMobileWide.value ? "expanded" : "compact"));

/**
 * 判断链接是否指向当前页面
 * @param link - 目标链接
 * @returns 当前路由与站内目标一致时返回 `true`
 */
function isActive(link: string): boolean {
  if (isExternalLink(link)) return false;
  return normalizeRoutePath(page.value.relativePath) === normalizeRoutePath(link);
}

/**
 * 处理导航项点击，站内链接走 VitePress SPA 路由切换
 * @param event - 点击事件
 * @param link - 目标链接
 */
function handleNavClick(event: MouseEvent, link: string): void {
  navigateSpa(event, link, router);
}

/** 切换桌面端导航轨展开状态 */
function toggleNav(): void {
  if (isDesktopNav.value) {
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
  <aside v-if="isDesktopNav" class="NavBar rail" aria-label="主导航">
    <m3e-nav-rail
      class="nav-rail"
      :mode="isNavExpanded ? 'expanded' : 'compact'"
      aria-label="站点导航"
    >
      <m3e-icon-button
        :id="toggleBtnId"
        toggle
        :selected="isNavExpanded"
        aria-label="切换导航栏宽度"
        @click="toggleNav"
      >
        <m3e-icon name="menu"></m3e-icon>
        <m3e-icon slot="selected" name="menu_open"></m3e-icon>
      </m3e-icon-button>
      <m3e-tooltip :for="toggleBtnId" position="after">
        {{ isNavExpanded ? "收起导航栏" : "展开导航栏" }}
      </m3e-tooltip>

      <m3e-fab
        class="search-fab"
        variant="primary-container"
        size="small"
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
        :id="themeBtnId"
        variant="standard"
        :aria-label="themeStore.currentLabel"
        @click="toggleTheme"
      >
        <m3e-icon :name="themeStore.currentIcon"></m3e-icon>
      </m3e-icon-button>
      <m3e-tooltip :for="themeBtnId" position="after">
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
