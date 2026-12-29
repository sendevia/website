import type { MarkdownRenderer } from "vitepress";

/** Markdown 块级解析规则签名 */
type BlockRule = Parameters<MarkdownRenderer["block"]["ruler"]["before"]>[2];

/** 表格列文本对齐方向 */
type CellAlignment = "start" | "center" | "end";

/** 表格单元格解析结果 */
interface ParsedCell {
  /** 去除尾随属性声明后的单元格正文 */
  cleanedContent: string;
  /** 允许透传到 `th` / `td` 的合并属性 */
  attrs: Record<string, string>;
  /** 跨越列数（正整数） */
  colSpan: number;
  /** 跨越行数（正整数） */
  rowSpan: number;
}

/** 表格分组渲染参数 */
interface RenderRowsOptions {
  /** Markdown 渲染器实例 */
  md: MarkdownRenderer;
  /** 当前分组的原始行列表 */
  lines: string[];
  /** 单元格标签类型 */
  tag: "th" | "td";
  /** 各逻辑列对齐方式 */
  alignments: Array<CellAlignment | undefined>;
}

/** 匹配表格分隔行的正则 */
const SEPARATOR_LINE_RE = /^[|:\-\s]+$/;

/** 匹配单元格末尾 `{colspan=2 rowspan=3}` 属性块的正则 */
const CELL_ATTR_RE = /\{([^{}]+)\}\s*$/;

/** 匹配正整数值的正则 */
const POSITIVE_INT_RE = /^[1-9]\d*$/;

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
 * 从分隔行解析各逻辑列的文本对齐方式
 * @param separatorLine - Markdown 表格分隔行
 * @returns 按列索引排列的对齐方向数组
 */
function parseColumnAlignments(separatorLine: string): Array<CellAlignment | undefined> {
  return getCells(separatorLine).map((cell) => {
    const startsWithColon = cell.startsWith(":");
    const endsWithColon = cell.endsWith(":");
    if (startsWithColon && endsWithColon) return "center";
    if (endsWithColon) return "end";
    if (startsWithColon) return "start";
    return undefined;
  });
}

/**
 * 解析单元格末尾的 `colspan` / `rowspan` 属性声明
 * @param cellContent - 原始单元格文本
 * @returns 清理后的内容、属性映射与跨度数值
 */
function parseCellAttributes(cellContent: string): ParsedCell {
  const match = cellContent.match(CELL_ATTR_RE);
  const attrs: Record<string, string> = {};
  let colSpan = 1;
  let rowSpan = 1;
  if (!match) return { cleanedContent: cellContent, attrs, colSpan, rowSpan };

  const cleanedContent = cellContent.replace(CELL_ATTR_RE, "").trim();
  for (const part of match[1].split(/\s+/)) {
    const [key, value] = part.split("=");
    if ((key === "colspan" || key === "rowspan") && value && POSITIVE_INT_RE.test(value)) {
      const span = Number.parseInt(value, 10);
      attrs[key] = String(span);
      if (key === "colspan") colSpan = span;
      if (key === "rowspan") rowSpan = span;
    }
  }

  return { cleanedContent, attrs, colSpan, rowSpan };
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
 * 渲染表格分组（`thead` / `tbody`），通过网格占用集合跳过被 `colspan` / `rowspan` 覆盖的空白占位单元格
 * @param options - 分组渲染参数
 * @returns 分组内部 `<tr>...</tr>` HTML 片段
 */
function renderTableRows(options: RenderRowsOptions): string {
  const { md, lines, tag, alignments } = options;
  /** 已被前面单元格的 `colspan` / `rowspan` 占用的逻辑网格坐标集合 */
  const occupied = new Set<string>();
  let html = "";

  lines.forEach((line, rowIndex) => {
    let logicalCol = 0;
    html += "<tr>\n";

    for (const rawCell of getCells(line)) {
      const { cleanedContent, attrs, colSpan, rowSpan } = parseCellAttributes(rawCell);
      const isBlankPlaceholder = cleanedContent === "" && Object.keys(attrs).length === 0;
      const currentKey = `${rowIndex}:${logicalCol}`;

      // 跳过已被跨行/跨列合并覆盖的空白占位槽位，避免输出破坏网格语义的空标签
      if (isBlankPlaceholder && occupied.has(currentKey)) {
        logicalCol += 1;
        continue;
      }

      // 兼容省略占位竖线的紧凑写法，顺延至下一个未被占用的逻辑列
      while (occupied.has(`${rowIndex}:${logicalCol}`)) {
        logicalCol += 1;
      }

      for (let r = rowIndex; r < rowIndex + rowSpan; r++) {
        for (let c = logicalCol; c < logicalCol + colSpan; c++) {
          occupied.add(`${r}:${c}`);
        }
      }

      const alignment = alignments[logicalCol];
      if (alignment) {
        attrs["data-align"] = alignment;
      }

      const scopeAttr = tag === "th" ? ' scope="col"' : "";
      html += `<${tag}${scopeAttr}${serializeAttrs(attrs)}>${md.renderInline(cleanedContent)}</${tag}>\n`;
      logicalCol += 1;
    }

    html += "</tr>\n";
  });

  return html;
}

/**
 * 简易表格插件：包裹可键盘滚动容器并支持 `colspan` / `rowspan` 单元格属性与列对齐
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
    const alignments = hasSeparator ? parseColumnAlignments(lines[1]) : [];
    const headerLines = [lines[0]];
    const bodyLines = hasSeparator ? lines.slice(2) : lines.slice(1);

    let html =
      '<div class="table-wrapper" role="region" aria-label="数据表格" tabindex="0">\n<table>\n';
    html += "<thead>\n";
    html += renderTableRows({ md, lines: headerLines, tag: "th", alignments });
    html += "</thead>\n";

    if (bodyLines.length > 0) {
      html += "<tbody>\n";
      html += renderTableRows({ md, lines: bodyLines, tag: "td", alignments });
      html += "</tbody>\n";
    }

    html += "</table>\n</div>";
    return html;
  };
}
