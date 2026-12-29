<script setup lang="ts">
import { useClipboard } from "@vueuse/core";
import { showSnackbar } from "../utils/snackbar";

/** 标题锚点链接组件属性 */
interface Props {
  /** 锚点链接地址 */
  href: string;
  /** Material Symbols 图标名 */
  symbol?: string;
  /** 附加类名 */
  className?: string;
}

/** 解构后的响应式属性 */
const { href, symbol = "link", className = "" } = defineProps<Props>();

/** 剪贴板写入方法 */
const { copy } = useClipboard();

/**
 * 复制带锚点的完整页面链接并弹出提示
 * @param event - 点击事件
 */
async function handleClick(event: MouseEvent): Promise<void> {
  event.preventDefault();
  const anchorId = href.startsWith("#") ? href : `#${href}`;
  const fullUrl = `${window.location.origin}${window.location.pathname}${anchorId}`;
  await copy(fullUrl);
  await showSnackbar("标题链接已复制");
}
</script>

<template>
  <span :class="className">
    <m3e-icon-button
      class="symbol-btn"
      variant="standard"
      size="small"
      :href="href"
      aria-label="复制标题链接"
      @click="handleClick"
    >
      <m3e-icon :name="symbol || 'link'"></m3e-icon>
    </m3e-icon-button>
  </span>
</template>

<style lang="scss">
@use "../styles/components/AnchorLink";
</style>
