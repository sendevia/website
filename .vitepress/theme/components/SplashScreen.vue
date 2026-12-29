<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { usePreferredReducedMotion, useTimeoutFn } from "@vueuse/core";
import { useData } from "vitepress";
import { isClient } from "../utils/env";

/** 全局站点元数据 */
const { site } = useData();
/** 系统减弱动态效果偏好 */
const preferredMotion = usePreferredReducedMotion();

/** 闪屏是否处于淡出阶段 */
const isFading = ref(false);
/** 闪屏是否已彻底卸载 */
const isDismissed = ref(false);
/** 组件是否已卸载，避免异步收尾写入状态 */
let isUnmounted = false;

/** 最大等待字体与组件升级的超时时间（毫秒） */
const MAX_WAIT_MS = 650;
/** 淡出动画时长（毫秒） */
const FADE_DURATION_MS = 280;

/** 淡出结束后彻底卸载闪屏的定时器 */
const { start: startDismissTimer } = useTimeoutFn(
  () => {
    isDismissed.value = true;
  },
  FADE_DURATION_MS,
  { immediate: false },
);

/** 等待就绪任务的兜底超时回调引用 */
let resolveWaitTimeout: (() => void) | null = null;
/** 最大等待时长兜底定时器 */
const { start: startWaitTimer, stop: stopWaitTimer } = useTimeoutFn(
  () => {
    resolveWaitTimeout?.();
  },
  MAX_WAIT_MS,
  { immediate: false },
);

/**
 * 等待一帧渲染，确保样式表已应用
 */
function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

onBeforeUnmount(() => {
  isUnmounted = true;
  resolveWaitTimeout = null;
});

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

  const waitTimeout = new Promise<void>((resolve) => {
    resolveWaitTimeout = resolve;
    startWaitTimer();
  });

  await Promise.race([Promise.allSettled(readyTasks), waitTimeout]);
  stopWaitTimer();
  resolveWaitTimeout = null;

  if (isUnmounted) return;
  await nextFrame();
  if (isUnmounted) return;
  await nextFrame();
  if (isUnmounted) return;

  if (preferredMotion.value === "reduce") {
    isDismissed.value = true;
    return;
  }

  isFading.value = true;
  startDismissTimer();
});
</script>

<template>
  <div
    v-if="!isDismissed"
    class="SplashScreen"
    :class="{ fading: isFading }"
    role="status"
    aria-live="polite"
    aria-label="页面加载中"
    :aria-busy="!isFading"
    :aria-hidden="isFading || undefined"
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
