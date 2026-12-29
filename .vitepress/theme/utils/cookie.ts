import { isClient } from "./env";

/**
 * 设置 Cookie（默认 `SameSite=Lax`，HTTPS 下附加 `Secure`）
 * @param name - Cookie 名称
 * @param value - Cookie 值
 * @param days - 过期天数（默认 365 天）
 */
export function setCookie(name: string, value: string, days: number = 365): void {
  if (!isClient()) return;

  const expires = days
    ? `; expires=${new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString()}`
    : "";
  const secure = window.location.protocol === "https:" ? "; Secure" : "";

  document.cookie = `${name}=${encodeURIComponent(value)}${expires}; path=/; SameSite=Lax${secure}`;
}

/**
 * 读取指定名称的 Cookie 值
 * @param name - Cookie 名称
 * @returns Cookie 值，不存在时返回 `null`
 */
export function getCookie(name: string): string | null {
  if (!isClient()) return null;

  const prefix = `${name}=`;
  for (const part of document.cookie.split(";")) {
    const entry = part.trim();
    if (entry.startsWith(prefix)) {
      return decodeURIComponent(entry.slice(prefix.length));
    }
  }

  return null;
}

/**
 * 删除指定名称的 Cookie
 * @param name - Cookie 名称
 */
export function deleteCookie(name: string): void {
  setCookie(name, "", -1);
}
