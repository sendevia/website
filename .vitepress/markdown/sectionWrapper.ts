import type { MarkdownRenderer } from "vitepress";

/** Markdown token 元素类型 */
type MarkdownToken = ReturnType<MarkdownRenderer["parse"]>[number];

/**
 * 将顶层标题及其后续内容包裹为独立的 `<section class="headline-block">`
 * @param md - VitePress Markdown 渲染实例
 */
export function sectionWrapper(md: MarkdownRenderer): void {
  md.core.ruler.before("inline", "group_sections", (state) => {
    const tokens = state.tokens;
    const newTokens: MarkdownToken[] = [];
    let inSection = false;

    /** 创建 section 闭合 token */
    const createSectionCloseToken = (): MarkdownToken =>
      new state.Token("section_wrapper_close", "section", -1);

    /** 创建带有 `headline-block` 类名的 section 开始 token */
    const createSectionOpenToken = (): MarkdownToken => {
      const openToken = new state.Token("section_wrapper_open", "section", 1);
      openToken.attrSet("class", "headline-block");
      return openToken;
    };

    for (const token of tokens) {
      if (token.type === "heading_open" && token.level === 0) {
        if (inSection) {
          newTokens.push(createSectionCloseToken());
        }
        newTokens.push(createSectionOpenToken());
        inSection = true;
      }
      newTokens.push(token);
    }

    if (inSection) {
      newTokens.push(createSectionCloseToken());
    }

    state.tokens = newTokens;
  });
}
