import { computed, ref, watch } from "vue";
import { defineStore } from "pinia";
import { useColorMode, useCycleList, usePreferredDark } from "@vueuse/core";
import { getCookie, setCookie } from "../utils/cookie";
import { injectHarmonizedPalette } from "../utils/colorPalette";
import { isClient } from "../utils/env";

/** 站点支持的主题模式 */
export type ThemeScheme = "auto" | "light" | "dark";

/** 主题模式对应的图标与提示文案 */
const THEME_SCHEME_META: Record<ThemeScheme, { icon: string; label: string }> = {
  auto: { icon: "brightness_auto", label: "跟随系统" },
  light: { icon: "light_mode", label: "亮色模式" },
  dark: { icon: "dark_mode", label: "深色模式" },
};

/** 颜色十六进制格式校验正则 */
const HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/** 全局主题状态管理，协调 `m3e-theme` 配色、明暗模式与协调色板 */
export const useThemeStore = defineStore("theme", () => {
  /** 当前动态种子色（十六进制） */
  const seedColor = ref("#39c5bb");

  /** 系统深色偏好 */
  const preferredDark = usePreferredDark();

  /** 持久化明暗模式偏好 */
  const mode = useColorMode({
    emitAuto: true,
    storageKey: "theme_preference",
    storage: {
      getItem: (key) => getCookie(key) || "auto",
      setItem: (key, value) => setCookie(key, value),
      removeItem: (key) => setCookie(key, "auto"),
    },
  });

  /** 当前有效配置模式 */
  const scheme = computed<ThemeScheme>({
    get: () => {
      const value = mode.value;
      return value === "light" || value === "dark" ? value : "auto";
    },
    set: (next) => {
      mode.value = next;
    },
  });

  /** 实际生效的明暗状态 */
  const resolvedScheme = computed<"light" | "dark">(() => {
    if (scheme.value === "auto") {
      return preferredDark.value ? "dark" : "light";
    }
    return scheme.value;
  });

  /** 模式循环切换器 */
  const { next: nextScheme } = useCycleList<ThemeScheme>(["auto", "light", "dark"], {
    initialValue: scheme.value,
  });

  /** 当前主题图标名 */
  const currentIcon = computed(() => THEME_SCHEME_META[scheme.value].icon);

  /** 当前主题文案 */
  const currentLabel = computed(() => THEME_SCHEME_META[scheme.value].label);

  /** 同步 `html.light` / `html.dark` 类名以支持 Markdown 明暗图与协调色令牌 */
  watch(
    resolvedScheme,
    (resolved) => {
      if (!isClient()) return;
      document.documentElement.classList.toggle("dark", resolved === "dark");
      document.documentElement.classList.toggle("light", resolved === "light");
    },
    { immediate: true },
  );

  /** 种子色变更时刷新协调色板 */
  watch(
    seedColor,
    (hex) => {
      if (!isClient()) return;
      injectHarmonizedPalette(hex);
    },
    { immediate: true },
  );

  /**
   * 循环切换主题模式（跟随系统 → 亮色 → 深色）
   */
  function cycleScheme(): void {
    scheme.value = nextScheme();
  }

  /**
   * 更新动态种子色
   * @param hex - 目标十六进制颜色
   * @param fallback - 无效颜色时的回退值
   */
  function setSeedColor(hex: string | null | undefined, fallback = "#39c5bb"): void {
    const candidate = hex?.trim();
    const target = candidate && HEX_COLOR_RE.test(candidate) ? candidate : fallback;
    if (seedColor.value !== target) {
      seedColor.value = target;
    }
  }

  return {
    seedColor,
    scheme,
    resolvedScheme,
    currentIcon,
    currentLabel,
    cycleScheme,
    setSeedColor,
  };
});
