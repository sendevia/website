<script setup lang="ts">
import { computed } from "vue";
import { useData, useRouter, type PageData } from "vitepress";
import { usePostStore } from "../stores/posts";

interface ExtendedPageData extends PageData {
  url?: string;
  path?: string;
  regularPath?: string;
  _file?: string;
}

const { page } = useData();
const router = useRouter();
const postsStore = usePostStore();

/**
 * 规范化路径字符串，移除域名、`.html` 后缀与末尾斜杠
 * @param u - 原始路径或 URL
 */
function normalize(u: string | undefined | null): string {
  if (!u) return "";
  try {
    const url = String(u);
    const withoutOrigin = url.replace(/^https?:\/\/[^/]+/, "");
    return withoutOrigin.replace(/(?:\.html)?\/?$/, "");
  } catch {
    return String(u);
  }
}

/** 当前页面的候选匹配路径集合 */
const currentCandidates = computed(() => {
  const p = page.value as ExtendedPageData;
  if (!p) return [];

  const cand = new Set<string>();
  (["path", "regularPath", "url", "relativePath", "filePath", "_file"] as const).forEach((k) => {
    const v = p[k];
    if (v) cand.add(String(v));
  });

  if (p.frontmatter) {
    if (p.frontmatter.permalink) cand.add(String(p.frontmatter.permalink));
    if (p.frontmatter.slug) cand.add(String(p.frontmatter.slug));
  }

  const filePath = p.filePath || p._file || p.relativePath || "";
  if (filePath) {
    const match = filePath.match(/posts\/(.+?)\.mdx?$/);
    if (match?.[1]) {
      const name = match[1];
      cand.add(`/posts/${encodeURIComponent(name)}`);
      cand.add(`/posts/${encodeURIComponent(name)}.html`);
    }
  }

  if (p.title) cand.add(String(p.title));
  return Array.from(cand).map((c) => normalize(c));
});

/** 当前文章在列表中的索引 */
const currentIndex = computed(() => {
  const posts = postsStore.posts || [];
  const candidates = currentCandidates.value;
  const pTitle = page.value?.title;

  return posts.findIndex((post) => {
    const postNorm = normalize(post.url);
    if (candidates.some((c) => c && postNorm === c)) return true;
    if (pTitle && post.title && String(post.title) === String(pTitle)) return true;
    return false;
  });
});

/** 上一篇文章 */
const prev = computed(() => {
  const idx = currentIndex.value;
  return idx > 0 ? postsStore.posts[idx - 1] : null;
});

/** 下一篇文章 */
const next = computed(() => {
  const idx = currentIndex.value;
  return idx >= 0 && idx < postsStore.posts.length - 1 ? postsStore.posts[idx + 1] : null;
});

/**
 * 通过 VitePress SPA 路由切换至相邻文章
 * @param event - 点击事件
 * @param url - 目标文章地址
 */
function handleNavClick(event: MouseEvent, url: string): void {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
    return;
  }
  event.preventDefault();
  void router.go(url);
}
</script>

<template>
  <nav v-if="prev || next" class="PrevNext" aria-label="相邻文章导航">
    <m3e-card
      v-if="prev"
      class="nav-card prev"
      variant="filled"
      actionable
      :href="prev.url"
      @click="handleNavClick($event, prev.url)"
    >
      <div slot="content" class="card-inner">
        <span class="label">
          <m3e-icon name="arrow_back"></m3e-icon>
          上一篇
        </span>
        <span class="title">{{ prev.title }}</span>
      </div>
    </m3e-card>

    <m3e-card
      v-if="next"
      class="nav-card next"
      variant="filled"
      actionable
      :href="next.url"
      @click="handleNavClick($event, next.url)"
    >
      <div slot="content" class="card-inner">
        <span class="label">
          下一篇
          <m3e-icon name="arrow_forward"></m3e-icon>
        </span>
        <span class="title">{{ next.title }}</span>
      </div>
    </m3e-card>
  </nav>
</template>

<style lang="scss" scoped>
@use "../styles/components/PrevNext";
</style>
