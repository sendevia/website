<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { useScroll } from "@vueuse/core";

/** 内容滚动容器引用 */
const scrollContainer = ref<HTMLElement | null>(null);
const { y } = useScroll(scrollContainer, { offset: { top: 500 } });

/** 是否显示返回顶部按钮 */
const isScrolled = computed(() => y.value > 500);

onMounted(() => {
  scrollContainer.value = document.querySelector(".content-flow");
});

/** 平滑滚动至页面顶部 */
function scrollToTop(): void {
  scrollContainer.value?.scrollTo({ top: 0, behavior: "smooth" });
}
</script>

<template>
  <div class="ScrollToTop" :class="{ visible: isScrolled }">
    <m3e-fab
      id="scroll-to-top-fab"
      variant="secondary-container"
      size="medium"
      lowered
      aria-label="滚动到顶部"
      @click="scrollToTop"
    >
      <m3e-icon name="arrow_upward"></m3e-icon>
    </m3e-fab>
    <m3e-tooltip for="scroll-to-top-fab" position="before">返回顶部</m3e-tooltip>
  </div>
</template>

<style lang="scss" scoped>
@use "../styles/components/ScrollToTop";
</style>
