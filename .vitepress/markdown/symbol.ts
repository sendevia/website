import type { MarkdownRenderer } from "vitepress";

/**
 * 解析 `%icon_name%` 或 `%icon_name:size%` 语法并渲染为 `<m3e-icon>`
 * @param md - VitePress Markdown 渲染实例
 */
export function symbol(md: MarkdownRenderer): void {
  md.inline.ruler.before("emphasis", "material_symbol", (state, silent) => {
    const max = state.posMax;
    const start = state.pos;

    // 检查起始字符是否为 '%'（ASCII 0x25）
    if (state.src.charCodeAt(start) !== 0x25) return false;

    let pos = start + 1;
    let found = false;

    while (pos < max) {
      const ch = state.src.charCodeAt(pos);
      // 不允许空格或换行，避免误匹配普通百分号文本
      if (ch === 0x20 || ch === 0x0a) break;
      if (ch === 0x25) {
        found = true;
        break;
      }
      pos++;
    }

    if (!found || pos === start + 1) return false;

    if (!silent) {
      const content = state.src.slice(start + 1, pos);
      const [iconName, size] = content.split(":");
      const token = state.push("html_inline", "", 0);
      const styleAttr = size ? ` style="--m3e-icon-size: ${size}"` : "";

      token.content = `<m3e-icon class="inline-symbol" name="${iconName}"${styleAttr}></m3e-icon>`;
    }

    state.pos = pos + 1;
    return true;
  });
}
