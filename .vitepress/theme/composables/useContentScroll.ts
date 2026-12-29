import { inject, provide, ref, type InjectionKey, type Ref } from "vue";
import { isClient } from "../utils/env";

/** 主内容滚动容器的依赖注入键 */
export const CONTENT_SCROLL_EL_KEY: InjectionKey<Ref<HTMLElement | null>> =
  Symbol("content-scroll-el");

/**
 * 向子组件注入主内容滚动容器引用
 * @param elRef - 滚动容器 DOM 引用
 */
export function provideContentScroll(elRef: Ref<HTMLElement | null>): void {
  provide(CONTENT_SCROLL_EL_KEY, elRef);
}

/**
 * 获取主内容滚动容器引用与回到顶部方法
 * @returns 滚动容器引用及 `scrollToTop` 辅助函数
 */
export function useContentScroll() {
  const scrollContainer = inject(CONTENT_SCROLL_EL_KEY, () => ref<HTMLElement | null>(null), true);

  /**
   * 将当前滚动容器（或回退至窗口）滚动到顶部
   * @param behavior - 滚动行为，默认 `"smooth"`
   */
  function scrollToTop(behavior: ScrollBehavior = "smooth"): void {
    if (!isClient()) return;
    const container = scrollContainer.value;
    if (container) {
      container.scrollTo({ top: 0, behavior });
      return;
    }
    window.scrollTo({ top: 0, behavior });
  }

  return {
    scrollContainer,
    scrollToTop,
  };
}
