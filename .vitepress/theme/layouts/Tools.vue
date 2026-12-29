<script setup lang="ts">
import ToolCard from "../components/Tools/ToolCard.vue";
</script>

<template>
  <Header />
  <main class="ToolsLayout" tabindex="-1">
    <ClientOnly>
      <ToolCard id="msdl" />
    </ClientOnly>
  </main>
</template>

<style lang="scss">
@use "../styles/layouts/Tools";
</style>
