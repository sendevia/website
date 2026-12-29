<script setup lang="ts">
import { computed, useId } from "vue";
import { useScroll } from "@vueuse/core";
import { useContentScroll } from "../composables/useContentScroll";

/** 主内容滚动容器与回到顶部方法 */
const { scrollContainer, scrollToTop } = useContentScroll();
/** 纵向滚动偏移状态 */
const { y } = useScroll(scrollContainer, { offset: { top: 500 } });
/** 回到顶部按钮唯一 ID */
const fabId = useId();

/** 是否显示返回顶部按钮 */
const isScrolled = computed(() => y.value > 500);
</script>

<template>
  <div class="ScrollToTop" :class="{ visible: isScrolled }">
    <m3e-fab
      :id="fabId"
      variant="secondary-container"
      size="medium"
      lowered
      aria-label="滚动到顶部"
      @click="scrollToTop()"
    >
      <m3e-icon name="arrow_upward"></m3e-icon>
    </m3e-fab>
    <m3e-tooltip :for="fabId" position="before">返回顶部</m3e-tooltip>
  </div>
</template>

<style lang="scss" scoped>
@use "../styles/components/ScrollToTop";
</style>
