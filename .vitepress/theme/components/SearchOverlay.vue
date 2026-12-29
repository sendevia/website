<script setup lang="ts">
import { ref, computed, watch, nextTick } from "vue";
import { useEventListener } from "@vueuse/core";
import { storeToRefs } from "pinia";
import { usePostStore, type PostData } from "../stores/posts";
import { useSearchStore } from "../stores/search";
import { useRoute, useRouter } from "vitepress";
import { extractSnippet } from "../utils/search";

const SEARCH_INPUT_ID = "search-overlay-input";
const RESULTS_ID = "search-overlay-results";
const STATUS_ID = "search-overlay-status";

const searchStore = useSearchStore();
const { isSearchActive, query } = storeToRefs(searchStore);
const postsStore = usePostStore();
const { posts } = storeToRefs(postsStore);
const router = useRouter();
const route = useRoute();

interface SearchResult extends PostData {
  snippet: { before: string; match: string; after: string } | null;
}

/** 搜索输入框引用 */
const searchInput = ref<HTMLInputElement | null>(null);
/** 弹层主容器引用 */
const innerEl = ref<HTMLElement | null>(null);
/** 结果列表容器引用 */
const resultsContainer = ref<HTMLElement | null>(null);
/** 当前键盘高亮的结果索引（-1 表示无高亮） */
const activeIndex = ref(-1);

let previousActiveElement: Element | null = null;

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

/** 判断两条路径是否指向同一页面 */
function isSamePath(a: string, b: string): boolean {
  return a === b || a === b.replace(/\/$/, "");
}

/** 关闭搜索面板并恢复焦点 */
function closeOverlay(): void {
  activeIndex.value = -1;
  searchStore.clearSearch();
  const prev = previousActiveElement;
  previousActiveElement = null;
  nextTick(() => (prev as HTMLElement | null)?.focus?.());
}

/** 清空当前搜索词 */
function handleClear(): void {
  query.value = "";
  activeIndex.value = -1;
  nextTick(() => searchInput.value?.focus());
}

/**
 * 跳转至选中的文章并记录高亮词
 * @param post - 目标文章
 * @param keyword - 匹配关键词
 */
function navigateToResult(post: PostData, keyword?: string): void {
  const samePage = isSamePath(route.path, post.url);

  if (!samePage && keyword) {
    sessionStorage.setItem("search:keyword", keyword);
    sessionStorage.setItem("search:url", post.url);
  }

  closeOverlay();

  if (samePage && keyword) {
    location.hash = ":~:text=" + encodeURIComponent(keyword);
  }
  if (!samePage) {
    void router.go(post.url);
  }
}

/** 处理搜索项点击 */
function handleResultClick(post: SearchResult): void {
  navigateToResult(post, post.snippet ? trimmedQuery.value || undefined : undefined);
}

/** 获取弹层内全部可聚焦元素 */
function getFocusableElements(): HTMLElement[] {
  if (!innerEl.value) return [];
  return Array.from(
    innerEl.value.querySelectorAll<HTMLElement>(
      'input, m3e-icon-button:not([disabled]), button:not([disabled]), a[href]:not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])',
    ),
  );
}

/** 将当前高亮项滚动到可视区 */
function scrollResultIntoView(): void {
  const el = resultsContainer.value?.children[activeIndex.value] as HTMLElement | undefined;
  el?.scrollIntoView({ block: "nearest" });
}

/**
 * 处理键盘快捷键与焦点陷阱
 * @param event - 键盘事件
 */
function handleKeydown(event: KeyboardEvent): void {
  if (!isSearchActive.value) return;
  const results = filteredPosts.value;

  switch (event.key) {
    case "Escape":
      event.preventDefault();
      closeOverlay();
      break;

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

    case "Enter":
      if (activeIndex.value < 0 || activeIndex.value >= results.length) break;
      event.preventDefault();
      navigateToResult(results[activeIndex.value], trimmedQuery.value || undefined);
      break;

    case "Tab": {
      event.preventDefault();
      const focusable = getFocusableElements();
      if (focusable.length === 0) break;
      const current = document.activeElement;
      const idx = focusable.indexOf(current as HTMLElement);
      const next = event.shiftKey
        ? idx <= 0
          ? focusable.length - 1
          : idx - 1
        : idx >= focusable.length - 1
          ? 0
          : idx + 1;
      focusable[next].focus();
      if (next === 0) activeIndex.value = -1;
      break;
    }
  }
}

/** 当前高亮项 ID，供 `aria-activedescendant` 使用 */
const activeDescendantId = computed(() =>
  activeIndex.value < 0 ? undefined : `search-result-${activeIndex.value}`,
);

let focusTimer: ReturnType<typeof setTimeout> | null = null;

watch(
  () => isSearchActive.value,
  (active) => {
    if (active) {
      previousActiveElement = document.activeElement;
      nextTick(() => {
        focusTimer = setTimeout(() => searchInput.value?.focus(), 80);
      });
    } else if (focusTimer) {
      clearTimeout(focusTimer);
      focusTimer = null;
    }
  },
);

watch(
  () => route.path,
  () => searchStore.clearSearch(),
);

useEventListener(document, "keydown", handleKeydown);
</script>

<template>
  <Teleport to="body">
    <Transition name="search-overlay" type="transition" mode="in-out">
      <div
        v-if="isSearchActive"
        role="dialog"
        aria-modal="true"
        aria-label="搜索文章"
        class="SearchOverlay"
        @click.self="closeOverlay"
      >
        <div ref="innerEl" class="inner">
          <div class="topbar">
            <label :for="SEARCH_INPUT_ID" class="visually-hidden">搜索文章</label>
            <m3e-search-bar
              class="search-bar"
              clearable
              clear-label="清空搜索"
              @clear="handleClear"
            >
              <m3e-icon slot="leading" name="search"></m3e-icon>
              <input
                :id="SEARCH_INPUT_ID"
                ref="searchInput"
                slot="input"
                v-model="query"
                type="search"
                placeholder="搜索文章"
                autocomplete="off"
                :aria-controls="RESULTS_ID"
                :aria-activedescendant="activeDescendantId"
                :aria-label="`搜索文章，共 ${filteredPosts.length} 条结果`"
                @input="activeIndex = -1"
              />
              <m3e-icon-button
                slot="trailing"
                variant="standard"
                aria-label="关闭搜索"
                @click="closeOverlay"
              >
                <m3e-icon name="close"></m3e-icon>
              </m3e-icon-button>
            </m3e-search-bar>
          </div>

          <m3e-divider v-if="filteredPosts.length > 0 || trimmedQuery.length > 0"></m3e-divider>

          <div :id="STATUS_ID" class="visually-hidden" aria-live="polite" aria-atomic="true">
            {{ resultCountMessage }}
          </div>

          <div
            v-if="filteredPosts.length > 0"
            :id="RESULTS_ID"
            ref="resultsContainer"
            role="listbox"
            aria-label="搜索结果列表"
            class="result-area"
          >
            <a
              v-for="(post, index) in filteredPosts"
              :id="`search-result-${index}`"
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
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style lang="scss">
@use "../styles/components/SearchOverlay";
</style>
