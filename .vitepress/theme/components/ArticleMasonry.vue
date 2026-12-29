<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useBreakpoints, useSorted } from "@vueuse/core";
import { useData, useRouter } from "vitepress";
import { usePostStore, type PostData } from "../stores/posts";

/** 分页器事件明细类型 */
interface PaginatorPageDetail {
  pageIndex: number;
  pageSize: number | "all";
  length: number;
}

interface Props {
  /** 预设分类筛选 */
  presetCategory?: string;
  /** 是否显示工具栏 */
  showToolbar?: boolean;
  /** 是否启用分页 */
  showPagination?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  presetCategory: "",
  showToolbar: true,
  showPagination: true,
});

const postsStore = usePostStore();
const { theme } = useData();
const router = useRouter();

/** 可选每页数量 */
const PAGE_SIZE_OPTIONS = [20, 40, 60, 100] as const;

/** 设置弹窗引用 */
const settingsDialogEl = ref<(HTMLElement & { show: () => void; hide: () => void }) | null>(null);
/** 选中的分类（空字符串表示全部） */
const selectedCategory = ref(props.presetCategory);
/** 选中的标签（多选） */
const selectedTags = ref<string[]>([]);
/** 排序字段 */
const sortField = ref<"date" | "title">("date");
/** 排序方向 */
const sortOrder = ref<"desc" | "asc">("desc");
/** 每页展示数量 */
const pageSize = ref<number>(20);
/** 当前页码（1-based） */
const currentPage = ref(1);

watch(sortField, (field) => {
  sortOrder.value = field === "title" ? "asc" : "desc";
});

watch(
  [pageSize, selectedCategory, selectedTags, sortField, sortOrder],
  () => {
    currentPage.value = 1;
  },
  { deep: true },
);

/** 响应式瀑布流列数断点 */
const breakpoints = useBreakpoints({
  mobile: 600,
  tablet: 840,
  desktop: 1200,
  large: 1600,
});

/** 当前屏幕宽度对应的瀑布流列数 */
const columnCount = computed(() => {
  if (breakpoints.greaterOrEqual("large").value) return 4;
  if (breakpoints.greaterOrEqual("tablet").value) return 3;
  if (breakpoints.greaterOrEqual("mobile").value) return 2;
  return 1;
});

/** 经过分类与标签筛选后的文章列表 */
const filteredRawList = computed(() => {
  let posts = [...(postsStore.posts || [])];
  if (selectedCategory.value) {
    posts = posts.filter((post) => post.categories.includes(selectedCategory.value));
  }
  if (selectedTags.value.length > 0) {
    posts = posts.filter((post) => selectedTags.value.every((tag) => post.tags.includes(tag)));
  }
  return posts;
});

/** 当前分类范围下可用的标签集合 */
const currentCategoryTags = computed(() => {
  if (!selectedCategory.value) return postsStore.allTags;
  const tagSet = new Set<string>();
  for (const post of postsStore.posts) {
    if (post.categories.includes(selectedCategory.value)) {
      for (const tag of post.tags) {
        tagSet.add(tag);
      }
    }
  }
  return Array.from(tagSet);
});

/** 是否已通过外部属性锁定分类 */
const hasPresetCategory = computed(() => props.presetCategory !== "");

/** 当前启用的筛选条件总数 */
const activeFilterCount = computed(() => {
  let count = selectedTags.value.length;
  if (!hasPresetCategory.value && selectedCategory.value) count += 1;
  return count;
});

/** 排序后的文章列表 */
const sortedArticlesList = useSorted(filteredRawList, (a, b) => {
  const comparison =
    sortField.value === "date"
      ? new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      : String(a.title).localeCompare(String(b.title));
  return sortOrder.value === "asc" ? comparison : -comparison;
});

/** 当前页展示的文章切片 */
const displayArticles = computed(() => {
  if (!props.showPagination) return sortedArticlesList.value;
  const start = (currentPage.value - 1) * pageSize.value;
  return sortedArticlesList.value.slice(start, start + pageSize.value);
});

/** 按列分配后的瀑布流文章分组 */
const masonryGroups = computed(() => {
  const count = columnCount.value;
  const groups: PostData[][] = Array.from({ length: count }, () => []);
  displayArticles.value.forEach((item, index) => {
    groups[index % count].push(item);
  });
  return groups;
});

/**
 * 计算卡片的视觉序号（用于交错入场动画延迟）
 * @param colIndex - 列索引
 * @param rowIndex - 行索引
 */
function getLogicIndex(colIndex: number, rowIndex: number): number {
  return rowIndex * columnCount.value + colIndex;
}

