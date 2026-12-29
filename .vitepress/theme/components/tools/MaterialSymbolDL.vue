<script setup lang="ts">
import { computed, ref, useId, watch } from "vue";
import { useClipboard, useLocalStorage, useStyleTag } from "@vueuse/core";
import type { M3eValueInputElement } from "../../types";
import { showSnackbar } from "../../utils/snackbar";

/** Google Fonts Material Symbols 基础地址 */
const BASE_FONT_URL =
  "https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200";

/** 网络请求超时时间（毫秒） */
const FETCH_TIMEOUT_MS = 10000;

/** 复制 URL 按钮唯一 ID */
const copyUrlBtnId = useId();
/** 复制图标列表按钮唯一 ID */
const copyListBtnId = useId();
/** 清空队列按钮唯一 ID */
const clearAllBtnId = useId();

/**
 * 规范化图标队列（去重并按字典序排列）
 * @param items - 原始反序列化数据
 * @returns 去重且已排序的图标名数组
 */
function normalizeQueue(items: unknown): string[] {
  if (!Array.isArray(items)) return [];
  const unique = [...new Set(items.filter((item): item is string => typeof item === "string"))];
  return unique.toSorted((a, b) => a.localeCompare(b));
}

/**
 * 生成图标预览节点的隔离 CSS 类名
 * @param name - 图标名称
 * @returns 唯一 CSS 类名
 */
function previewClass(name: string): string {
  return `item-${name}`;
}

/** 输入框当前值 */
const iconNamesInput = ref("");

/** 图标名称持久化队列 */
const iconQueue = useLocalStorage<string[]>("icon-queue", [], {
  serializer: {
    read: (raw: string) => {
      try {
        return normalizeQueue(JSON.parse(raw));
      } catch {
        return [];
      }
    },
    write: (value: string[]) => JSON.stringify(value),
  },
});

/** 是否正在下载字体文件 */
const isDownloading = ref(false);

/** 重复添加时抖动提示的图标名集合 */
const duplicateNames = ref<Set<string>>(new Set());

/** 完整的 Google Fonts 子集 CSS 地址 */
const fullUrl = computed(() => {
  const names = iconQueue.value.join(",");
  return names ? `${BASE_FONT_URL}&icon_names=${names}&display=swap` : "";
});

/** 图标预览 CSS 本地缓存 */
const iconCssCache = useLocalStorage<Record<string, string>>("icon-cache", {});

/**
 * 拉取单个图标的预览 CSS 并缓存
 * @param name - Material Symbols 图标名
 */
