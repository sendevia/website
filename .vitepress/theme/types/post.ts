/** 文章外部关联链接项 */
export interface PostExternalLink {
  /** 链接类型标识 */
  type: string;
  /** 链接展示文本 */
  label: string;
  /** 目标链接地址 */
  link: string;
}

/** 文章元数据与纯文本索引结构 */
export interface PostData {
  /** 由文章 URL 生成的短链哈希 ID */
  id: string;
  /** 文章站内路径 */
  url: string;
  /** 文章标题 */
  title: string;
  /** 文章简介 */
  description: string;
  /** 文章印象图 URL 列表 */
  impression?: string[];
  /** 发布时间戳（毫秒） */
  timestamp: number;
  /** 格式化后的发布日期文本 */
  date: string;
  /** 标签列表 */
  tags: string[];
  /** 分类列表 */
  categories: string[];
  /** 外部关联链接列表 */
  external_links?: PostExternalLink[];
  /** 剥离 Markdown 后的纯文本内容，用于全文搜索 */
  content: string;
  /** 是否为草稿 */
  draft?: boolean;
}

/** 当前文章的相邻文章导航项 */
export interface AdjacentPosts {
  /** 上一篇文章（列表中更靠前） */
  prev: PostData | null;
  /** 下一篇文章（列表中更靠后） */
  next: PostData | null;
}

/** 搜索命中文本上下文片段 */
export interface SearchSnippet {
  /** 匹配词前文 */
  before: string;
  /** 命中的关键词原文 */
  match: string;
  /** 匹配词后文 */
  after: string;
}

/** 全文搜索结果项 */
export interface SearchResult extends PostData {
  /** 命中的正文上下文片段，未命中正文时为 null */
  snippet: SearchSnippet | null;
}
