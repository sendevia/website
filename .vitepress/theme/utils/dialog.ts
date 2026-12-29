import { isClient } from "./env";

/**
 * 检测当前浏览器是否原生支持 `<dialog closedby>` 属性
 * @returns 支持原生 `closedBy` 时返回 `true`
 */
export function supportsDialogClosedBy(): boolean {
  return (
    isClient() &&
    typeof HTMLDialogElement !== "undefined" &&
    "closedBy" in HTMLDialogElement.prototype
  );
}

/**
 * 判断指针事件坐标是否落在对话框内容矩形外部
 * @param dialogEl - 目标原生对话框元素
 * @param event - 指针事件
 * @returns 坐标位于边界外部时返回 `true`
 */
function isOutsideDialog(dialogEl: HTMLDialogElement, event: PointerEvent): boolean {
  const rect = dialogEl.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

/**
 * 为原生 `<dialog>` 挂载轻触关闭回退逻辑（支持 `closedby` 时直接返回空清理函数）
 * @param dialogEl - 目标原生对话框元素
 * @param onDismiss - 自定义关闭回调，未提供时调用 `dialogEl.close()`
 * @returns 移除事件监听的清理函数
 */
export function attachDialogLightDismiss(
  dialogEl: HTMLDialogElement,
  onDismiss?: () => void,
): () => void {
  if (supportsDialogClosedBy()) {
    return () => {};
  }

  /** 标记按下事件是否起始于对话框外部 */
  let startedOutside = false;

  /** 记录 pointerdown 是否发生在对话框遮罩区域 */
  const handlePointerDown = (event: PointerEvent): void => {
    startedOutside = event.target === dialogEl && isOutsideDialog(dialogEl, event);
  };

  /** 当 pointerdown 与 pointerup 均落在外部时触发关闭 */
  const handlePointerUp = (event: PointerEvent): void => {
    if (!startedOutside || !dialogEl.open) {
      startedOutside = false;
      return;
    }
    startedOutside = false;
    if (isOutsideDialog(dialogEl, event)) {
      if (onDismiss) {
        onDismiss();
      } else {
        dialogEl.close();
      }
    }
  };

  /** 指针取消时重置状态 */
  const handlePointerCancel = (): void => {
    startedOutside = false;
  };

  dialogEl.addEventListener("pointerdown", handlePointerDown);
  dialogEl.addEventListener("pointerup", handlePointerUp);
  dialogEl.addEventListener("pointercancel", handlePointerCancel);

  return () => {
    dialogEl.removeEventListener("pointerdown", handlePointerDown);
    dialogEl.removeEventListener("pointerup", handlePointerUp);
    dialogEl.removeEventListener("pointercancel", handlePointerCancel);
  };
}
