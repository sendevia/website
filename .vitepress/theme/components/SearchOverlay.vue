<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  useTemplateRef,
  watch,
} from "vue";
import { storeToRefs } from "pinia";
import { useRoute, useRouter } from "vitepress";
import { usePostsStore } from "../stores/posts";
import { useSearchStore } from "../stores/search";
import type { PostData, SearchResult } from "../types";
import { attachDialogLightDismiss } from "../utils/dialog";
import { isSameRoutePath } from "../utils/navigation";
import { extractSnippet } from "../utils/search";

/** 搜索仓库实例 */
const searchStore = useSearchStore();
/** 搜索状态与查询词响应式引用 */
const { isSearchActive, query } = storeToRefs(searchStore);
/** 文章仓库实例 */
const postsStore = usePostsStore();
/** 全部文章列表响应式引用 */
const { posts } = storeToRefs(postsStore);
/** VitePress 路由实例 */
const router = useRouter();
/** VitePress 当前路由对象 */
const route = useRoute();

/** 搜索输入框 ID */
const searchInputId = useId();
/** 搜索结果列表容器 ID */
const resultsId = useId();
/** 实时结果播报区域 ID */
const statusId = useId();

/** 原生搜索对话框引用 */
const dialogEl = useTemplateRef<HTMLDialogElement>("dialogEl");
/** 搜索输入框引用 */
const searchInput = useTemplateRef<HTMLInputElement>("searchInput");
/** 结果列表容器引用 */
const resultsContainer = useTemplateRef<HTMLElement>("resultsContainer");
/** 当前键盘高亮的结果索引（-1 表示无高亮） */
const activeIndex = ref(-1);

/** 轻触关闭降级监听清理函数 */
let detachLightDismiss: (() => void) | null = null;

/** 去首尾空白的查询词 */
const trimmedQuery = computed(() => query.value.trim());
/** 小写化查询词 */
const searchQuery = computed(() => trimmedQuery.value.toLowerCase());

/** 匹配的搜索结果及上下文摘录 */
const filteredPosts = computed<SearchResult[]>(() => {
  const q = searchQuery.value;
  if (!q) return [];

  return posts.value
    .filter(
      (post) =>
        post.date.toLowerCase().includes(q) ||
        post.title.toLowerCase().includes(q) ||
        post.description.toLowerCase().includes(q) ||
        post.content.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q)) ||
        post.categories.some((c) => c.toLowerCase().includes(q)),
    )
    .map((post) => ({
      ...post,
      snippet: extractSnippet(post.content, q, 20),
    }));
});

/** 供读屏播报的实时结果数量文案 */
const resultCountMessage = computed(() => {
  const count = filteredPosts.value.length;
  if (count === 0 && trimmedQuery.value) return "未找到相关文章";
  if (count > 0) return `找到 ${count} 篇文章`;
  return "";
});

/** 当前高亮项 ID，供 `aria-activedescendant` 使用 */
const activeDescendantId = computed(() =>
  activeIndex.value < 0 ? undefined : resultOptionId(activeIndex.value),
);

/**
 * 生成指定索引搜索选项的唯一 DOM ID
 * @param index - 结果项下标
 * @returns 唯一选项 ID
 */
function resultOptionId(index: number): string {
  return `${resultsId}-option-${index}`;
}

/** 处理原生对话框关闭事件并重置搜索状态 */
function handleNativeClose(): void {
  activeIndex.value = -1;
  searchStore.clearSearch();
}

/** 关闭搜索对话框 */
function closeOverlay(): void {
  if (dialogEl.value?.open) {
    dialogEl.value.close();
    return;
  }
  handleNativeClose();
}

/** 清空当前搜索词并保持输入框聚焦 */
function handleClear(): void {
  query.value = "";
  activeIndex.value = -1;
  void nextTick(() => searchInput.value?.focus());
}

/**
 * 跳转至选中的文章并记录高亮词
 * @param post - 目标文章
 * @param keyword - 匹配关键词
 */
function navigateToResult(post: PostData, keyword?: string): void {
  const samePage = isSameRoutePath(route.path, post.url);

  if (!samePage && keyword) {
    sessionStorage.setItem("search:keyword", keyword);
    sessionStorage.setItem("search:url", post.url);
  }

  closeOverlay();

  if (samePage && keyword) {
    location.hash = `:~:text=${encodeURIComponent(keyword)}`;
  }
  if (!samePage) {
    void router.go(post.url);
  }
}

/**
 * 处理搜索项点击
 * @param post - 被点击的搜索结果
 */
function handleResultClick(post: SearchResult): void {
  navigateToResult(post, post.snippet ? trimmedQuery.value || undefined : undefined);
}

/** 将当前高亮项滚动到可视区 */
function scrollResultIntoView(): void {
  const el = resultsContainer.value?.children[activeIndex.value] as HTMLElement | undefined;
  el?.scrollIntoView({ block: "nearest" });
}

/**
 * 处理结果列表键盘导航与回车确认
 * @param event - 键盘事件
 */
