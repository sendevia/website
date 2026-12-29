import { computed } from "vue";
import { createSharedComposable, useWindowSize } from "@vueuse/core";
import { isClient } from "../utils/env";

/** 站点响应式视口断点常量（px） */
export const VIEWPORT_BREAKPOINTS = {
  mobile: 600,
  tablet: 840,
  desktop: 1200,
  large: 1600,
} as const;

/** 共享的响应式窗口尺寸源 */
const useSharedWindowSize = createSharedComposable(() =>
  useWindowSize({
    initialWidth: isClient() ? window.innerWidth : VIEWPORT_BREAKPOINTS.desktop,
    initialHeight: isClient() ? window.innerHeight : 800,
  }),
);

/**
 * 提供全局共享的响应式视口尺寸、导航断点与瀑布流列数
 * @returns 视口尺寸及断点派生状态
 */
export function useViewport() {
  const { width: viewportWidth, height: viewportHeight } = useSharedWindowSize();

  /** 是否处于桌面端导航宽度（> 840px） */
  const isDesktopNav = computed(() => viewportWidth.value > VIEWPORT_BREAKPOINTS.tablet);

  /** 是否处于平板及以上宽度（>= 840px） */
  const isTabletUp = computed(() => viewportWidth.value >= VIEWPORT_BREAKPOINTS.tablet);

  /** 是否超过移动端紧凑宽度（> 600px） */
  const isMobileWide = computed(() => viewportWidth.value > VIEWPORT_BREAKPOINTS.mobile);

  /** 文章瀑布流自适应列数 */
  const masonryColumns = computed(() => {
    if (viewportWidth.value >= VIEWPORT_BREAKPOINTS.large) return 4;
    if (viewportWidth.value >= VIEWPORT_BREAKPOINTS.tablet) return 3;
    if (viewportWidth.value >= VIEWPORT_BREAKPOINTS.mobile) return 2;
    return 1;
  });

  return {
    viewportWidth,
    viewportHeight,
    isDesktopNav,
    isTabletUp,
    isMobileWide,
    masonryColumns,
  };
}
