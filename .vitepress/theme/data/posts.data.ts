import { createContentLoader, type ContentData } from "vitepress";
import type { PostData } from "../types/post.ts";
import { formatDate } from "../utils/date.ts";
import { stripMarkdown } from "../utils/search.ts";

/** VitePress 构建期生成的文章数据数组 */
declare const data: PostData[];
export { data };

/**
 * 基于字符串生成确定性的 36 进制短哈希 ID
 * @param str - 输入字符串（通常为文章 URL）
 * @returns 短链哈希 ID
 */
function generateHashId(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

/**
 * 将日期值转换为毫秒时间戳，非法日期回退为 `0`
 * @param rawDate - 原始日期值
 * @returns 毫秒时间戳
 */
function parseTimestamp(rawDate: string | number | Date | undefined): number {
  const parsed = new Date(rawDate || 0);
  return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
}

/**
 * 将 frontmatter 字段统一归一化为字符串数组
 * @param val - 原始字段值
 * @returns 字符串数组
 */
function toArray(val: unknown): string[] {
  if (Array.isArray(val)) return val.map(String);
  return val ? [String(val)] : [];
}

/**
 * 从 Markdown 源内容中提取首个一级标题
 * @param src - Markdown 原始内容
 * @returns 标题文本，未找到时返回空字符串
 */
function extractTitleFromSrc(src?: string): string {
  if (!src) return "";
  const match = src.match(/^#\s+(.+)$/m);
  return match?.[1]?.trim() ?? "";
}

export default createContentLoader("./posts/**/*.md", {
  includeSrc: true,
  excerpt: true,
  transform(raw: ContentData[]): PostData[] {
    const posts = raw.map(({ url, frontmatter, src }): PostData => {
      return {
        id: generateHashId(url),
        url,
        title: frontmatter.title || extractTitleFromSrc(src),
        description: frontmatter.description || "",
        impression: toArray(frontmatter.impression),
        timestamp: parseTimestamp(frontmatter.date),
        date: formatDate(frontmatter.date, { locale: "zh-CN" }),
        tags: toArray(frontmatter.tags),
        categories: toArray(frontmatter.categories),
        external_links: frontmatter.external_links,
        content: stripMarkdown(src || ""),
        draft: frontmatter.draft || false,
      };
    });

    // 开发模式展示全部文章（含草稿），生产构建自动过滤草稿
    const isDev = process.env.NODE_ENV === "development";
    const filteredPosts = isDev ? posts : posts.filter((post) => !post.draft);

    return filteredPosts.toSorted((a, b) => b.timestamp - a.timestamp);
  },
});
