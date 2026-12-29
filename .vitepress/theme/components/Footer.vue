<script setup lang="ts">
import { computed } from "vue";
import { useData } from "vitepress";
import type { ThemeConfig } from "../types";

/** 站点自定义主题配置 */
const { theme } = useData<ThemeConfig>();
/** 响应式站点版本号 */
const siteVersion = computed(() => theme.value.siteVersion);
</script>

<template>
  <footer class="Footer">
    <m3e-divider class="divider"></m3e-divider>
    <div class="info">
      <p>
        使用
        <a
          href="https://github.com/sendevia/website"
          target="_blank"
          rel="noopener noreferrer"
          class="footer-link"
          >sendevia's material theme</a
        >
        主题
      </p>
      <p>
        版本
        <a
          :href="`https://github.com/sendevia/website/releases/tag/${siteVersion}`"
          target="_blank"
          rel="noopener noreferrer"
          class="footer-link"
          >{{ siteVersion }}</a
        >
      </p>
      <a
        href="https://beian.miit.gov.cn/"
        rel="noopener noreferrer"
        target="_blank"
        class="footer-link"
        >黑ICP备2024016516号</a
      >
      <a
        href="https://beian.mps.gov.cn/#/query/webSearch?code=23020002230215"
        rel="noopener noreferrer"
        target="_blank"
        class="footer-link"
        >黑公网安备23020002230215号</a
      >
    </div>
  </footer>
</template>

<style lang="scss" scoped>
@use "../styles/components/Footer";
</style>