async function fetchIconCss(name: string): Promise<void> {
  if (iconCssCache.value[name]) return;
  const url = `${BASE_FONT_URL}&icon_names=${encodeURIComponent(name)}&display=swap`;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`);
    }
    const cssText = await response.text();
    if (cssText) {
      iconCssCache.value[name] = cssText;
    }
  } catch (error) {
    console.error(new Error(`获取图标 ${name} 失败`, { cause: error }));
  }
}

watch(
  iconQueue,
  (newQueue) => {
    for (const name of newQueue) {
      if (!iconCssCache.value[name]) {
        void fetchIconCss(name);
      }
    }
  },
  { immediate: true },
);

/** 为每个队列项生成隔离字体声明以支持实时预览 */
const scopedStyleContent = computed(() => {
  let combinedStyles = "";
  for (const name of iconQueue.value) {
    const raw = iconCssCache.value[name];
    if (raw) {
      const className = previewClass(name);
      const familyName = `preview-${name}`;
      const transformed = raw
        .replace(/'Material Symbols Outlined'/g, `'${familyName}'`)
        .replace(/\.material-symbols-outlined/g, `.${className}`);
      combinedStyles += `${transformed}\n`;
    }
  }
  return combinedStyles;
});

useStyleTag(scopedStyleContent);

/** 复制字体请求 URL 的剪贴板状态 */
const { copy: copyUrl, copied: urlCopied } = useClipboard({ source: fullUrl });
/** 逗号分隔的图标列表文本 */
const iconListString = computed(() => iconQueue.value.join(", "));
/** 复制图标列表的剪贴板状态 */
const { copy: copyList, copied: listCopied } = useClipboard({ source: iconListString });

/**
 * 同步 `m3e-text-field` 的输入值
 * @param event - 输入事件
 */
function handleInput(event: Event): void {
  const target = event.target as M3eValueInputElement | null;
  iconNamesInput.value = target?.value ?? "";
}

/** 将输入框中的图标名称去重排序后加入队列 */
function addToQueue(): void {
  const input = iconNamesInput.value.trim();
  if (!input) return;

  const names = input
    .split(/[,，\s]+/)
    .map((n) => n.replace(/[^a-zA-Z0-9_]/g, ""))
    .filter((n) => n.length > 0);

  const nextSet = new Set(iconQueue.value);
  for (const name of names) {
    if (nextSet.has(name)) {
      duplicateNames.value.add(name);
    } else {
      nextSet.add(name);
    }
  }

  iconQueue.value = [...nextSet].toSorted((a, b) => a.localeCompare(b));
  iconNamesInput.value = "";
}

/**
 * 动画结束后移除重复提示状态
 * @param name - 图标名称
 */
function onAnimationEnd(name: string): void {
  duplicateNames.value.delete(name);
}

/**
 * 从队列移除指定图标
 * @param name - 图标名称
 */
function removeFromQueue(name: string): void {
  iconQueue.value = iconQueue.value.filter((item) => item !== name);
  duplicateNames.value.delete(name);
}

/** 复制完整字体请求 URL */
async function handleCopyUrl(): Promise<void> {
  await copyUrl();
  await showSnackbar("字体 URL 已复制");
}

/** 复制当前图标名称列表 */
async function handleCopyList(): Promise<void> {
  await copyList();
  await showSnackbar("图标列表已复制");
}

/** 下载合并后的 `.woff2` 子集字体文件 */
async function downloadFont(): Promise<void> {
  if (iconQueue.value.length === 0 || isDownloading.value) return;

  isDownloading.value = true;
  try {
    const cssResponse = await fetch(fullUrl.value, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!cssResponse.ok) {
      throw new Error(`无法获取 CSS 内容 (${cssResponse.status})`);
    }
    const cssText = await cssResponse.text();
    const match = cssText.match(/src:\s*url\((.*?)\)/);
    if (!match?.[1]) {
      throw new Error("无法从 CSS 中解析出字体 URL");
    }

    const fontUrl = match[1].replace(/['"]/g, "");
    const fontResponse = await fetch(fontUrl, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!fontResponse.ok) {
      throw new Error(`无法获取字体文件 (${fontResponse.status})`);
    }
    const fontBlob = await fontResponse.blob();

    const objectUrl = URL.createObjectURL(fontBlob);
    const downloadLink = document.createElement("a");
    downloadLink.href = objectUrl;
    downloadLink.download = "MaterialSymbolsOutlined.woff2";
    downloadLink.click();
    URL.revokeObjectURL(objectUrl);
    await showSnackbar("字体文件已开始下载");
  } catch (error) {
    console.error(new Error("字体下载失败", { cause: error }));
    await showSnackbar("下载失败，请检查网络连接");
  } finally {
    isDownloading.value = false;
  }
}

/** 清空图标队列与重复状态 */
function clearQueue(): void {
  iconQueue.value = [];
  duplicateNames.value.clear();
}
</script>

<template>
  <div class="MaterialSymbolDL">
    <div class="section input">
      <m3e-text-field
        class="icon-input"
        variant="outlined"
        label="图标名称"
        placeholder="输入多个名称，用逗号或空格分隔"
        clearable
        :value="iconNamesInput"
        @input="handleInput"
        @clear="iconNamesInput = ''"
        @keyup.enter="addToQueue"
      ></m3e-text-field>
      <m3e-button variant="filled" @click="addToQueue">
        <m3e-icon slot="icon" name="add"></m3e-icon>
        添加图标
      </m3e-button>
    </div>

    <div v-if="iconQueue.length > 0" class="section queue">
      <div class="header">
        <m3e-button variant="tonal" :loading="isDownloading" @click="downloadFont">
          <m3e-icon slot="icon" name="download"></m3e-icon>
          {{ isDownloading ? "下载中..." : `下载字体 (${iconQueue.length}个)` }}
        </m3e-button>
        <m3e-icon-button
          :id="copyUrlBtnId"
          variant="standard"
          :aria-label="urlCopied ? '已复制 URL' : '复制 URL'"
          @click="handleCopyUrl"
        >
          <m3e-icon :name="urlCopied ? 'check' : 'link'"></m3e-icon>
        </m3e-icon-button>
        <m3e-tooltip :for="copyUrlBtnId">复制 URL</m3e-tooltip>

        <m3e-icon-button
          :id="copyListBtnId"
          variant="standard"
          :aria-label="listCopied ? '已复制列表' : '复制列表'"
          @click="handleCopyList"
        >
          <m3e-icon :name="listCopied ? 'check' : 'copy_all'"></m3e-icon>
        </m3e-icon-button>
        <m3e-tooltip :for="copyListBtnId">复制列表</m3e-tooltip>

        <m3e-icon-button
          :id="clearAllBtnId"
          variant="standard"
          aria-label="清空队列"
          @click="clearQueue"
        >
          <m3e-icon name="clear_all"></m3e-icon>
        </m3e-icon-button>
        <m3e-tooltip :for="clearAllBtnId">清空队列</m3e-tooltip>
      </div>

      <div class="grid">
        <button
          v-for="name in iconQueue"
          :key="name"
          type="button"
          class="item"
          :class="{ duplicate: duplicateNames.has(name) }"
          :aria-label="`移除图标 ${name}`"
          @animationend="onAnimationEnd(name)"
          @click="removeFromQueue(name)"
        >
          <span class="preview-icon" :class="previewClass(name)" aria-hidden="true">{{
            name
          }}</span>
          <span class="icon-name">{{ name }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use "../../styles/components/tools/MaterialSymbolDL";
</style>
