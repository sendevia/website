<script setup lang="ts">
import { ref, computed, onMounted, nextTick, watch } from "vue";
import { useWindowSize, useEventListener, useVModel } from "@vueuse/core";
import { handleTabNavigation } from "../utils/tabNavigation";

interface Props {
  /** 图片列表 */
  images: string[];
  /** 当前索引（双向绑定） */
  currentIndex: number;
  /** 图片原始位置 */
  originPosition?: { x: number; y: number; width: number; height: number };
}

const props = withDefaults(defineProps<Props>(), {
  originPosition: () => ({ x: 0, y: 0, width: 0, height: 0 }),
});

const emit = defineEmits<{
  close: [];
  "update:currentIndex": [index: number];
}>();

/** 响应式双向绑定当前索引 */
const activeIndex = useVModel(props, "currentIndex", emit);

/** 缩放配置常量 */
const ZOOM_CONFIG = {
  MIN: 0.9,
  MAX: 2.5,
  MAX_TOUCH: 5.0,
  STEP: 0.2,
} as const;

const viewerEl = ref<HTMLElement | null>(null);
const closeBtnEl = ref<HTMLElement | null>(null);
const isVisible = ref(false);
const isAnimating = ref(false);
const imageScale = ref(1);
const isZooming = ref(false);
const isDragging = ref(false);
const imagePosition = ref({ x: 0, y: 0 });
const initialTransform = ref({ scale: 0, translateX: 0, translateY: 0 });
const lastActiveElement = ref<HTMLElement | null>(null);

const { width: winWidth, height: winHeight } = useWindowSize();

const currentImage = computed(() => props.images[activeIndex.value]);
const hasPrevious = computed(() => activeIndex.value > 0);
const hasNext = computed(() => activeIndex.value < props.images.length - 1);

/** 计算图片飞入动画初始变换 */
function calculateInitialTransform(): void {
  const { x, y, width, height } = props.originPosition;
  if (width > 0 && height > 0) {
    const viewportCenterX = winWidth.value / 2;
    const viewportCenterY = winHeight.value / 2;
    const targetWidth = Math.min(winWidth.value * 0.85, winHeight.value * 0.75);

    initialTransform.value = {
      scale: targetWidth > 0 ? width / targetWidth : 0.01,
      translateX: x - viewportCenterX,
      translateY: y - viewportCenterY,
    };
  }
}

/** 重置缩放与平移状态 */
function resetZoom(): void {
  imageScale.value = 1;
  imagePosition.value = { x: 0, y: 0 };
}

/** 放大图片 */
function zoomIn(): void {
  imageScale.value = Math.min(ZOOM_CONFIG.MAX, imageScale.value + ZOOM_CONFIG.STEP);
}

/** 缩小图片 */
function zoomOut(): void {
  imageScale.value = Math.max(ZOOM_CONFIG.MIN, imageScale.value - ZOOM_CONFIG.STEP);
}

/** 打开图片查看器并记录原焦点 */
function show(): void {
  lastActiveElement.value = document.activeElement as HTMLElement | null;
  isVisible.value = true;
  resetZoom();
  calculateInitialTransform();

  nextTick(() => {
    isAnimating.value = true;
    closeBtnEl.value?.focus();
  });
}

/** 关闭图片查看器并恢复原焦点 */
function hide(): void {
  calculateInitialTransform();
  isAnimating.value = false;

  setTimeout(() => {
    isVisible.value = false;
    if (lastActiveElement.value && document.body.contains(lastActiveElement.value)) {
      lastActiveElement.value.focus();
    }
    emit("close");
  }, 260);
}

/** 切换上一张图片 */
function prevImage(): void {
  if (hasPrevious.value) activeIndex.value -= 1;
}

/** 切换下一张图片 */
function nextImage(): void {
  if (hasNext.value) activeIndex.value += 1;
}

/**
 * 键盘快捷键与焦点陷阱处理
 * @param e - 键盘事件
 */
function handleKeyboardShortcuts(e: KeyboardEvent): void {
  if (!isVisible.value) return;

  if (e.key === "Tab") {
    const container = viewerEl.value;
    const focusable = container?.querySelectorAll(
      'm3e-icon-button:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (container && focusable?.length) {
      e.preventDefault();
      handleTabNavigation(container, focusable, e.shiftKey);
    }
    return;
  }

  switch (e.key) {
    case "Escape":
      hide();
      break;
    case "ArrowLeft":
      prevImage();
      break;
    case "ArrowRight":
      nextImage();
      break;
    case "+":
    case "=":
      zoomIn();
      break;
    case "-":
      zoomOut();
      break;
  }
}

useEventListener("keydown", handleKeyboardShortcuts);

/**
 * 滚轮缩放或按住 Shift 切图
 * @param e - 滚轮事件
 */
function handleWheel(e: WheelEvent): void {
  e.preventDefault();
  if (e.shiftKey) {
    if (e.deltaY > 0) nextImage();
    else prevImage();
  } else {
    const delta = e.deltaY > 0 ? -ZOOM_CONFIG.STEP : ZOOM_CONFIG.STEP;
    imageScale.value = Math.min(
      Math.max(imageScale.value + delta, ZOOM_CONFIG.MIN),
      ZOOM_CONFIG.MAX,
    );
  }
}

