<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useClipboard, useFetch, useLocalStorage, useStyleTag } from "@vueuse/core";
import { showSnackbar } from "../../utils/snackbar";

const emit = defineEmits<{
  updateToolInfo: [
    info: {
      title: string;
      description: string;
      tips: { icon: string; desc: string }[];
    },
  ];
}>();

emit("updateToolInfo", {
  title: "Material Symbol 字体文件下载",
  description:
    "你可以在这里输入需要的 Material Symbol 图标名称，获取到只包含这些图标的 woff2 字体文件。",
  tips: [
    { icon: "add", desc: "添加新的图标" },
    { icon: "download", desc: "下载生成的字体文件" },
    { icon: "link", desc: "复制 URL" },
    { icon: "copy_all", desc: "复制图标列表" },
    { icon: "clear_all", desc: "清空所有图标" },
    { icon: "delete_forever", desc: "移除单个图标" },
  ],
});

/** Google Fonts Material Symbols 基础地址 */
const BASE_FONT_URL =
  "https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200";

/** 输入框当前值 */
const iconNamesInput = ref("");

/** 图标名称持久化队列 */
const iconQueue = useLocalStorage<string[]>("icon-queue", [], {
  serializer: {
    read: (raw: string) => {
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.sort((a, b) => a.localeCompare(b)) : [];
      } catch {
        return [];
      }
    },
    write: (value: string[]) => JSON.stringify(value),
  },
});

/** 是否正在下载字体文件 */
const isDownloading = ref(false);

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
  const url = `${BASE_FONT_URL}&icon_names=${name}&display=swap`;
  try {
    const { data } = await useFetch(url).text();
    if (data.value) {
      iconCssCache.value[name] = data.value;
    }
  } catch (error) {
    console.error(`获取图标 ${name} 失败:`, error);
  }
}

watch(
  iconQueue,
  (newQueue) => {
    const uniqueNames = [...new Set(newQueue)];
    for (const name of uniqueNames) {
      if (!iconCssCache.value[name]) {
        void fetchIconCss(name);
      }
    }
  },
  { immediate: true, deep: true },
);

/** 为每个队列项生成隔离字体声明以支持实时预览 */
const scopedStyleContent = computed(() => {
  let combinedStyles = "";
  iconQueue.value.forEach((name, index) => {
    const raw = iconCssCache.value[name];
    if (raw) {
      const uniqueId = `item-${name}-${index}`;
      const familyName = `preview-${index}`;
      const transformed = raw
        .replace(/'Material Symbols Outlined'/g, `'${familyName}'`)
        .replace(/\.material-symbols-outlined/g, `.${uniqueId}`);
      combinedStyles += `${transformed}\n`;
    }
  });
  return combinedStyles;
});

useStyleTag(scopedStyleContent);

const { copy: copyUrl, copied: urlCopied } = useClipboard({ source: fullUrl });
const iconListString = computed(() => iconQueue.value.join(", "));
const { copy: copyList, copied: listCopied } = useClipboard({ source: iconListString });

/** 重复添加时抖动提示的索引集合 */
const duplicateIndices = ref<Set<number>>(new Set());

/**
 * 同步 `m3e-text-field` 的输入值
 * @param event - 输入事件
 */
function handleInput(event: Event): void {
  const target = event.target as (HTMLElement & { value?: string }) | null;
  iconNamesInput.value = target?.value ?? "";
}

/** 将输入框中的图标名称解析并加入队列 */
function addToQueue(): void {
  const input = iconNamesInput.value.trim();
  if (!input) return;

  const names = input
    .split(/[,，\s]+/)
    .map((n) => n.replace(/[^a-zA-Z0-9_]/g, ""))
    .filter((n) => n.length > 0);

  for (const name of names) {
    const existingIndex = iconQueue.value.indexOf(name);
    if (existingIndex !== -1) {
      duplicateIndices.value.add(existingIndex);
    } else {
      iconQueue.value.push(name);
    }
  }

  iconQueue.value.sort((a, b) => a.localeCompare(b));
  iconNamesInput.value = "";
}

/** 移除重复提示状态 */
function onAnimationEnd(index: number): void {
  duplicateIndices.value.delete(index);
}

/**
 * 从队列移除指定索引的图标
 * @param index - 图标索引
 */
function removeFromQueue(index: number): void {
  iconQueue.value.splice(index, 1);
  duplicateIndices.value.delete(index);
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
    const { data: cssText, error: cssError } = await useFetch(fullUrl.value).text();
    if (cssError.value || !cssText.value) {
      throw new Error(String(cssError.value) || "无法获取 CSS 内容");
    }

    const match = cssText.value.match(/src:\s*url\((.*?)\)/);
    if (!match?.[1]) {
      throw new Error("无法从 CSS 中解析出字体 URL");
    }

    const fontUrl = match[1].replace(/['"]/g, "");
    const { data: fontBlob, error: fontError } = await useFetch(fontUrl).blob();
    if (fontError.value || !fontBlob.value) {
      throw new Error(String(fontError.value) || "无法获取字体文件");
    }

    const downloadLink = document.createElement("a");
    downloadLink.href = URL.createObjectURL(fontBlob.value);
    downloadLink.download = "MaterialSymbolsOutlined.woff2";
    downloadLink.click();
    URL.revokeObjectURL(downloadLink.href);
    await showSnackbar("字体文件已开始下载");
  } catch (error) {
    console.error("字体下载失败:", error);
    await showSnackbar("下载失败，请检查网络连接");
  } finally {
    isDownloading.value = false;
  }
}

/** 清空图标队列 */
function clearQueue(): void {
  iconQueue.value = [];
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
          id="msdl-copy-url"
          variant="standard"
          :aria-label="urlCopied ? '已复制 URL' : '复制 URL'"
          @click="handleCopyUrl"
        >
          <m3e-icon :name="urlCopied ? 'check' : 'link'"></m3e-icon>
        </m3e-icon-button>
        <m3e-tooltip for="msdl-copy-url">复制 URL</m3e-tooltip>

        <m3e-icon-button
          id="msdl-copy-list"
          variant="standard"
          :aria-label="listCopied ? '已复制列表' : '复制列表'"
          @click="handleCopyList"
        >
          <m3e-icon :name="listCopied ? 'check' : 'copy_all'"></m3e-icon>
        </m3e-icon-button>
        <m3e-tooltip for="msdl-copy-list">复制列表</m3e-tooltip>

        <m3e-icon-button
          id="msdl-clear-all"
          variant="standard"
          aria-label="清空队列"
          @click="clearQueue"
        >
          <m3e-icon name="clear_all"></m3e-icon>
        </m3e-icon-button>
        <m3e-tooltip for="msdl-clear-all">清空队列</m3e-tooltip>
      </div>

      <div class="grid">
        <button
          v-for="(name, index) in iconQueue"
          :key="`${name}-${index}`"
          type="button"
          class="item"
          :class="{ duplicate: duplicateIndices.has(index) }"
          :aria-label="`移除图标 ${name}`"
          @animationend="onAnimationEnd(index)"
          @click="removeFromQueue(index)"
        >
          <span class="preview-icon" :class="`item-${name}-${index}`" aria-hidden="true">{{
            name
          }}</span>
          <span class="icon-name">{{ name }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use "../../styles/components/Tools/MaterialSymbolDL";
</style>
