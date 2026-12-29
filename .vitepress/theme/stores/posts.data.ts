/**
 * 文章数据获取
 * 生成文章 ID，格式化头部数据
 */

import { createContentLoader, type ContentData } from "vitepress";
import { formatDate } from "../utils/date.ts";
import { stripMarkdown } from "../utils/search.ts";

export interface PostData {
  id: string;
  url: string;
  title: string;
  description: string;
  impression?: string[];
  timestamp: number;
  date: string;
  tags: string[];
  categories: string[];
  external_links?: Array<{
    type: string;
    label: string;
    link: string;
  }>;
  /** 剥离 markdown 后的纯文本内容，用于全文搜索 */
  content: string;
  draft?: boolean;
}

declare const data: PostData[];
export { data };

const generateHashId = (str: string): string => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
};

const formatDateTimestamp = (rawDate: string | number | Date): { timestamp: number } => {
  const d = new Date(rawDate || 0);
  if (isNaN(d.getTime())) return { timestamp: 0 };
  return { timestamp: d.getTime() };
};

const toArray = (val: unknown): string[] => {
  if (Array.isArray(val)) return val.map(String);
  return val ? [String(val)] : [];
};

/**
 * 从 markdown 源内容中提取第一个 h1 标题
 * @param src markdown 原始内容
 * @returns 标题文本，未找到返回空字符串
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
    const posts = raw.map(({ url, frontmatter, src }) => {
      const { timestamp } = formatDateTimestamp(frontmatter.date);

      return {
        id: generateHashId(url),
        url,
        title: frontmatter.title || extractTitleFromSrc(src),
        description: frontmatter.description || "",
        impression: toArray(frontmatter.impression),
        timestamp,
        date: formatDate(frontmatter.date, { locale: "zh-CN" }),
        tags: toArray(frontmatter.tags),
        categories: toArray(frontmatter.categories),
        external_links: frontmatter.external_links,
        content: stripMarkdown(src || ""),
        draft: frontmatter.draft || false,
      };
    });

    // 在开发模式下显示所有文章（包括草稿），在生产模式下过滤掉草稿
    const isDev = process.env.NODE_ENV === "development";
    const filteredPosts = isDev
      ? posts // 开发模式：显示所有文章
      : posts.filter((post) => !post.draft); // 生产模式：过滤掉草稿

    return filteredPosts.sort((a, b) => b.timestamp - a.timestamp);
  },
});
