import type Token from "markdown-it/lib/token.mjs";

import type { CalloutVariant } from "./types.js";

/** 内置五类 GitHub / Obsidian 标准提示块变体映射 */
export const DEFAULT_CALLOUT_VARIANTS: Record<string, CalloutVariant> = {
  note: { type: "note", defaultTitle: "提示" },
  tip: { type: "tip", defaultTitle: "技巧" },
  important: { type: "important", defaultTitle: "重要" },
  warning: { type: "warning", defaultTitle: "警告" },
  caution: { type: "caution", defaultTitle: "注意" },
};

const CALLOUT_PREFIX_RE = /^\s*\[!([A-Za-z0-9_-]+)\](?:[ \t]+(.*))?$/u;

export interface AnalyzedCallout {
  type: string;
  title: string;
  variant: CalloutVariant;
}

/** 构建归一化小写索引的 Callout 变体查询表 */
export function buildCalloutVariantMap(
  customVariants?: Record<string, CalloutVariant>,
): Record<string, CalloutVariant> {
  const merged: Record<string, CalloutVariant> = { ...DEFAULT_CALLOUT_VARIANTS };
  if (customVariants) {
    for (const [key, variant] of Object.entries(customVariants)) {
      const normalizedType = (variant.type || key).trim().toLowerCase();
      merged[normalizedType] = {
        ...variant,
        type: normalizedType,
      };
    }
  }
  return merged;
}

/**
 * 在 Core 阶段检测引用块首段是否命中 `[!TYPE] 标题` 标记；
 * 若命中且开启 `extractTitleElement`，则从正文 inline token 安全剥离标记首行，由渲染器生成独立安全标题栏。
 */
export function analyzeCalloutTokens(
  tokens: readonly Token[],
  blockquoteOpenIdx: number,
  variantsMap: Record<string, CalloutVariant>,
  extractTitleElement: boolean,
): AnalyzedCallout | null {
  const firstPara = tokens[blockquoteOpenIdx + 1];
  const inlineTok = tokens[blockquoteOpenIdx + 2];
  if (!firstPara || firstPara.type !== "paragraph_open" || !inlineTok || inlineTok.type !== "inline") {
    return null;
  }

  const lines = inlineTok.content.split("\n");
  const firstLine = lines[0]!;
  const m = CALLOUT_PREFIX_RE.exec(firstLine);
  if (!m) {
    return null;
  }

  const rawType = m[1]!.toLowerCase();
  const variant = variantsMap[rawType];
  if (!variant) {
    return null;
  }

  const customTitle = (m[2] ?? "").trim();
  const title = customTitle || variant.defaultTitle;

  if (extractTitleElement) {
    inlineTok.content = lines.slice(1).join("\n");
  }

  return {
    type: rawType,
    title,
    variant,
  };
}
