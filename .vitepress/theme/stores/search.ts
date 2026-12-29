import { ref } from "vue";
import { defineStore } from "pinia";

/** 搜索覆盖层的全局状态管理 */
export const useSearchStore = defineStore("search", () => {
  /** 搜索覆盖层是否处于激活状态 */
  const isSearchActive = ref(false);

  /** 当前搜索关键词 */
  const query = ref("");

  /** 打开搜索覆盖层 */
  function activate(): void {
    isSearchActive.value = true;
  }

  /** 切换搜索覆盖层显示状态 */
  function toggle(): void {
    isSearchActive.value = !isSearchActive.value;
  }

  /** 清空搜索关键词并关闭覆盖层 */
  function clearSearch(): void {
    query.value = "";
    isSearchActive.value = false;
  }

  return {
    isSearchActive,
    query,
    activate,
    toggle,
    clearSearch,
  };
});
