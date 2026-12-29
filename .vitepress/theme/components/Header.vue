<script setup lang="ts">
import { ref, computed, watch } from "vue";
import {
  useElementHover,
  useFocusWithin,
  useIntervalFn,
  usePreferredReducedMotion,
} from "@vueuse/core";
import { useData } from "vitepress";
import { isClient } from "../utils/env";

/** `@m3e/web/carousel` 元素实例接口 */
interface M3eCarouselHandle extends HTMLElement {
  selectedIndex: number;
  moveTo(index: number): void;
}

/** `@m3e/web/carousel` 切换事件载荷 */
interface CarouselChangeDetail {
  index: number;
}

/** 多图轮播自动切换间隔（毫秒） */
const AUTO_ADVANCE_INTERVAL = 5000;

const { frontmatter, theme, page } = useData();

/** 头部容器模板引用 */
const headerRef = ref<HTMLElement | null>(null);
/** `m3e-carousel` 模板引用 */
const carouselEl = ref<M3eCarouselHandle | null>(null);
/** 当前选中的轮播项索引 */
const currentIndex = ref(0);

/** 鼠标是否悬停在头图区域 */
const isHovering = useElementHover(headerRef);
/** 焦点是否位于头图区域内部 */
const { focused: isFocusWithin } = useFocusWithin(headerRef);
/** 系统是否偏好减弱动效 */
const reducedMotion = usePreferredReducedMotion();

/** 当前页面标题文本 */
const pageTitle = computed<string>(() => frontmatter.value.title || page.value.title || "");

/** 当前文章的印象图列表 */
const impressionList = computed<string[]>(() => {
  const imp = frontmatter.value.impression;
  const list = Array.isArray(imp) ? imp : imp ? [imp] : [theme.value.defaultImpression];
  return list.filter(Boolean);
});

/** 印象图数量 */
const totalCount = computed<number>(() => impressionList.value.length);
/** 是否启用多图轮播模式 */
const hasMultiple = computed<boolean>(() => totalCount.value > 1);

/** 单图模式唯一键，确保路由切换时稳定触发入场与过渡动效 */
const singleHeaderKey = computed<string>(
  () => `${page.value.relativePath}:${impressionList.value[0] ?? ""}`,
);

/** 单图模式对应的 `_mesh-gradient` 渐变背景图路径 */
const gradientUrl = computed<string>(() => {
  const url = impressionList.value[0];
  return url ? url.replace(/(\.[^.]+)$/, "_mesh-gradient$1") : "";
});

/** 单图模式主标题的背景渐变内联样式 */
const titleBackgroundStyle = computed<Record<string, string>>(() =>
  gradientUrl.value ? { backgroundImage: `url(${gradientUrl.value})` } : {},
);

/** 是否应暂停多图自动轮播 */
const shouldPauseAutoAdvance = computed<boolean>(
  () =>
    !isClient() ||
    !hasMultiple.value ||
    isHovering.value ||
    isFocusWithin.value ||
    reducedMotion.value === "reduce",
);

/**
 * 将轮播切换至指定索引（循环包裹）
 * @param targetIndex - 目标索引
 */
function goToIndex(targetIndex: number): void {
  if (!hasMultiple.value || totalCount.value === 0) return;
  const normalized = ((targetIndex % totalCount.value) + totalCount.value) % totalCount.value;
  currentIndex.value = normalized;
  carouselEl.value?.moveTo(normalized);
}

/**
 * 处理前后翻页按钮点击
 * @param dir - 步进方向（1 下一张，-1 上一张）
 */
function handleNav(dir: 1 | -1): void {
  goToIndex(currentIndex.value + dir);
}

/**
 * 同步 `m3e-carousel` 触发的 `change` 事件索引
 * @param event - 轮播变更事件
 */
function handleCarouselChange(event: Event): void {
  const detail = (event as CustomEvent<CarouselChangeDetail>).detail;
  if (typeof detail?.index === "number") {
    currentIndex.value = detail.index;
  }
}

/** 多图模式自动轮播定时器 */
const { pause: pauseAutoAdvance, resume: resumeAutoAdvance } = useIntervalFn(
  () => {
    if (!shouldPauseAutoAdvance.value) {
      goToIndex(currentIndex.value + 1);
    }
  },
  AUTO_ADVANCE_INTERVAL,
  { immediate: false },
);

watch(
  shouldPauseAutoAdvance,
  (paused) => {
    if (paused) {
      pauseAutoAdvance();
    } else {
      resumeAutoAdvance();
    }
  },
  { immediate: true },
);

watch(
  () => page.value.relativePath,
  () => {
    currentIndex.value = 0;
    if (hasMultiple.value) {
      carouselEl.value?.moveTo(0);
    }
  },
);
</script>

<template>
  <header ref="headerRef" class="Header">
    <div v-if="hasMultiple" class="carousel-stage" :impression-color="frontmatter.color">
      <m3e-carousel
        ref="carouselEl"
        class="hero-carousel"
        variant="hero"
        :aria-label="`${pageTitle} 头图轮播`"
        @change="handleCarouselChange"
      >
        <m3e-carousel-item
          v-for="(imgUrl, idx) in impressionList"
          :key="imgUrl"
          :class="{ 'has-overlay': idx === 0 }"
          :label="idx === 0 ? undefined : `${pageTitle} 预览图 ${idx + 1}`"
        >
          <img
            :src="imgUrl"
            alt=""
            :fetchpriority="idx === 0 ? 'high' : undefined"
            decoding="async"
          />
          <h1 v-if="idx === 0" slot="title" class="carousel-title" m3e-toc-ignore>
            {{ pageTitle }}
          </h1>
          <span v-if="idx === 0 && frontmatter.description" slot="subtitle">
            {{ frontmatter.description }}
          </span>
        </m3e-carousel-item>
      </m3e-carousel>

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
    </div>

    <div v-else class="single-frame" :impression-color="frontmatter.color">
      <Transition name="header-single" mode="out-in" appear>
        <div :key="singleHeaderKey" class="single">
          <span class="overlay" aria-hidden="true">{{ pageTitle }}</span>
          <h1 m3e-toc-ignore :style="titleBackgroundStyle">{{ pageTitle }}</h1>
          <img class="hero-mesh" :src="gradientUrl" alt="" aria-hidden="true" decoding="async" />
          <img
            class="hero-cover"
            :src="impressionList[0]"
            :alt="pageTitle"
            fetchpriority="high"
            decoding="async"
          />
        </div>
      </Transition>
    </div>
  </header>
</template>

<style lang="scss" scoped>
@use "../styles/components/Header";
</style>