function handleKeydown(event: KeyboardEvent): void {
  const results = filteredPosts.value;

  switch (event.key) {
    case "ArrowDown":
      event.preventDefault();
      if (results.length === 0) break;
      activeIndex.value = activeIndex.value < results.length - 1 ? activeIndex.value + 1 : 0;
      scrollResultIntoView();
      break;

    case "ArrowUp":
      event.preventDefault();
      if (results.length === 0) break;
      activeIndex.value = activeIndex.value > 0 ? activeIndex.value - 1 : results.length - 1;
      scrollResultIntoView();
      break;

    case "Enter": {
      if (activeIndex.value < 0 || activeIndex.value >= results.length) break;
      event.preventDefault();
      const target = results[activeIndex.value];
      navigateToResult(target, target.snippet ? trimmedQuery.value || undefined : undefined);
      break;
    }
  }
}

watch(isSearchActive, (active) => {
  const dialog = dialogEl.value;
  if (!dialog) return;
  if (active) {
    if (!dialog.open) {
      dialog.showModal();
    }
    void nextTick(() => searchInput.value?.focus());
  } else if (dialog.open) {
    dialog.close();
  }
});

watch(
  () => route.path,
  () => searchStore.clearSearch(),
);

onMounted(() => {
  if (dialogEl.value) {
    detachLightDismiss = attachDialogLightDismiss(dialogEl.value);
  }
});

onBeforeUnmount(() => {
  detachLightDismiss?.();
  detachLightDismiss = null;
});
</script>

<template>
  <dialog
    ref="dialogEl"
    class="SearchOverlay"
    closedby="any"
    aria-label="搜索文章"
    @close="handleNativeClose"
    @keydown="handleKeydown"
  >
    <search class="topbar">
      <label :for="searchInputId" class="visually-hidden">搜索文章</label>
      <m3e-search-bar class="search-bar" clearable clear-label="清空搜索" @clear="handleClear">
        <m3e-icon-button
          slot="leading"
          variant="standard"
          aria-label="关闭搜索"
          @click="closeOverlay"
        >
          <m3e-icon name="arrow_back"></m3e-icon>
        </m3e-icon-button>
        <input
          :id="searchInputId"
          ref="searchInput"
          slot="input"
          v-model="query"
          type="search"
          role="combobox"
          aria-autocomplete="list"
          :aria-expanded="filteredPosts.length > 0"
          :aria-controls="resultsId"
          :aria-activedescendant="activeDescendantId"
          :aria-describedby="statusId"
          placeholder="搜索文章"
          autocomplete="off"
          @input="activeIndex = -1"
        />
      </m3e-search-bar>
    </search>

    <m3e-divider v-if="filteredPosts.length > 0 || trimmedQuery.length > 0"></m3e-divider>

    <div :id="statusId" class="visually-hidden" aria-live="polite" aria-atomic="true">
      {{ resultCountMessage }}
    </div>

    <div
      v-if="filteredPosts.length > 0"
      :id="resultsId"
      ref="resultsContainer"
      role="listbox"
      aria-label="搜索结果列表"
      class="result-area"
    >
      <a
        v-for="(post, index) in filteredPosts"
        :id="resultOptionId(index)"
        :key="post.url"
        :href="post.url"
        role="option"
        :aria-selected="activeIndex === index"
        class="result-items"
        @click.prevent="handleResultClick(post)"
        @mouseenter="activeIndex = index"
        @focus="activeIndex = index"
      >
        <span class="result-index" aria-hidden="true">{{ index + 1 }}</span>
        <div class="title">
          <div class="chips">
            <span v-if="post.date" class="segments date">
              <m3e-icon name="calendar_today"></m3e-icon>
              <span class="item">{{ post.date }}</span>
            </span>
            <span v-if="post.categories.length > 0" class="segments categories">
              <m3e-icon name="category"></m3e-icon>
              <span v-for="item in post.categories" :key="item" class="item">
                {{ item }}
              </span>
            </span>
            <span v-if="post.tags.length > 0" class="segments tags">
              <m3e-icon name="tag"></m3e-icon>
              <span v-for="item in post.tags" :key="item" class="item">
                {{ item }}
              </span>
            </span>
          </div>
          <h3>{{ post.title }}</h3>
          <p v-if="post.snippet" class="snippet">
            <span class="snippet-context">{{ post.snippet.before }}</span>
            <mark class="snippet-match">{{ post.snippet.match }}</mark>
            <span class="snippet-context">{{ post.snippet.after }}</span>
          </p>
        </div>
      </a>
    </div>

    <div
      v-else-if="trimmedQuery.length > 0 && filteredPosts.length === 0"
      role="status"
      class="no-results"
    >
      <m3e-icon class="empty-icon" name="search_off"></m3e-icon>
      <p class="label">未找到相关文章</p>
    </div>
  </dialog>
</template>

<style lang="scss">
@use "../styles/components/SearchOverlay";
</style>
