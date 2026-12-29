<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, reactive } from "vue";
import { useElementHover } from "@vueuse/core";
import { useData } from "vitepress";
import { isClient } from "../utils/env";

/** 4 槽位轮播的状态映射：当前、下一张、等待中、上一张 */
const SLOT_STATES: { cls: string; offset: number }[] = [
  { cls: "current", offset: 0 },
  { cls: "next", offset: 1 },
  { cls: "standby", offset: 2 },
  { cls: "previous", offset: -1 },
];

/** 轮播默认时序配置（毫秒） */
const carouselTiming = reactive({
  duration: 4000,
  animationNormal: 600,
  animationFast: 300,
});

const { frontmatter, theme, page } = useData();
const headerRef = ref<HTMLElement | null>(null);
const isHovering = useElementHover(headerRef);

/** 图片 Blob 缓存表 */
const blobCache = reactive(new Map<string, string>());
const virtualIndex = ref(0);
const isFastForwarding = ref(false);
const isAnimating = ref(false);

/** 当前文章的印象图列表 */
const impressionList = computed<string[]>(() => {
  const imp = frontmatter.value.impression;
  const list = Array.isArray(imp) ? imp : imp ? [imp] : [theme.value.defaultImpression];
  return list.filter(Boolean);
});

const totalCount = computed(() => impressionList.value.length);
const hasMultiple = computed(() => totalCount.value > 1);
const animationDuration = computed(() =>
  isFastForwarding.value ? carouselTiming.animationFast : carouselTiming.animationNormal,
);

/** 当前展示图片的真实索引 */
const currentRealIndex = computed(() => {
  if (totalCount.value === 0) return 0;
  return ((virtualIndex.value % totalCount.value) + totalCount.value) % totalCount.value;
});

/**
 * 获取对应的 `_mesh-gradient` 渐变图路径
 * @param url - 原始图片路径
 */
function getGradientUrl(url: string): string {
  if (!url) return "";
  return url.replace(/(\.[^.]+)$/, "_mesh-gradient$1");
}

/**
 * 并行预加载并缓存原图与渐变背景图
 * @param urls - 图片地址列表
 */
async function cacheImages(urls: string[]): Promise<void> {
  if (!isClient()) return;

  const allUrls = urls.length === 1 ? [urls[0], getGradientUrl(urls[0])] : urls;
  const uncached = allUrls.filter((url) => !blobCache.has(url));

  await Promise.all(
    uncached.map(async (url) => {
      try {
        const res = await fetch(url);
        const blob = await res.blob();
        blobCache.set(url, URL.createObjectURL(blob));
      } catch {
        blobCache.set(url, url);
      }
    }),
  );
}

/**
 * 执行一次轮播步进
 * @param dir - 步进方向（1 向后，-1 向前）
 */
async function step(dir: 1 | -1): Promise<void> {
  if (isAnimating.value) return;
  isAnimating.value = true;
  virtualIndex.value += dir;
  await new Promise((resolve) => setTimeout(resolve, animationDuration.value));
  isAnimating.value = false;
}

/** 4 槽位无限轮播渲染数据 */
const slotStates = computed(() => {
  if (!hasMultiple.value) return [];
  return [0, 1, 2, 3].map((slotId) => {
    const relativePos = (slotId - (virtualIndex.value % 4) + 4) % 4;
    const { cls, offset } = SLOT_STATES[relativePos];
    const imgIndex =
      (((currentRealIndex.value + offset) % totalCount.value) + totalCount.value) %
      totalCount.value;
    const rawUrl = impressionList.value[imgIndex];

    return {
      id: slotId,
      className: cls,
      imgUrl: blobCache.get(rawUrl) || rawUrl,
    };
  });
});

let autoAdvanceTimer: ReturnType<typeof setTimeout> | null = null;

/** 取消自动轮播计时器 */
function cancelAutoAdvance(): void {
  if (autoAdvanceTimer) {
    clearTimeout(autoAdvanceTimer);
    autoAdvanceTimer = null;
  }
}

