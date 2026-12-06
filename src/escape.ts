import type { SafeAttrs, WrapperTagName } from "./types.js";

const DEFAULT_ALLOWED_TAGS = new Set<string>(["div", "section", "figure", "article", "aside"]);

/** HTML 文本节点转义，防止原始 HTML 标签或脚本注入 */
export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** HTML 属性值转义，严禁属性值逃逸 */
export function escapeAttr(value: string): string {
  return escapeHtml(value);
}

/**
 * 将结构化属性对象安全序列化为 HTML 属性串（前导空格方便拼接标签）：
 * - 拒绝所有 `on*` 内联事件处理器属性及包含空白/控制字符的非法属性名，彻底封堵事件注入；
 * - 布尔 true 渲染为无值属性，false / null / undefined 自动省略。
 */
export function renderAttrs(attrs: SafeAttrs): string {
  const parts: string[] = [];
  for (const [rawKey, rawVal] of Object.entries(attrs)) {
    if (rawVal === null || rawVal === undefined || rawVal === false) {
      continue;
    }
    const key = rawKey.trim();
    if (!/^[a-zA-Z_:][a-zA-Z0-9_.:-]*$/u.test(key)) {
      continue;
    }
    if (/^on/iu.test(key)) {
      continue;
    }
    if (rawVal === true) {
      parts.push(key);
      continue;
    }
    parts.push(`${key}="${escapeAttr(String(rawVal))}"`);
  }
  return parts.length > 0 ? ` ${parts.join(" ")}` : "";
}

/** 校验并解析外层包裹标签名，不在白名单内则统一回退 `'div'` */
export function resolveWrapperTag(
  requested: WrapperTagName | undefined,
  extraAllowed?: readonly string[],
): string {
  if (!requested) return "div";
  if (DEFAULT_ALLOWED_TAGS.has(requested) || extraAllowed?.includes(requested)) {
    return requested;
  }
  return "div";
}
