<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import { usePreferredReducedMotion, useTimeoutFn } from "@vueuse/core";
import { useViewport } from "../composables/useViewport";
import { attachDialogLightDismiss } from "../utils/dialog";

/** 图片查看器组件属性 */
interface Props {
  /** 图片列表 */
  images: string[];
  /** 图片原始位置 */
  originPosition?: { x: number; y: number; width: number; height: number };
}

/** 解构后的响应式属性 */
const { images, originPosition = { x: 0, y: 0, width: 0, height: 0 } } = defineProps<Props>();

/** 组件事件定义 */
const emit = defineEmits<{
  close: [];
}>();

/** 当前显示的图片索引（双向绑定） */
const activeIndex = defineModel<number>("currentIndex", { required: true });

/** 缩放配置常量 */
const ZOOM_CONFIG = {
  MIN: 0.9,
  MAX: 2.5,
  MAX_TOUCH: 5.0,
  STEP: 0.2,
} as const;

/** 退出动画持续时间（毫秒） */
const EXIT_DURATION_MS = 260;

/** 原生对话框元素引用 */
const dialogEl = useTemplateRef<HTMLDialogElement>("dialogEl");
/** 关闭按钮元素引用 */
const closeBtnEl = useTemplateRef<HTMLElement>("closeBtnEl");
/** 是否正在播放展开态样式 */
const isAnimating = ref(false);
/** 当前缩放倍率 */
const imageScale = ref(1);
/** 是否处于双指缩放中 */
const isZooming = ref(false);
/** 是否处于拖拽平移中 */
const isDragging = ref(false);
/** 图片平移偏移量 */
const imagePosition = ref({ x: 0, y: 0 });
/** 飞入/飞出动画初始变换参数 */
const initialTransform = ref({ scale: 0, translateX: 0, translateY: 0 });

/** 共享视口尺寸 */
const { viewportWidth, viewportHeight } = useViewport();
/** 系统是否偏好减弱动效 */
const reducedMotion = usePreferredReducedMotion();

/** 是否处于关闭动画流程中（防止重复触发） */
let isClosing = false;
/** 轻触关闭降级监听清理函数 */
let detachLightDismiss: (() => void) | null = null;

/** 延迟关闭原生对话框以等待退出动画结束 */
const { start: startCloseTimer, stop: stopCloseTimer } = useTimeoutFn(
  finishClose,
  EXIT_DURATION_MS,
  { immediate: false },
);

/** 当前预览的图片 URL */
const currentImage = computed(() => images[activeIndex.value]);
/** 是否存在上一张图片 */
const hasPrevious = computed(() => activeIndex.value > 0);
/** 是否存在下一张图片 */
const hasNext = computed(() => activeIndex.value < images.length - 1);

/** 计算图片飞入动画初始变换 */
function calculateInitialTransform(): void {
  const { x, y, width, height } = originPosition;
  if (width > 0 && height > 0) {
    const viewportCenterX = viewportWidth.value / 2;
    const viewportCenterY = viewportHeight.value / 2;
    const targetWidth = Math.min(viewportWidth.value * 0.85, viewportHeight.value * 0.75);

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

/** 关闭原生对话框并向父组件发送关闭事件 */
function finishClose(): void {
  stopCloseTimer();
  isClosing = false;
  if (dialogEl.value?.open) {
    dialogEl.value.close();
  }
  emit("close");
}

/** 打开图片查看器 */
function show(): void {
  stopCloseTimer();
  isClosing = false;
  resetZoom();
  calculateInitialTransform();
  if (dialogEl.value && !dialogEl.value.open) {
    dialogEl.value.showModal();
  }
  void nextTick(() => {
    isAnimating.value = true;
    closeBtnEl.value?.focus();
  });
}

/** 关闭图片查看器 */
function hide(): void {
  if (isClosing) return;
  isClosing = true;
  calculateInitialTransform();
  isAnimating.value = false;

  if (reducedMotion.value === "reduce") {
    finishClose();
    return;
  }
  startCloseTimer();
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
 * 处理查看器内键盘快捷键
 * @param e - 键盘事件
 */
function handleKeyboardShortcuts(e: KeyboardEvent): void {
  if (!dialogEl.value?.open) return;

  switch (e.key) {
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

/** 鼠标拖拽起始坐标 */
const dragStart = { x: 0, y: 0, imgX: 0, imgY: 0 };

/**
 * 开始鼠标拖拽
 * @param e - 鼠标按下事件
 */
function handleMouseDown(e: MouseEvent): void {
  e.preventDefault();
  isDragging.value = true;
  dragStart.x = e.clientX;
  dragStart.y = e.clientY;
  dragStart.imgX = imagePosition.value.x;
  dragStart.imgY = imagePosition.value.y;
}

/**
 * 鼠标拖拽平移图片
 * @param e - 鼠标移动事件
 */
function handleMouseMove(e: MouseEvent): void {
  if (!isDragging.value) return;
  const dx = (e.clientX - dragStart.x) / imageScale.value;
  const dy = (e.clientY - dragStart.y) / imageScale.value;
  imagePosition.value = { x: dragStart.imgX + dx, y: dragStart.imgY + dy };
}

/** 双指缩放起始距离 */
let initialTouchDist = 0;
/** 双指缩放起始倍率 */
let initialTouchScale = 1;
/** 单指拖拽上一次触点坐标 */
let lastTouchPos = { x: 0, y: 0 };

/**
 * 开始触摸手势
 * @param e - 触摸开始事件
 */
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

/**
 * 双指缩放或单指拖拽
 * @param e - 触摸移动事件
 */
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

onMounted(() => {
  if (dialogEl.value) {
    detachLightDismiss = attachDialogLightDismiss(dialogEl.value, hide);
  }
  show();
});

onBeforeUnmount(() => {
  stopCloseTimer();
  detachLightDismiss?.();
  detachLightDismiss = null;
});

defineExpose({ show, hide });
</script>

<template>
  <dialog
    ref="dialogEl"
    class="ImageViewer"
    :class="{ animating: isAnimating }"
    closedby="any"
    aria-label="图片预览"
    @cancel.prevent="hide"
    @keydown="handleKeyboardShortcuts"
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
        <m3e-icon-button ref="closeBtnEl" variant="filled" aria-label="关闭预览" @click="hide">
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
        :style="{
          transform: isAnimating
            ? `scale(${imageScale}) translate(${imagePosition.x}px, ${imagePosition.y}px)`
            : `scale(${initialTransform.scale}) translate(${initialTransform.translateX}px, ${initialTransform.translateY}px)`,
          opacity: isAnimating ? 1 : 0,
          cursor: imageScale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in',
          maxWidth: `${viewportWidth * 0.85}px`,
          maxHeight: `${viewportHeight * 0.75}px`,
        }"
        @dblclick="resetZoom"
        @mousedown="handleMouseDown"
        @mousemove="handleMouseMove"
        @mouseup="isDragging = false"
        @mouseleave="isDragging = false"
      />
    </div>
  </dialog>
</template>

<style lang="scss">
@use "../styles/components/ImageViewer";
</style>
