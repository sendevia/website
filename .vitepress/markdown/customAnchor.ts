import type { MarkdownRenderer } from "vitepress";

/** 标题锚点插件配置项 */
export interface AnchorOptions {
  /** 需要生成锚点的标题层级，例如 `[1, 2, 3]` 代表 h1–h3 */
  levels?: number[];
  /** 锚点按钮显示的 Material Symbols 图标名 */
  symbol?: string;
  /** 锚点元素附加的 CSS 类名 */
  class?: string;
}

/**
 * 为指定层级的标题生成行内锚点与 `AnchorLink` 复制组件
 * @param md - VitePress Markdown 渲染实例
 * @param options - 锚点配置项
 */
export function anchor(md: MarkdownRenderer, options: AnchorOptions = {}): void {
  const { levels = [1, 2, 3, 4, 5, 6], symbol = "link", class: className = "AnchorLink" } = options;

  md.core.ruler.push("add_anchor_links", (state) => {
    const tokens = state.tokens;

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      if (token.type !== "heading_close") continue;

      const level = Number.parseInt(token.tag.slice(1), 10);
      if (!levels.includes(level)) continue;

      const headingOpenToken = tokens[i - 2];
      const inlineToken = tokens[i - 1];
      const idAttr = headingOpenToken?.attrGet("id");
      if (!idAttr) continue;

      // 移除 VitePress 默认添加的 header-anchor 链接，避免重复锚点
      if (inlineToken?.children) {
        let anchorStartIndex = -1;
        let anchorEndIndex = -1;

        for (let j = 0; j < inlineToken.children.length; j++) {
          const child = inlineToken.children[j];
          if (child.type === "link_open" && child.attrGet("class")?.includes("header-anchor")) {
            anchorStartIndex = j;
          }
          if (anchorStartIndex !== -1 && child.type === "link_close") {
            anchorEndIndex = j;
            break;
          }
        }

        if (anchorStartIndex !== -1 && anchorEndIndex !== -1) {
          inlineToken.children.splice(anchorStartIndex, anchorEndIndex - anchorStartIndex + 1);
        }

        const inlineAnchor = new state.Token("html_inline", "", 0);
        inlineAnchor.content = `<a href="#${idAttr}" class="${className} inline" aria-label="跳转到此标题"></a>`;
        inlineToken.children.push(inlineAnchor);
      }

      const anchorToken = new state.Token("html_block", "", 0);
      anchorToken.content = `<AnchorLink href="#${idAttr}" symbol="${symbol}" class="${className} normal" />`;
      tokens.splice(i + 1, 0, anchorToken);
      i++;
    }
  });
}
