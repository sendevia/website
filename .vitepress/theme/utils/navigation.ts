import type { Router } from "vitepress";

/** 匹配外部协议或协议相对地址的正则 */
const EXTERNAL_LINK_RE = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i;

/** 匹配 URL origin 前缀的正则 */
const ORIGIN_RE = /^[a-z][a-z\d+.-]*:\/\/[^/]+/i;

/** 匹配查询串或锚点片段的正则 */
const QUERY_OR_HASH_RE = /[?#].*$/;

/**
 * 判断链接是否为外部链接
 * @param link - 目标链接地址
 * @returns 为外部协议或协议相对链接时返回 `true`
 */
export function isExternalLink(link: string): boolean {
  return EXTERNAL_LINK_RE.test(link.trim());
}

/**
 * 规范化站内路由路径，便于跨 `.md`、`.html`、尾部斜杠与 URL 编码比较
 * @param path - 原始路径或 URL
 * @returns 去除 origin、后缀及首尾斜杠后的规范化路径
 */
export function normalizeRoutePath(path: string): string {
  const withoutOrigin = path.trim().replace(ORIGIN_RE, "").replace(QUERY_OR_HASH_RE, "");

  let decoded = withoutOrigin;
  try {
    decoded = decodeURIComponent(withoutOrigin);
  } catch {
    decoded = withoutOrigin;
  }

  return decoded
    .replace(/(?:^|\/)index\.(md|html)$/i, "")
    .replace(/\.(md|html)$/i, "")
    .replace(/\/+$/, "")
    .replace(/^\/+/, "");
}

/**
 * 比较两个路径是否指向同一站内路由
 * @param a - 路径 A
 * @param b - 路径 B
 * @returns 规范化后相等时返回 `true`
 */
export function isSameRoutePath(a: string, b: string): boolean {
  return normalizeRoutePath(a) === normalizeRoutePath(b);
}

/**
 * 判断鼠标事件是否为未携带修饰键的普通左键点击
 * @param event - 鼠标点击事件
 * @returns 为普通左键点击时返回 `true`
 */
export function isPlainLeftClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

/**
 * 拦截站内普通左键点击并通过 VitePress 路由器执行 SPA 跳转
 * @param event - 鼠标点击事件
 * @param url - 目标 URL
 * @param router - VitePress 路由实例
 */
export function navigateSpa(event: MouseEvent, url: string, router: Router): void {
  if (isExternalLink(url) || !isPlainLeftClick(event)) return;
  event.preventDefault();
  void router.go(url);
}
