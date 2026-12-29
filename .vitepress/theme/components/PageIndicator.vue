<script setup lang="ts">
import { useData } from "vitepress";

/** 当前页面数据与 frontmatter 元信息 */
const { page, frontmatter } = useData();
</script>

<template>
  <div class="PageIndicator">
    <m3e-toc class="toc" for="content-flow" max-depth="2" aria-label="文章目录">
      <span slot="overline">目录</span>
      <span slot="title">{{ frontmatter.title || page.title }}</span>
    </m3e-toc>
  </div>
</template>

<style lang="scss" scoped>
@use "../styles/components/PageIndicator";
</style>
