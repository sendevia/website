<script setup lang="ts">
import { computed } from "vue";
import { useData, useRouter } from "vitepress";
import { usePostsStore } from "../stores/posts";
import { navigateSpa } from "../utils/navigation";

/** 当前页面元数据 */
const { page } = useData();
/** VitePress 路由实例 */
const router = useRouter();
/** 文章仓库实例 */
const postsStore = usePostsStore();

/** 当前文章的上下相邻文章 */
const adjacent = computed(() => postsStore.getAdjacentPosts(page.value.relativePath));
/** 上一篇文章 */
const prev = computed(() => adjacent.value.prev);
/** 下一篇文章 */
const next = computed(() => adjacent.value.next);
</script>

<template>
  <nav v-if="prev || next" class="PrevNext" aria-label="相邻文章导航">
    <m3e-card
      v-if="prev"
      class="nav-card prev"
      variant="filled"
      actionable
      :href="prev.url"
      @click="navigateSpa($event, prev.url, router)"
    >
      <div class="card-inner">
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
      @click="navigateSpa($event, next.url, router)"
    >
      <div class="card-inner">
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
