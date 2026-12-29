import type { Component } from "vue";
import MaterialSymbolDL from "./MaterialSymbolDL.vue";

/** 工具操作提示项 */
export interface ToolTip {
  /** Material Symbols 图标名 */
  icon: string;
  /** 提示文案 */
  desc: string;
}

/** 工具展示元数据 */
export interface ToolMeta {
  /** 工具标题 */
  title: string;
  /** 工具简介 */
  description: string;
  /** 操作提示列表 */
  tips: readonly ToolTip[];
}

/** 工具注册表条目 */
export interface ToolEntry {
  /** 工具展示元数据 */
  meta: ToolMeta;
  /** 工具对应的 Vue 组件 */
  component: Component;
}

/** 站点内置工具注册表 */
export const TOOL_REGISTRY: Readonly<Record<string, ToolEntry>> = {
  msdl: {
    meta: {
      title: "Material Symbol 字体文件下载",
      description:
        "你可以在这里输入需要的 Material Symbol 图标名称，获取到只包含这些图标的 woff2 字体文件。",
      tips: [
        { icon: "add", desc: "添加新的图标" },
        { icon: "download", desc: "下载生成的字体文件" },
        { icon: "link", desc: "复制 URL" },
        { icon: "copy_all", desc: "复制图标列表" },
        { icon: "clear_all", desc: "清空所有图标" },
        { icon: "delete_forever", desc: "移除单个图标" },
      ],
    },
    component: MaterialSymbolDL,
  },
};
