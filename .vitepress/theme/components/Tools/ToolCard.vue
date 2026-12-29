<script setup lang="ts">
import { ref, computed, type Component } from "vue";
import MaterialSymbolDL from "./MaterialSymbolDL.vue";

const props = defineProps<{
  /** 工具组件 ID */
  id: string;
}>();

/** 工具组件注册表 */
const TOOL_COMPONENTS: Record<string, Component> = {
  msdl: MaterialSymbolDL,
};

/** 当前渲染的工具组件 */
const currentComponent = computed(() => TOOL_COMPONENTS[props.id]);

/** 工具展示信息 */
const toolInfo = ref({
  title: "",
  description: "",
  tips: [] as { icon: string; desc: string }[],
});

/**
 * 更新工具标题与操作说明
 * @param info - 工具元信息
 */
function handleUpdateToolInfo(info: typeof toolInfo.value): void {
  toolInfo.value = info;
}
</script>

<template>
  <m3e-card v-if="currentComponent" :id="id" class="ToolCard" variant="filled">
    <div slot="content" class="card-body">
      <hgroup v-if="toolInfo.title" class="tool-header">
        <h2 class="tool-title">{{ toolInfo.title }}</h2>
        <div v-if="toolInfo.description || toolInfo.tips.length > 0" class="description">
          <div v-if="toolInfo.description" class="desc">
            <m3e-icon name="info"></m3e-icon>
            <p>{{ toolInfo.description }}</p>
          </div>
          <div v-if="toolInfo.tips.length > 0" class="icons">
            <p v-for="item in toolInfo.tips" :key="item.icon" class="tip-item">
              <span class="tip-icon"><m3e-icon :name="item.icon"></m3e-icon></span>
              {{ item.desc }}
            </p>
          </div>
        </div>
      </hgroup>
      <component :is="currentComponent" @update-tool-info="handleUpdateToolInfo" />
    </div>
  </m3e-card>
</template>

<style lang="scss" scoped>
@use "../../styles/components/Tools/ToolCard";
</style>