/**
 * 获取文章封面图数组，缺省回退站点默认印象图
 * @param item - 文章数据
 */
function getArticleImage(item: PostData): string[] {
  if (item.impression?.length) return item.impression;
  return theme.value?.defaultImpression ? [theme.value.defaultImpression] : [];
}

/**
 * 判断文章是否包含可下载外部资源
 * @param item - 文章数据
 */
function hasDownloadableContent(item: PostData): boolean {
  return (
    Array.isArray(item.external_links) &&
    item.external_links.some((link) => link.type === "download")
  );
}

/** 打开列表设置弹窗 */
function openSettings(): void {
  settingsDialogEl.value?.show();
}

/** 关闭列表设置弹窗 */
function closeSettings(): void {
  settingsDialogEl.value?.hide();
}

/**
 * 切换分类筛选（单选）
 * @param category - 分类名
 */
function toggleCategory(category: string): void {
  selectedCategory.value = selectedCategory.value === category ? "" : category;
  selectedTags.value = [];
}

/**
 * 切换标签筛选（多选）
 * @param tag - 标签名
 */
function toggleTag(tag: string): void {
  const index = selectedTags.value.indexOf(tag);
  if (index > -1) {
    selectedTags.value.splice(index, 1);
  } else {
    selectedTags.value.push(tag);
  }
}

/** 清除全部筛选条件 */
function clearAllFilters(): void {
  if (!hasPresetCategory.value) {
    selectedCategory.value = "";
  }
  selectedTags.value = [];
}

/**
 * 响应 `m3e-paginator` 的分页事件
 * @param event - 自定义分页事件
 */
function handlePageChange(event: Event): void {
  const detail = (event as CustomEvent<PaginatorPageDetail>).detail;
  if (!detail) return;
  if (typeof detail.pageSize === "number") {
    pageSize.value = detail.pageSize;
  }
  currentPage.value = detail.pageIndex + 1;
  if (typeof window !== "undefined") {
    const container = document.querySelector<HTMLElement>(".content-flow");
    if (container) {
      container.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }
}

/**
 * 处理卡片点击，站内链接走 VitePress SPA 路由
 * @param event - 点击事件
 * @param url - 目标文章地址
 */
function handleCardClick(event: MouseEvent, url: string): void {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
    return;
  }
  event.preventDefault();
  void router.go(url);
}
</script>

