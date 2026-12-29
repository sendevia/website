import { isClient } from "./env";

/**
 * 在客户端显示 Material 3 Expressive 底部轻量提示条
 * @param message - 提示文本
 * @param duration - 自动关闭毫秒数
 */
export async function showSnackbar(message: string, duration = 2200): Promise<void> {
  if (!isClient()) return;
  const { M3eSnackbar } = await import("@m3e/web/snackbar");
  M3eSnackbar.open(message, { duration });
}
