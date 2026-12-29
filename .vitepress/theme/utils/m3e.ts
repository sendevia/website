import { isClient } from "./env";

/**
 * 客户端注册站点使用的 `@m3e/web` 自定义元素模块。
 * 在 SSR 阶段跳过执行，避免访问浏览器全局对象。
 */
export async function registerM3eComponents(): Promise<void> {
  if (!isClient()) return;

  await Promise.all([
    import("@m3e/web/theme"),
    import("@m3e/web/icon"),
    import("@m3e/web/button"),
    import("@m3e/web/icon-button"),
    import("@m3e/web/fab"),
    import("@m3e/web/button-group"),
    import("@m3e/web/app-bar"),
    import("@m3e/web/nav-bar"),
    import("@m3e/web/nav-rail"),
    import("@m3e/web/card"),
    import("@m3e/web/carousel"),
    import("@m3e/web/chips"),
    import("@m3e/web/dialog"),
    import("@m3e/web/divider"),
    import("@m3e/web/list"),
    import("@m3e/web/loading-indicator"),
    import("@m3e/web/paginator"),
    import("@m3e/web/search"),
    import("@m3e/web/snackbar"),
    import("@m3e/web/text-field"),
    import("@m3e/web/toc"),
    import("@m3e/web/toolbar"),
    import("@m3e/web/tooltip"),
  ]);
}