<template>
  <section class="ArticleMasonry" aria-label="文章列表">
    <ClientOnly>
      <div v-if="props.showToolbar" class="toolbar">
        <m3e-button variant="tonal" size="small" @click="openSettings">
          <m3e-icon slot="icon" name="page_info"></m3e-icon>
          列表设置{{ activeFilterCount > 0 ? ` (${activeFilterCount})` : "" }}
        </m3e-button>

        <m3e-chip-set v-if="activeFilterCount > 0" class="active-filters">
          <m3e-input-chip
            v-if="!hasPresetCategory && selectedCategory"
            removable
            @remove="selectedCategory = ''"
          >
            <m3e-icon slot="icon" name="category"></m3e-icon>
            {{ selectedCategory }}
          </m3e-input-chip>
          <m3e-input-chip v-for="tag in selectedTags" :key="tag" removable @remove="toggleTag(tag)">
            <m3e-icon slot="icon" name="tag"></m3e-icon>
            {{ tag }}
          </m3e-input-chip>
        </m3e-chip-set>

        <m3e-dialog ref="settingsDialogEl" class="settings-dialog" dismissible>
          <span slot="header">列表设置</span>

          <div class="settings-body">
            <div class="section">
              <p class="section-title">排序</p>
              <div class="option-row">
                <m3e-button-group variant="connected" size="small">
                  <m3e-button
                    :variant="sortField === 'date' ? 'filled' : 'tonal'"
                    @click="sortField = 'date'"
                  >
                    <m3e-icon slot="icon" name="acute"></m3e-icon>
                    时间
                  </m3e-button>
                  <m3e-button
                    :variant="sortField === 'title' ? 'filled' : 'tonal'"
                    @click="sortField = 'title'"
                  >
                    <m3e-icon slot="icon" name="match_case"></m3e-icon>
                    标题
                  </m3e-button>
                </m3e-button-group>

                <m3e-button
                  variant="outlined"
                  size="small"
                  @click="sortOrder = sortOrder === 'asc' ? 'desc' : 'asc'"
                >
                  <m3e-icon
                    slot="icon"
                    :name="sortOrder === 'asc' ? 'arrow_upward' : 'arrow_downward'"
                  ></m3e-icon>
                  {{ sortOrder === "asc" ? "正序" : "倒序" }}
                </m3e-button>
              </div>
            </div>

            <div class="section">
              <p class="section-title">每页显示</p>
              <m3e-button-group variant="connected" size="small">
                <m3e-button
                  v-for="opt in PAGE_SIZE_OPTIONS"
                  :key="opt"
                  :variant="pageSize === opt ? 'filled' : 'tonal'"
                  @click="pageSize = opt"
                >
                  {{ opt }}
                </m3e-button>
              </m3e-button-group>
            </div>

            <div v-if="!hasPresetCategory && postsStore.allCategories.length > 0" class="section">
              <div class="section-header">
                <p class="section-title">分类</p>
                <m3e-button
                  v-if="selectedCategory"
                  variant="text"
                  size="extra-small"
                  @click="selectedCategory = ''"
                >
                  清除
                </m3e-button>
              </div>
              <m3e-filter-chip-set>
                <m3e-filter-chip
                  v-for="cat in postsStore.allCategories"
                  :key="cat"
                  :value="cat"
                  :selected="selectedCategory === cat"
                  @click.prevent="toggleCategory(cat)"
                >
                  {{ cat }}
                </m3e-filter-chip>
              </m3e-filter-chip-set>
            </div>

            <div v-if="currentCategoryTags.length > 0" class="section">
              <div class="section-header">
                <p class="section-title">标签</p>
                <m3e-button
                  v-if="selectedTags.length > 0"
                  variant="text"
                  size="extra-small"
                  @click="selectedTags = []"
                >
                  清除
                </m3e-button>
              </div>
              <m3e-filter-chip-set multi>
                <m3e-filter-chip
                  v-for="tag in currentCategoryTags"
                  :key="tag"
                  :value="tag"
                  :selected="selectedTags.includes(tag)"
                  @click.prevent="toggleTag(tag)"
                >
                  {{ tag }}
                </m3e-filter-chip>
              </m3e-filter-chip-set>
            </div>
          </div>

          <div slot="actions">
            <m3e-button v-if="activeFilterCount > 0" variant="text" @click="clearAllFilters">
              重置筛选
            </m3e-button>
            <m3e-button variant="filled" @click="closeSettings">完成</m3e-button>
          </div>
        </m3e-dialog>
      </div>

      <div class="masonry-wrapper">
        <div v-if="displayArticles.length === 0" class="empty-state" role="status">
          <m3e-icon class="empty-icon" name="filter_list_off"></m3e-icon>
          <p class="empty-label">没有找到匹配的文章</p>
        </div>

        <div v-for="(column, colIndex) in masonryGroups" :key="colIndex" class="masonry-column">
          <m3e-card
            v-for="(item, rowIndex) in column"
            :key="item.id"
            variant="outlined"
            actionable
            :href="item.url"
            class="article-card"
            :style="{ '--delay': getLogicIndex(colIndex, rowIndex) }"
            @click="handleCardClick($event, item.url)"
          >
            <div class="card-media">
              <div class="tips-container">
                <span v-if="item.draft" class="tip draft">草稿</span>
                <span v-if="item.date" class="tip date">{{ item.date }}发布</span>
                <span v-if="hasDownloadableContent(item)" class="tip download">可下载资源</span>
              </div>
              <div v-if="getArticleImage(item).length > 0" class="image-container">
                <img
                  v-for="(imgUrl, imgIndex) in getArticleImage(item).slice(0, 2)"
                  :key="imgIndex"
                  :src="imgUrl"
                  :alt="`${item.title} 封面 ${imgIndex + 1}`"
                  loading="lazy"
                />
              </div>
            </div>

            <div class="card-body">
              <h2 class="card-title">{{ item.title }}</h2>
              <p v-if="item.description" class="card-desc">{{ item.description }}</p>
            </div>
          </m3e-card>
          <m3e-card
            v-if="column.length === 0 && displayArticles.length > 0"
            variant="outlined"
            class="placeholder-card"
            :style="{ '--delay': colIndex }"
            aria-hidden="true"
          ></m3e-card>
        </div>
      </div>

      <div
        v-if="props.showPagination && sortedArticlesList.length > pageSize"
        class="page-navigator"
      >
        <m3e-paginator
          :length="sortedArticlesList.length"
          :page-index="currentPage - 1"
          :page-size="pageSize"
          page-sizes="20,40,60,100"
          items-per-page-label="每页显示"
          first-page-label="第一页"
          previous-page-label="上一页"
          next-page-label="下一页"
          last-page-label="最后一页"
          show-first-last-buttons
          @page="handlePageChange"
        ></m3e-paginator>
      </div>
    </ClientOnly>
  </section>
</template>

<style lang="scss" scoped>
@use "../styles/components/ArticleMasonry";
</style>
