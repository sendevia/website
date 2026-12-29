<script setup lang="ts">
import { useSearchStore } from "../stores/search";
import { useThemeStore } from "../stores/theme";

/** 搜索覆盖层状态仓库 */
const searchStore = useSearchStore();
/** 主题状态仓库 */
const themeStore = useThemeStore();

/** 激活搜索面板 */
function handleSearchClick(): void {
  searchStore.activate();
}

/** 循环切换主题模式 */
function handleThemeClick(): void {
  themeStore.cycleScheme();
}
</script>

<template>
  <header class="AppBar">
    <m3e-app-bar class="app-bar" size="small">
      <m3e-icon-button
        slot="trailing"
        variant="tonal"
        :aria-label="themeStore.currentLabel"
        @click="handleThemeClick"
      >
        <m3e-icon :name="themeStore.currentIcon"></m3e-icon>
      </m3e-icon-button>
      <m3e-icon-button
        slot="trailing"
        variant="filled"
        aria-label="搜索"
        @click="handleSearchClick"
      >
        <m3e-icon name="search"></m3e-icon>
      </m3e-icon-button>
    </m3e-app-bar>
  </header>
</template>

<style lang="scss">
@use "../styles/components/AppBar";
</style>
