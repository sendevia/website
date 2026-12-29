import {
  argbFromHex,
  Blend,
  DynamicScheme,
  Hct,
  hexFromArgb,
  Variant,
} from "@material/material-color-utilities";
import { isClient } from "./env";

/** 协调色基准定义 */
const HARMONIZED_SEEDS = [
  { name: "purple", argb: argbFromHex("#a020f0") },
  { name: "yellow", argb: argbFromHex("#ffd700") },
  { name: "green", argb: argbFromHex("#70c870") },
  { name: "blue", argb: argbFromHex("#4f84ff") },
  { name: "red", argb: argbFromHex("#f03f24") },
] as const;

/** 协调色生成的色调等级 */
const HARMONIZED_TONES = [10, 20, 30, 40, 80, 90, 95] as const;

/** 协调色板结果缓存上限 */
const CACHE_MAX = 50;

/** 种子色 → 协调色 CSS 规则缓存 */
const HARMONIZED_CACHE = new Map<string, string>();

/**
 * 基于种子色生成五组语义协调色 CSS 变量声明文本
 * @param seedHex - 十六进制种子色
 * @returns CSS 变量声明片段
 */
export function buildHarmonizedCss(seedHex: string): string {
  const normalized = seedHex.trim().toLowerCase();
  const cached = HARMONIZED_CACHE.get(normalized);
  if (cached) return cached;

  if (HARMONIZED_CACHE.size >= CACHE_MAX) {
    const oldestKey = HARMONIZED_CACHE.keys().next().value;
    if (oldestKey !== undefined) HARMONIZED_CACHE.delete(oldestKey);
  }

  const source = argbFromHex(normalized.startsWith("#") ? normalized : `#${normalized}`);
  const declarations: string[] = [];

  for (const { name, argb } of HARMONIZED_SEEDS) {
    const harmonized = Blend.harmonize(argb, source);
    const scheme = new DynamicScheme({
      sourceColorHct: Hct.fromInt(harmonized),
      variant: Variant.TONAL_SPOT,
      isDark: false,
      contrastLevel: 0,
      specVersion: "2025",
    });
    const palette = scheme.primaryPalette;
    for (const tone of HARMONIZED_TONES) {
      declarations.push(`--md-ref-palette-${name}${tone}:${hexFromArgb(palette.tone(tone))}`);
    }
  }

  const cssText = `:root{${declarations.join(";")}}`;
  HARMONIZED_CACHE.set(normalized, cssText);
  return cssText;
}

/**
 * 将与当前种子色协调的语义色变量注入文档头部
 * @param seedHex - 十六进制种子色
 */
export function injectHarmonizedPalette(seedHex: string): void {
  if (!isClient()) return;

  let styleEl = document.getElementById("via-harmonized-palette") as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = "via-harmonized-palette";
    document.head.appendChild(styleEl);
  }

  styleEl.textContent = buildHarmonizedCss(seedHex);
}
