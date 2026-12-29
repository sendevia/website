import type { MarkdownRenderer } from "vitepress";

/** Markdown 块级解析规则签名 */
type BlockRule = Parameters<MarkdownRenderer["block"]["ruler"]["before"]>[2];

/** 表格单元格解析结果 */
interface ParsedCell {
  /** 去除尾随属性声明后的单元格正文 */
  cleanedContent: string;
  /** 允许透传到 `th` / `td` 的合并属性 */
  attrs: Record<string, string>;
}

/** 匹配表格分隔行的正则 */
const SEPARATOR_LINE_RE = /^[|:\-\s]+$/;

/** 匹配单元格末尾 `{colspan=2 rowspan=3}` 属性块的正则 */
const CELL_ATTR_RE = /\{([^{}]+)\}\s*$/;

/**
 * 将表格行按 `|` 拆分为去空白后的单元格文本数组
 * @param line - 单行表格文本
 * @returns 清理首尾装饰竖线后的单元格列表
 */
function getCells(line: string): string[] {
  const cells = line.split("|");
  if (cells.length > 0 && cells[0].trim() === "") cells.shift();
  if (cells.length > 0 && cells[cells.length - 1].trim() === "") cells.pop();
  return cells.map((cell) => cell.trim());
}

/**
 * 解析单元格末尾的 `colspan` / `rowspan` 属性声明
 * @param cellContent - 原始单元格文本
 * @returns 清理后的内容与属性映射
 */
function parseCellAttributes(cellContent: string): ParsedCell {
  const match = cellContent.match(CELL_ATTR_RE);
  const attrs: Record<string, string> = {};
  if (!match) return { cleanedContent: cellContent, attrs };

  const cleanedContent = cellContent.replace(CELL_ATTR_RE, "").trim();
  for (const part of match[1].split(/\s+/)) {
    const [key, value] = part.split("=");
    if (key === "colspan" || key === "rowspan") {
      attrs[key] = value || "1";
    }
  }

  return { cleanedContent, attrs };
}

/**
 * 将属性映射序列化为 HTML 属性片段
 * @param attrs - 属性键值对
 * @returns 带前导空格的属性字符串
 */
function serializeAttrs(attrs: Record<string, string>): string {
  return Object.entries(attrs)
    .map(([key, value]) => ` ${key}="${value}"`)
    .join("");
}

/**
 * 简易表格插件：包裹可键盘滚动容器并支持 `colspan` / `rowspan` 单元格属性
 * @param md - VitePress Markdown 渲染实例
 */
export function table(md: MarkdownRenderer): void {
  md.disable("table");

  /** 解析包含 `|` 分隔符的连续表格块 */
  const tableBlock: BlockRule = (state, startLine, endLine, silent) => {
    let nextLine = startLine;
    let lineText = state.getLines(nextLine, nextLine + 1, 0, false).trim();
    if (!lineText.includes("|")) return false;

    const rows: string[] = [];
    while (nextLine < endLine) {
      lineText = state.getLines(nextLine, nextLine + 1, 0, false).trim();
      if (!lineText.includes("|") && lineText !== "") break;
      if (lineText !== "") rows.push(lineText);
      nextLine++;
    }

    if (rows.length < 1) return false;
    if (silent) return true;

    const token = state.push("simple_table", "table", 0);
    token.map = [startLine, nextLine];
    token.content = rows.join("\n");

    state.line = nextLine;
    return true;
  };

  md.block.ruler.before("paragraph", "simple_table", tableBlock);

  md.renderer.rules.simple_table = (tokens, idx) => {
    const lines = tokens[idx].content.split("\n").filter((line) => line.trim() !== "");
    if (lines.length === 0) return "";

    const hasSeparator =
      lines.length > 1 && SEPARATOR_LINE_RE.test(lines[1]) && lines[1].includes("-");
    const headerLines = [lines[0]];
    const bodyLines = hasSeparator ? lines.slice(2) : lines.slice(1);

    let html =
      '<div class="table-wrapper" role="region" aria-label="数据表格" tabindex="0">\n<table>\n';

    html += "<thead>\n";
    for (const line of headerLines) {
      html += "<tr>\n";
      for (const cell of getCells(line)) {
        const { cleanedContent, attrs } = parseCellAttributes(cell);
        html += `<th scope="col"${serializeAttrs(attrs)}>${md.renderInline(cleanedContent)}</th>\n`;
      }
      html += "</tr>\n";
    }
    html += "</thead>\n";

    if (bodyLines.length > 0) {
      html += "<tbody>\n";
      for (const line of bodyLines) {
        html += "<tr>\n";
        for (const cell of getCells(line)) {
          const { cleanedContent, attrs } = parseCellAttributes(cell);
          html += `<td${serializeAttrs(attrs)}>${md.renderInline(cleanedContent)}</td>\n`;
        }
        html += "</tr>\n";
      }
      html += "</tbody>\n";
    }

    html += "</table>\n</div>";
    return html;
  };
}
