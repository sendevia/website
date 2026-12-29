<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useData } from "vitepress";
import { isClient } from "../utils/env";

const { site } = useData();

/** 闪屏是否处于淡出阶段 */
const isFading = ref(false);
/** 闪屏是否已彻底卸载 */
const isDismissed = ref(false);

/** 最大等待字体与组件升级的超时时间（毫秒） */
const MAX_WAIT_MS = 650;
/** 淡出动画时长（毫秒） */
const FADE_DURATION_MS = 280;

/**
 * 等待一帧渲染，确保样式表已应用
 */
function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

onMounted(async () => {
  if (!isClient()) return;

  const readyTasks: Promise<unknown>[] = [];
  if ("customElements" in window) {
    readyTasks.push(
      customElements.whenDefined("m3e-theme"),
      customElements.whenDefined("m3e-icon"),
    );
  }
  if (document.fonts?.ready) {
    readyTasks.push(document.fonts.ready);
  }

  await Promise.race([
    Promise.allSettled(readyTasks),
    new Promise((resolve) => setTimeout(resolve, MAX_WAIT_MS)),
  ]);

  await nextFrame();
  await nextFrame();

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReducedMotion) {
    isDismissed.value = true;
    return;
  }

  isFading.value = true;
  setTimeout(() => {
    isDismissed.value = true;
  }, FADE_DURATION_MS);
});
</script>

<template>
  <div
    v-if="!isDismissed"
    class="SplashScreen"
    :class="{ fading: isFading }"
    role="progressbar"
    aria-label="页面加载中"
    aria-busy="true"
  >
    <div class="brand">
      <div class="emblem" aria-hidden="true">
        <img
          src="/assets/images/avatar_transparent.webp"
          alt=""
          width="88"
          height="88"
          decoding="sync"
          fetchpriority="high"
        />
      </div>
      <p class="site-name">{{ site.title }}</p>
      <div class="indicator">
        <m3e-loading-indicator variant="contained"></m3e-loading-indicator>
      </div>
    </div>
  </div>
</template>

<style lang="scss">
@use "../styles/components/SplashScreen";
</style>