/** 调度下一轮自动翻页 */
function scheduleAutoAdvance(): void {
  if (autoAdvanceTimer) clearTimeout(autoAdvanceTimer);
  if (!isClient() || !hasMultiple.value) return;
  autoAdvanceTimer = setTimeout(async () => {
    autoAdvanceTimer = null;
    if (!hasMultiple.value || isFastForwarding.value || isAnimating.value || isHovering.value) {
      scheduleAutoAdvance();
      return;
    }
    await step(1);
    scheduleAutoAdvance();
  }, carouselTiming.duration);
}

/**
 * 快速跳转至指定索引图片
 * @param targetIdx - 目标索引
 */
async function jumpTo(targetIdx: number): Promise<void> {
  if (
    !hasMultiple.value ||
    targetIdx === currentRealIndex.value ||
    isFastForwarding.value ||
    isAnimating.value
  ) {
    return;
  }
  isFastForwarding.value = true;
  const dir: 1 | -1 = targetIdx > currentRealIndex.value ? 1 : -1;
  while (currentRealIndex.value !== targetIdx) {
    await step(dir);
  }
  isFastForwarding.value = false;
  scheduleAutoAdvance();
}

/**
 * 处理前后翻页操作
 * @param dir - 方向
 */
async function handleNav(dir: 1 | -1): Promise<void> {
  if (isFastForwarding.value || !hasMultiple.value || isAnimating.value) return;
  await step(dir);
  scheduleAutoAdvance();
}

watch(
  impressionList,
  async (newList) => {
    virtualIndex.value = 0;
    cancelAutoAdvance();
    await cacheImages(newList);
    scheduleAutoAdvance();
  },
  { immediate: true },
);

onMounted(() => {
  scheduleAutoAdvance();
});

onUnmounted(() => {
  cancelAutoAdvance();
  blobCache.forEach((url) => {
    if (url.startsWith("blob:")) URL.revokeObjectURL(url);
  });
  blobCache.clear();
});
</script>

<template>
  <Transition name="header" mode="in-out" appear>
    <header ref="headerRef" class="Header" :class="{ 'is-hovering': isHovering }">
      <div class="carousel-container" :impression-color="frontmatter.color">
        <template v-if="hasMultiple">
          <div class="stage" :style="{ '--carousel-duration': `${animationDuration}ms` }">
            <div v-for="slot in slotStates" :key="slot.id" class="item" :class="slot.className">
              <img :src="slot.imgUrl" alt="" aria-hidden="true" />
            </div>
          </div>
          <div class="controls">
            <m3e-icon-button
              class="nav-btn prev"
              variant="tonal"
              aria-label="上一张"
              @click="handleNav(-1)"
            >
              <m3e-icon name="chevron_left"></m3e-icon>
            </m3e-icon-button>
            <m3e-icon-button
              class="nav-btn next"
              variant="tonal"
              aria-label="下一张"
              @click="handleNav(1)"
            >
              <m3e-icon name="chevron_right"></m3e-icon>
            </m3e-icon-button>
          </div>
          <div
            class="indicators"
            :style="{ '--progress-duration': `${carouselTiming.duration}ms` }"
          >
            <button
              v-for="(_, idx) in impressionList"
              :key="idx"
              class="dot"
              :class="{ active: currentRealIndex === idx }"
              :aria-label="`第 ${idx + 1} 张`"
              type="button"
              @click="jumpTo(idx)"
            ></button>
          </div>
        </template>
        <template v-else>
          <div class="single">
            <h1 class="overlay" aria-hidden="true" m3e-toc-ignore>
              {{ frontmatter.title || page.title }}
            </h1>
            <h1
              m3e-toc-ignore
              :style="`background-image: url(${getGradientUrl(impressionList[0])})`"
            >
              {{ frontmatter.title || page.title }}
            </h1>
            <img
              :src="getGradientUrl(impressionList[0])"
              alt=""
              aria-hidden="true"
              decoding="async"
            />
            <img
              :src="impressionList[0]"
              :alt="frontmatter.title || page.title"
              fetchpriority="high"
              decoding="async"
            />
          </div>
        </template>
      </div>
    </header>
  </Transition>
</template>

<style lang="scss" scoped>
@use "../styles/components/Header";
</style>
