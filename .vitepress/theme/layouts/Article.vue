<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from "vue";
import { useEventListener, useMutationObserver, useClipboard } from "@vueuse/core";
import { useData } from "vitepress";
import { isClient } from "../utils/env";
import { formatDate, formatRelativeTime } from "../utils/date";
import { usePostStore } from "../stores/posts";
import { useSearchHighlight } from "../composables/useSearchHighlight";
import { showSnackbar } from "../utils/snackbar";

useSearchHighlight();

const { page, frontmatter, lang } = useData();
const { copy: copyToClipboard, copied: isCopied } = useClipboard();
const postStore = usePostStore();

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

/** 图片查看器状态 */
const showImageViewer = ref(false);
const currentImageIndex = ref(0);
const articleImages = ref<string[]>([]);
const imageOriginPosition = ref({ x: 0, y: 0, width: 0, height: 0 });
const articleContentRef = ref<HTMLElement | null>(null);

/**
 * 打开图片查看器并记录点击图片的起始位置
 * @param index - 点击图片在文章内的索引
 * @param target - 触发预览的图片元素
 */
function openImageViewer(index: number, target: HTMLElement): void {
  const container = articleContentRef.value;
  if (!container) return;

  const images = Array.from(container.querySelectorAll("img"))
    .map((img) => img.src)
    .filter((src) => src && !src.includes("data:"));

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

/** 增强列表项目符号角度与有序列表缩进对齐 */
function enhanceDomStyles(): void {
  if (!articleContentRef.value) return;

  articleContentRef.value.querySelectorAll("ul li").forEach((li, index) => {
    const el = li as HTMLElement;
    el.style.setProperty("--random-rotation", `${((index * 137) % 360) - 180}deg`);
    const lineHeight = parseFloat(window.getComputedStyle(el).lineHeight);
    if (!Number.isNaN(lineHeight)) {
      el.style.setProperty("--bullet-top", `${lineHeight / 2 - 8}px`);
    }
  });

  articleContentRef.value.querySelectorAll("ol").forEach((ol) => {
    const el = ol as HTMLElement;
    const startValue = parseInt(el.getAttribute("start") || "1", 10);
    const totalItems = el.querySelectorAll("li").length + (startValue - 1);
    const digitCount = Math.max(1, Math.floor(Math.log10(totalItems)) + 1);
    el.style.setProperty("padding-inline-start", `${24 + (digitCount - 1) * 10}px`);
  });
}

/** 为正文内图片绑定点击与键盘预览交互 */
function bindImageEvents(): void {
  articleContentRef.value?.querySelectorAll("img").forEach((img, index) => {
    const el = img as HTMLImageElement;
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    const label = el.alt ? `放大查看图片：${el.alt}` : `放大查看第 ${index + 1} 张图片`;
    el.setAttribute("aria-label", label);
    el.onclick = () => openImageViewer(index, el);
    el.onkeydown = (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openImageViewer(index, el);
      }
    };
  });
}

/** 当前文章短链 ID */
const articleId = computed(() => {
  const path = page.value?.relativePath?.replace(/\.md$/, "");
  if (!path) return "";
  const lookupUrl = path.startsWith("/") ? path : `/${path}`;
  return postStore.getPostByUrl(lookupUrl)?.id || "";
});

const shortLink = computed(() => (articleId.value ? `/p/${articleId.value}` : ""));

/** 复制短链地址并弹出 Snackbar 提示 */
async function copyShortLink(): Promise<void> {
  if (!shortLink.value) return;
  await copyToClipboard(`${window.location.origin}${shortLink.value}`);
  await showSnackbar("文章短链已复制");
}

if (isClient()) {
  useEventListener("resize", enhanceDomStyles);

  useMutationObserver(
    articleContentRef,
    () => {
      enhanceDomStyles();
      bindImageEvents();
    },
    { childList: true, subtree: true, characterData: true },
  );

  onMounted(() => {
    nextTick(() => {
      enhanceDomStyles();
      bindImageEvents();
    });
  });
}
</script>

<template>
  <Header />
  <main id="article-content" ref="articleContentRef" tabindex="-1">
    <article class="article-body">
      <Content />
    </article>
    <div class="post-info">
      <span v-if="formattedPublishDate" class="meta-item">
        <m3e-icon name="calendar_today"></m3e-icon>
        发布于 {{ formattedPublishDate }}
      </span>
      <span v-if="formattedLastUpdated" class="meta-item">
        <m3e-icon name="update"></m3e-icon>
        {{ formattedLastUpdated }}
      </span>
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
    :images="articleImages"
    :current-index="currentImageIndex"
    :origin-position="imageOriginPosition"
    @close="showImageViewer = false"
    @update:current-index="currentImageIndex = $event"
  />
</template>

<style lang="scss">
@use "../styles/layouts/Article";
</style>
