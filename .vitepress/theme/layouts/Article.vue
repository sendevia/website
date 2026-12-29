<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef } from "vue";
import { useClipboard, useMutationObserver, useResizeObserver, useThrottleFn } from "@vueuse/core";
import { useData } from "vitepress";
import { isClient } from "../utils/env";
import { formatDate, formatRelativeTime } from "../utils/date";
import { usePostsStore } from "../stores/posts";
import { useSearchHighlight } from "../composables/useSearchHighlight";
import { showSnackbar } from "../utils/snackbar";
import Header from "../components/Header.vue";
import PrevNext from "../components/PrevNext.vue";
import PageIndicator from "../components/PageIndicator.vue";
import ImageViewer from "../components/ImageViewer.vue";

useSearchHighlight();

/** 当前页面数据、前置元数据与语言 */
const { page, frontmatter, lang } = useData();
/** 剪贴板复制方法与复制成功状态 */
const { copy: copyToClipboard, copied: isCopied } = useClipboard();
/** 文章索引仓库 */
const postsStore = usePostsStore();

/** 文章最后更新时间对象 */
const lastUpdated = computed(() => {
  const value = page.value?.lastUpdated;
  return value ? new Date(value) : null;
});

/** 相对更新时间文本 */
const formattedLastUpdated = computed(() =>
  lastUpdated.value ? `编辑于 ${formatRelativeTime(lastUpdated.value, lang.value || "zh-CN")}` : "",
);

/** 格式化发布日期 */
const formattedPublishDate = computed(() =>
  frontmatter.value?.date
    ? formatDate(frontmatter.value.date, { locale: lang.value || "zh-CN" })
    : "",
);

/** 图片查看器是否展开 */
const showImageViewer = ref(false);
/** 当前预览图片索引 */
const currentImageIndex = ref(0);
/** 当前文章可预览图片 URL 列表 */
const articleImages = ref<string[]>([]);
/** 预览缩放动画起始位置 */
const imageOriginPosition = ref({ x: 0, y: 0, width: 0, height: 0 });
/** 文章主容器模板引用 */
const articleContentRef = useTemplateRef<HTMLElement>("articleContentRef");
/** 文章正文容器模板引用 */
const articleBodyRef = useTemplateRef<HTMLElement>("articleBodyRef");

/**
 * 获取正文内所有有效可预览图片元素（排除空 src、`data:` 与装饰图）
 * @returns 可预览图片元素列表
 */
function getPreviewableImages(): HTMLImageElement[] {
  const container = articleBodyRef.value ?? articleContentRef.value;
  if (!container) return [];
  return Array.from(container.querySelectorAll<HTMLImageElement>("img")).filter((img) => {
    const rawSrc = img.getAttribute("src") || "";
    if (!rawSrc || rawSrc.includes("data:") || img.getAttribute("aria-hidden") === "true") {
      return false;
    }
    return Boolean(img.src) && !img.src.includes("data:");
  });
}

/**
 * 打开图片查看器并记录点击图片的起始位置
 * @param index - 点击图片在可预览列表中的索引
 * @param target - 触发预览的图片元素
 * @param images - 可预览图片 URL 列表
 */
function openImageViewer(index: number, target: HTMLElement, images: string[]): void {
  articleImages.value = images;
  currentImageIndex.value = index;

  const rect = target.getBoundingClientRect();
  imageOriginPosition.value = {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    width: rect.width,
    height: rect.height,
  };
  showImageViewer.value = true;
}

/**
 * 解析事件源对应的已就绪可预览图片
 * @param target - DOM 事件源
 * @returns 命中的图片元素或 `null`
 */
function findPreviewImageTarget(target: EventTarget | null): HTMLImageElement | null {
  if (!(target instanceof HTMLImageElement)) return null;
  return target.dataset.previewReady === "true" ? target : null;
}

/**
 * 根据图片元素计算预览列表并打开查看器
 * @param img - 被激活的图片元素
 */
function openPreviewForElement(img: HTMLImageElement): void {
  const previewable = getPreviewableImages();
  const index = previewable.indexOf(img);
  if (index === -1) return;
  openImageViewer(
    index,
    img,
    previewable.map((item) => item.src),
  );
}

/**
 * 处理正文区点击事件委托
 * @param event - 鼠标点击事件
 */
function handleArticleClick(event: MouseEvent): void {
  const img = findPreviewImageTarget(event.target);
  if (img) openPreviewForElement(img);
}

/**
 * 处理正文区键盘按下事件委托（Enter 立即激活，Space 仅阻止滚动）
 * @param event - 键盘按下事件
 */
function handleArticleKeydown(event: KeyboardEvent): void {
  const img = findPreviewImageTarget(event.target);
  if (!img) return;
  if (event.key === "Enter") {
    event.preventDefault();
    openPreviewForElement(img);
  } else if (event.key === " ") {
    event.preventDefault();
  }
}

/**
 * 处理正文区键盘抬起事件委托（Space 抬起时激活）
 * @param event - 键盘抬起事件
 */
function handleArticleKeyup(event: KeyboardEvent): void {
  const img = findPreviewImageTarget(event.target);
  if (!img) return;
  if (event.key === " ") {
    event.preventDefault();
    openPreviewForElement(img);
  }
}