const dragStart = { x: 0, y: 0, imgX: 0, imgY: 0 };

/** 开始鼠标拖拽 */
function handleMouseDown(e: MouseEvent): void {
  e.preventDefault();
  isDragging.value = true;
  dragStart.x = e.clientX;
  dragStart.y = e.clientY;
  dragStart.imgX = imagePosition.value.x;
  dragStart.imgY = imagePosition.value.y;
}

/** 鼠标拖拽平移图片 */
function handleMouseMove(e: MouseEvent): void {
  if (!isDragging.value) return;
  const dx = (e.clientX - dragStart.x) / imageScale.value;
  const dy = (e.clientY - dragStart.y) / imageScale.value;
  imagePosition.value = { x: dragStart.imgX + dx, y: dragStart.imgY + dy };
}

let initialTouchDist = 0;
let initialTouchScale = 1;
let lastTouchPos = { x: 0, y: 0 };

/** 开始触摸手势 */
function handleTouchStart(e: TouchEvent): void {
  if (e.touches.length === 2) {
    isZooming.value = true;
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    initialTouchDist = Math.hypot(dx, dy);
    initialTouchScale = imageScale.value;
  } else if (e.touches.length === 1) {
    lastTouchPos = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }
}

/** 双指缩放或单指拖拽 */
function handleTouchMove(e: TouchEvent): void {
  if (isZooming.value && e.touches.length === 2) {
    e.preventDefault();
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    const dist = Math.hypot(dx, dy);
    imageScale.value = Math.min(
      Math.max((dist / initialTouchDist) * initialTouchScale, ZOOM_CONFIG.MIN),
      ZOOM_CONFIG.MAX_TOUCH,
    );
  } else if (e.touches.length === 1) {
    const touch = e.touches[0];
    const dx = touch.clientX - lastTouchPos.x;
    const dy = touch.clientY - lastTouchPos.y;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
      isDragging.value = true;
      imagePosition.value.x += dx;
      imagePosition.value.y += dy;
      lastTouchPos = { x: touch.clientX, y: touch.clientY };
    }
  }
}

watch(activeIndex, resetZoom);

onMounted(show);

defineExpose({ show, hide });
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isVisible"
      ref="viewerEl"
      class="ImageViewer"
      :class="{ animating: isAnimating }"
      role="dialog"
      aria-modal="true"
      aria-label="图片预览"
      tabindex="-1"
    >
      <div class="viewer-bar">
        <m3e-toolbar shape="rounded" elevated>
          <m3e-icon-button
            v-if="images.length > 1"
            :disabled="!hasPrevious"
            aria-label="上一张"
            @click="prevImage"
          >
            <m3e-icon name="chevron_left"></m3e-icon>
          </m3e-icon-button>
          <span v-if="images.length > 1" class="counter">
            {{ activeIndex + 1 }} / {{ images.length }}
          </span>
          <m3e-icon-button
            v-if="images.length > 1"
            :disabled="!hasNext"
            aria-label="下一张"
            @click="nextImage"
          >
            <m3e-icon name="chevron_right"></m3e-icon>
          </m3e-icon-button>
          <m3e-icon-button aria-label="缩小" @click="zoomOut">
            <m3e-icon name="remove"></m3e-icon>
          </m3e-icon-button>
          <m3e-icon-button aria-label="放大" @click="zoomIn">
            <m3e-icon name="add"></m3e-icon>
          </m3e-icon-button>
          <m3e-icon-button
            ref="closeBtnEl"
            variant="filled"
            aria-label="关闭预览"
            @click="hide"
          >
            <m3e-icon name="close"></m3e-icon>
          </m3e-icon-button>
        </m3e-toolbar>
      </div>

      <div
        class="content"
        @click.self="hide"
        @wheel="handleWheel"
        @touchstart="handleTouchStart"
        @touchmove="handleTouchMove"
        @touchend="isZooming = isDragging = false"
      >
        <img
          :src="currentImage"
          :alt="`预览图片 ${activeIndex + 1}`"
          class="content-image"
          :class="{ notransition: isDragging || isZooming }"
          @dblclick="resetZoom"
          @mousedown="handleMouseDown"
          @mousemove="handleMouseMove"
          @mouseup="isDragging = false"
          @mouseleave="isDragging = false"
          :style="{
            transform: isAnimating
              ? `scale(${imageScale}) translate(${imagePosition.x}px, ${imagePosition.y}px)`
              : `scale(${initialTransform.scale}) translate(${initialTransform.translateX}px, ${initialTransform.translateY}px)`,
            opacity: isAnimating ? 1 : 0,
            cursor: imageScale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in',
            maxWidth: `${winWidth * 0.85}px`,
            maxHeight: `${winHeight * 0.75}px`,
          }"
        />
      </div>
    </div>
  </Teleport>
</template>

<style lang="scss">
@use "../styles/components/ImageViewer";
</style>
