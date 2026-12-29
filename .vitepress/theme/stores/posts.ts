import { computed, shallowRef } from "vue";
import { defineStore } from "pinia";
import { data as postsData } from "../data/posts.data";
import type { AdjacentPosts, PostData } from "../types/post";
import { normalizeRoutePath } from "../utils/navigation";

export type { AdjacentPosts, PostData };

/** 全局文章索引与查询仓库 */
export const usePostsStore = defineStore("posts", () => {
  /** 过滤掉站点/栏目索引页后的文章列表（按发布时间倒序） */
  const posts = shallowRef<readonly PostData[]>(postsData.filter((p) => !p.url.endsWith("/")));

  /** 按短链 ID 索引的 Map */
  const postsById = computed(() => {
    const map = new Map<string, PostData>();
    for (const post of posts.value) {
      map.set(post.id, post);
    }
    return map;
  });

  /** 按规范化路径索引的 Map */
  const postsByNormalizedUrl = computed(() => {
    const map = new Map<string, PostData>();
    for (const post of posts.value) {
      map.set(normalizeRoutePath(post.url), post);
    }
    return map;
  });

  /** 按规范化路径索引的列表下标 Map */
  const postIndexByNormalizedUrl = computed(() => {
    const map = new Map<string, number>();
    posts.value.forEach((post, index) => {
      map.set(normalizeRoutePath(post.url), index);
    });
    return map;
  });

  /** 最新 5 篇文章 */
  const latestPosts = computed(() => posts.value.slice(0, 5));

  /** 去重后的全部标签 */
  const allTags = computed(() => {
    const tagSet = new Set<string>();
    for (const post of posts.value) {
      for (const tag of post.tags) {
        tagSet.add(tag);
      }
    }
    return Array.from(tagSet);
  });

  /** 去重后的全部分类 */
  const allCategories = computed(() => {
    const catSet = new Set<string>();
    for (const post of posts.value) {
      for (const category of post.categories) {
        catSet.add(category);
      }
    }
    return Array.from(catSet);
  });

  /**
   * 按 URL 或站内路径查询文章（O(1)）
   * @param url - 目标文章路径或 URL
   * @returns 匹配的文章对象，未找到返回 `undefined`
   */
  function getPostByUrl(url: string): PostData | undefined {
    return postsByNormalizedUrl.value.get(normalizeRoutePath(url));
  }

  /**
   * 按短链哈希 ID 查询文章（O(1)）
   * @param id - 文章短链 ID
   * @returns 匹配的文章对象，未找到返回 `undefined`
   */
  function getPostById(id: string): PostData | undefined {
    return postsById.value.get(id);
  }

  /**
   * 查询指定路径文章的上下相邻文章（O(1)）
   * @param pathOrUrl - 当前文章路径或 URL
   * @returns 上一篇与下一篇文章引用
   */
  function getAdjacentPosts(pathOrUrl: string): AdjacentPosts {
    const index = postIndexByNormalizedUrl.value.get(normalizeRoutePath(pathOrUrl));
    if (index === undefined) {
      return { prev: null, next: null };
    }
    return {
      prev: index > 0 ? posts.value[index - 1] : null,
      next: index < posts.value.length - 1 ? posts.value[index + 1] : null,
    };
  }

  /**
   * 按标签筛选文章列表
   * @param tag - 目标标签名
   * @returns 包含该标签的文章列表
   */
  function getPostsByTag(tag: string): PostData[] {
    return posts.value.filter((post) => post.tags.includes(tag));
  }

  /**
   * 按分类筛选文章列表
   * @param category - 目标分类名
   * @returns 属于该分类的文章列表
   */
  function getPostsByCategory(category: string): PostData[] {
    return posts.value.filter((post) => post.categories.includes(category));
  }

  return {
    posts,
    latestPosts,
    allTags,
    allCategories,
    getPostByUrl,
    getPostById,
    getAdjacentPosts,
    getPostsByTag,
    getPostsByCategory,
  };
});
