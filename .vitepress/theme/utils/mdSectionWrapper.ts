import type MarkdownIt from "markdown-it";

/**
 * 将连续的标题块包裹为独立的 section（headline-block），便于样式与交互处理
 * @param mdit - MarkdownIt 实例
 */
export function sectionWrapper(mdit: MarkdownIt): void {
  mdit.core.ruler.before("inline", "group_sections", (state) => {
    const tokens = state.tokens;
    const newTokens: MarkdownIt.Token[] = [];
    let inSection = false;

    /** 创建 section 闭合 token */
    const createSectionCloseToken = (): MarkdownIt.Token =>
      new state.Token("section_wrapper_close", "section", -1);

    /** 创建带有 headline-block 类名的 section 开始 token */
    const createSectionOpenToken = (): MarkdownIt.Token => {
      const openToken = new state.Token("section_wrapper_open", "section", 1);
      openToken.attrSet("class", "headline-block");
      return openToken;
    };

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];

      if (token.type === "heading_open" && token.level === 0) {
        // 如果已经在 section 中，先关闭前一个 section
        if (inSection) {
          newTokens.push(createSectionCloseToken());
        }

        // 打开新的 section
        newTokens.push(createSectionOpenToken());

        newTokens.push(token);
        inSection = true;
      } else if (token.type === "heading_close") {
        newTokens.push(token);
      } else {
        // 其他 token 根据是否在 section 中决定是否添加
        newTokens.push(token);
      }
    }

    // 如果循环结束后仍在 section 中，关闭最后一个 section
    if (inSection) {
      newTokens.push(createSectionCloseToken());
    }

    state.tokens = newTokens;
  });
}
