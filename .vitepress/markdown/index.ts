import type { MarkdownRenderer } from "vitepress";
import { align } from "@mdit/plugin-align";
import { footnote } from "@mdit/plugin-footnote";
import { imgMark } from "@mdit/plugin-img-mark";
import { tab } from "@mdit/plugin-tab";
import { tasklist } from "@mdit/plugin-tasklist";

import { anchor, type AnchorOptions } from "./customAnchor.ts";
import { sectionWrapper } from "./sectionWrapper.ts";
import { symbol } from "./symbol.ts";
import { table } from "./table.ts";

export { align, anchor, footnote, imgMark, sectionWrapper, symbol, tab, table, tasklist };
export type { AnchorOptions };

/**
 * 统一注册站点构建期使用的全部 Markdown 插件
 * @param md - VitePress Markdown 渲染实例
 */
export function registerMarkdownPlugins(md: MarkdownRenderer): void {
  md.use(align);
  md.use(anchor, { levels: [1, 2, 3, 4] });
  md.use(footnote);
  md.use(imgMark);
  md.use(sectionWrapper);
  md.use(symbol);
  md.use(tab, { name: "tabs" });
  md.use(table);
  md.use(tasklist, { label: true });
}
