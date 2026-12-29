<script setup lang="ts">
import { computed } from "vue";
import { TOOL_REGISTRY } from "./registry";

/** 解构后的工具卡片属性 */
const { id } = defineProps<{
  /** 工具组件 ID */
  id: string;
}>();

/** 当前 ID 对应的工具注册表条目 */
const entry = computed(() => TOOL_REGISTRY[id]);
</script>

<template>
  <m3e-card v-if="entry" :id="id" class="ToolCard" variant="filled">
    <div slot="content" class="card-body">
      <hgroup class="tool-header">
        <h2 class="tool-title">{{ entry.meta.title }}</h2>
        <div v-if="entry.meta.description || entry.meta.tips.length > 0" class="description">
          <div v-if="entry.meta.description" class="desc">
            <m3e-icon name="info"></m3e-icon>
            <p>{{ entry.meta.description }}</p>
          </div>
          <div v-if="entry.meta.tips.length > 0" class="icons">
            <p v-for="item in entry.meta.tips" :key="item.icon" class="tip-item">
              <span class="tip-icon"><m3e-icon :name="item.icon"></m3e-icon></span>
              {{ item.desc }}
            </p>
          </div>
        </div>
      </hgroup>
      <component :is="entry.component" />
    </div>
  </m3e-card>
</template>

<style lang="scss" scoped>
@use "../../styles/components/tools/ToolCard";
</style>