/** 批量读取后批量写入列表项目符号角度与有序列表缩进对齐，避免强制同步布局 */
function enhanceDomStyles(): void {
  const container = articleContentRef.value;
  if (!container) return;

  const ulItems = Array.from(container.querySelectorAll<HTMLElement>("ul li"));
  const bulletMeasurements = ulItems.map((el, index) => ({
    el,
    rotation: `${((index * 137) % 360) - 180}deg`,
    lineHeight: parseFloat(window.getComputedStyle(el).lineHeight),
  }));

  const olElements = Array.from(container.querySelectorAll<HTMLElement>("ol"));
  const olMeasurements = olElements.map((el) => {
    const startValue = parseInt(el.getAttribute("start") || "1", 10);
    const totalItems = el.querySelectorAll("li").length + (startValue - 1);
    const digitCount = Math.max(1, Math.floor(Math.log10(Math.max(1, totalItems))) + 1);
    return {
      el,
      paddingInlineStart: `${24 + (digitCount - 1) * 10}px`,
    };
  });

  for (const { el, rotation, lineHeight } of bulletMeasurements) {
    el.style.setProperty("--random-rotation", rotation);
    if (!Number.isNaN(lineHeight)) {
      el.style.setProperty("--bullet-top", `${lineHeight / 2 - 8}px`);
    }
  }

  for (const { el, paddingInlineStart } of olMeasurements) {
    el.style.setProperty("padding-inline-start", paddingInlineStart);
  }
}

/** 为正文内新增的可预览图片补充无障碍属性与就绪标记 */
function preparePreviewImages(): void {
  const container = articleBodyRef.value ?? articleContentRef.value;
  if (!container) return;

  const pendingImages = Array.from(
    container.querySelectorAll<HTMLImageElement>("img:not([data-preview-ready])"),
  );
  if (pendingImages.length === 0) return;

  const indexMap = new Map<HTMLImageElement, number>();
  getPreviewableImages().forEach((img, index) => {
    indexMap.set(img, index);
  });

  for (const el of pendingImages) {
    const previewIndex = indexMap.get(el);
    if (previewIndex === undefined) continue;
    const label = el.alt ? `放大查看图片：${el.alt}` : `放大查看第 ${previewIndex + 1} 张图片`;
    el.dataset.previewReady = "true";
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", label);
  }
}

/** 当前文章短链 ID */
const articleId = computed(() => {
  const path = page.value?.relativePath?.replace(/\.md$/, "");
  if (!path) return "";
  const lookupUrl = path.startsWith("/") ? path : `/${path}`;
  return postsStore.getPostByUrl(lookupUrl)?.id || "";
});

/** 当前文章短链相对路径 */
const shortLink = computed(() => (articleId.value ? `/p/${articleId.value}` : ""));

/** 复制短链地址并弹出 Snackbar 提示 */
async function copyShortLink(): Promise<void> {
  if (!shortLink.value) return;
  await copyToClipboard(`${window.location.origin}${shortLink.value}`);
  await showSnackbar("文章短链已复制");
}

if (isClient()) {
  const throttledEnhance = useThrottleFn(enhanceDomStyles, 150);
  useResizeObserver(articleContentRef, () => {
    throttledEnhance();
  });

  useMutationObserver(
    articleContentRef,
    () => {
      enhanceDomStyles();
      preparePreviewImages();
    },
    { childList: true, subtree: true },
  );

  onMounted(() => {
    void nextTick(() => {
      enhanceDomStyles();
      preparePreviewImages();
    });
  });
}
</script>

<template>
  <Header />
  <main id="article-content" ref="articleContentRef" tabindex="-1">
    <article
      ref="articleBodyRef"
      class="article-body"
      @click="handleArticleClick"
      @keydown="handleArticleKeydown"
      @keyup="handleArticleKeyup"
    >
      <Content />
    </article>
    <div class="post-info">
      <span v-if="formattedPublishDate" class="meta-item">
        <m3e-icon name="calendar_today"></m3e-icon>
        发布于 {{ formattedPublishDate }}
      </span>
      <ClientOnly>
        <span v-if="formattedLastUpdated" class="meta-item">
          <m3e-icon name="update"></m3e-icon>
          {{ formattedLastUpdated }}
        </span>
      </ClientOnly>
      <m3e-button
        v-if="articleId"
        class="article-id-btn"
        variant="text"
        size="extra-small"
        :aria-label="isCopied ? '已复制短链' : '复制短链'"
        @click="copyShortLink"
      >
        <m3e-icon slot="icon" :name="isCopied ? 'check' : 'link'"></m3e-icon>
        {{ isCopied ? "已复制" : articleId }}
      </m3e-button>
    </div>
    <PrevNext />
  </main>
  <aside id="article-aside" aria-label="文章目录侧边栏">
    <PageIndicator />
  </aside>
  <ImageViewer
    v-if="showImageViewer"
    v-model:current-index="currentImageIndex"
    :images="articleImages"
    :origin-position="imageOriginPosition"
    @close="showImageViewer = false"
  />
</template>

<style lang="scss">
@use "../styles/layouts/Article";
</style>
