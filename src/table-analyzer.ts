import type Token from "markdown-it/lib/token.mjs";

import type { TableAnalysisMeta, TableColumnAlign, TableStylerConfig } from "./types.js";

const DEFAULT_NUMERIC_CELL_RE = /^-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?%?$/u;
const DEFAULT_ID_HEADER_RE = /(?:(?<![a-z])id$|编号|工号|编码|年份|年度|月份|日期|phone|tel|code$)/iu;

function extractInlineText(token: Token): string {
  if (token.children && token.children.length > 0) {
    return token.children.map((ch) => extractInlineText(ch)).join("");
  }
  return token.content;
}

function readTokenAlign(token: Token): TableColumnAlign | null {
  const style = token.attrGet("style");
  if (!style) return null;
  if (style.includes("right")) return "right";
  if (style.includes("center")) return "center";
  return "left";
}

/**
 * 在 Core 规则阶段读取连续的表格 Token 块（`table_open` 到成对 `table_close`），
 * 统计行列数、显式对齐及数值列自动右对齐推算结果。
 */
export function analyzeTableTokens(
  tokens: readonly Token[],
  tableOpenIdx: number,
  config: TableStylerConfig = {},
): {
  closeIdx: number;
  meta: TableAnalysisMeta;
  headerCells: Token[];
  bodyRowsCells: Token[][];
} {
  const autoAlign = config.autoAlignNumericColumns ?? true;
  const numericRe = config.numericCellPattern ?? DEFAULT_NUMERIC_CELL_RE;
  const idHeaderRe = config.idHeaderPattern ?? DEFAULT_ID_HEADER_RE;

  const headersText: string[] = [];
  const headerCells: Token[] = [];
  const bodyRowsText: string[][] = [];
  const bodyRowsCells: Token[][] = [];

  let inHead = false;
  let inBody = false;
  let currentRowText: string[] = [];
  let currentRowCells: Token[] = [];
  let closeIdx = tableOpenIdx;

  for (let i = tableOpenIdx + 1; i < tokens.length; i += 1) {
    const tok = tokens[i]!;
    if (tok.type === "table_close") {
      closeIdx = i;
      break;
    }
    if (tok.type === "thead_open") {
      inHead = true;
    } else if (tok.type === "thead_close") {
      inHead = false;
    } else if (tok.type === "tbody_open") {
      inBody = true;
    } else if (tok.type === "tbody_close") {
      inBody = false;
    } else if (tok.type === "tr_open") {
      currentRowText = [];
      currentRowCells = [];
    } else if (tok.type === "tr_close") {
      if (inHead) {
        headersText.push(...currentRowText);
        headerCells.push(...currentRowCells);
      } else {
        bodyRowsText.push(currentRowText);
        bodyRowsCells.push(currentRowCells);
      }
    } else if (tok.type === "th_open" || tok.type === "td_open") {
      const inlineTok = tokens[i + 1]!;
      currentRowText.push(extractInlineText(inlineTok).trim());
      currentRowCells.push(tok);
    }
  }

  const colCount = headerCells.length;
  const rowCount = bodyRowsCells.length;
  const explicitAligns: (TableColumnAlign | null)[] = headerCells.map((cell) => readTokenAlign(cell));

  const numericColumns: boolean[] = Array.from({ length: colCount }, (_, colIdx) => {
    if (!autoAlign || rowCount === 0) return false;
    const header = headersText[colIdx]!;
    if (idHeaderRe.test(header)) return false;

    let sawNumeric = false;
    for (const row of bodyRowsText) {
      const text = row[colIdx]!;
      if (!text || text === "-" || text === "—") continue;
      if (!numericRe.test(text)) return false;
      sawNumeric = true;
    }
    return sawNumeric;
  });

  const resolvedAligns: TableColumnAlign[] = explicitAligns.map((explicit, colIdx) => {
    if (explicit !== null) return explicit;
    return numericColumns[colIdx] ? "right" : "left";
  });

  return {
    closeIdx,
    meta: {
      rowCount,
      colCount,
      explicitAligns,
      resolvedAligns,
      numericColumns,
    },
    headerCells,
    bodyRowsCells,
  };
}
