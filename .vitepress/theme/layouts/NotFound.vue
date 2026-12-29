<script setup lang="ts">
import { useRouter } from "vitepress";

const router = useRouter();

/** 跳转回站点首页 */
function goHome(event: MouseEvent): void {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
    return;
  }
  event.preventDefault();
  void router.go("/");
}
</script>

<template>
  <main class="NotFound" tabindex="-1">
    <div id="notfound-information">
      <h1>(⊙x⊙;)</h1>
      <div class="messages">
        <p class="lead">你的网页遇到问题，不需要刷新。</p>
        <p class="lead">我们不收集任何信息，你可以直接返回首页。</p>
      </div>
      <div class="actions">
        <m3e-button variant="filled" shape="rounded" href="/" @click="goHome">
          <m3e-icon slot="icon" name="home"></m3e-icon>
          返回本站首页
        </m3e-button>
      </div>
      <p class="progress">1000% 完成</p>
    </div>
    <div id="notfound-qrcode">
      <span class="qrcode" aria-hidden="true"></span>
      <div class="details">
        <p>所访问页面不存在或已失效，请检查链接是否正确。</p>
        <p>终止代码：404_NOT_FOUND</p>
      </div>
    </div>
  </main>
</template>

<style lang="scss">
@use "../styles/layouts/NotFound";
</style>
