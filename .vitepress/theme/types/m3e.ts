/** `m3e-dialog` 元素控制句柄 */
export type M3eDialogHandle = HTMLElement & {
  /** 打开对话框 */
  show(): void;
  /** 关闭对话框 */
  hide(): void;
};

/** `m3e-carousel` 元素控制句柄 */
export type M3eCarouselHandle = HTMLElement & {
  /** 当前选中项索引 */
  selectedIndex: number;
  /** 切换至指定索引项 */
  moveTo(index: number): void;
};

/** `m3e-carousel` 切换事件的 `detail` 载荷 */
export interface M3eCarouselChangeDetail {
  /** 切换后的项索引 */
  index: number;
}

/** `m3e-paginator` 分页变更事件的 `detail` 载荷 */
export interface M3ePaginatorPageDetail {
  /** 当前页码（从 0 开始） */
  pageIndex: number;
  /** 每页条数或 `"all"` */
  pageSize: number | "all";
  /** 数据总条数 */
  length: number;
}

/** 具备字符串 `value` 属性的 `m3e-*` 输入元素 */
export type M3eValueInputElement = HTMLElement & {
  /** 当前输入值 */
  value?: string;
};
