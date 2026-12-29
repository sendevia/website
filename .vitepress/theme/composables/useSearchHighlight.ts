import { nextTick, watch } from "vue";
import { useRoute } from "vitepress";
import { isClient } from "../utils/env";
import { isSameRoutePath } from "../utils/navigation";

/** 搜索关键词在 `sessionStorage` 中的键名 */
const SEARCH_KEYWORD_KEY = "search:keyword";

/** 搜索目标 URL 在 `sessionStorage` 中的键名 */
const SEARCH_URL_KEY = "search:url";

/**
 * 在匹配的目标文章页通过 W3C Text Fragments（`#:~:text=`）定位并高亮搜索关键词
 */
export function useSearchHighlight(): void {
  const route = useRoute();

  watch(
    () => route.path,
    () => {
      if (!isClient()) return;
      const keyword = sessionStorage.getItem(SEARCH_KEYWORD_KEY);
      const url = sessionStorage.getItem(SEARCH_URL_KEY);

      if (!keyword || !url || !isSameRoutePath(url, route.path)) return;

      sessionStorage.removeItem(SEARCH_KEYWORD_KEY);
      sessionStorage.removeItem(SEARCH_URL_KEY);

      void nextTick(() => {
        location.hash = `:~:text=${encodeURIComponent(keyword)}`;
      });
    },
    { immediate: true },
  );
}
