export { BLOCK_STYLER_CSS } from "./generated/styles.js";
export { buildCalloutVariantMap, DEFAULT_CALLOUT_VARIANTS } from "./callout-analyzer.js";
export { escapeAttr, escapeHtml, renderAttrs, resolveWrapperTag } from "./escape.js";
export { parseFenceInfo } from "./info-parser.js";
export { markdownBlockStyler } from "./plugin.js";
export {
  BLOCK_STYLER_SANITIZE_ALLOWLIST,
  createBlockStylerRegistry,
  createCodeBlockWrapRule,
  createPassthroughFenceRule,
  defineFenceExtension,
  defineFenceRule,
} from "./registry.js";
export type {
  BlockquoteStylerConfig,
  BlockStylerExtension,
  BlockStylerPluginOptions,
  BlockStylerRegistry,
  CalloutVariant,
  FenceContext,
  FenceInfoMeta,
  FenceMatcher,
  FenceRuleBase,
  FenceRuleConfig,
  FenceWrapResult,
  HeadingContext,
  HeadingLevel,
  HeadingRuleConfig,
  PassthroughFenceRule,
  RenderFenceRule,
  SafeAttrs,
  SafeAttrValue,
  SanitizeAllowlist,
  StylerHelpers,
  TableAnalysisMeta,
  TableColumnAlign,
  TableStylerConfig,
  TagWrapperSpec,
  TokenStyleHook,
  WrapFenceRule,
  WrapperTagName,
} from "./types.js";
