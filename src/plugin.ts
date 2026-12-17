import type MarkdownIt from "markdown-it";
import type { Options as MarkdownItOptions } from "markdown-it";
import type Renderer from "markdown-it/lib/renderer.mjs";
import type { RenderRule } from "markdown-it/lib/renderer.mjs";
import type StateCore from "markdown-it/lib/rules_core/state_core.mjs";
import type Token from "markdown-it/lib/token.mjs";

import {
  analyzeCalloutTokens,
  buildCalloutVariantMap,
  type AnalyzedCallout,
} from "./callout-analyzer.js";
import { escapeAttr, escapeHtml, renderAttrs, resolveWrapperTag } from "./escape.js";
import { parseFenceInfo } from "./info-parser.js";
import { sortFenceRules } from "./registry.js";
import { analyzeTableTokens } from "./table-analyzer.js";
import type {
  BlockStylerPluginOptions,
  BlockStylerRegistry,
  FenceContext,
  FenceRuleConfig,
  HeadingContext,
  HeadingLevel,
  HeadingRuleConfig,
  SafeAttrs,
  StylerHelpers,
  TableAnalysisMeta,
  TagWrapperSpec,
} from "./types.js";

const PRE_RULE_NAME = "markdown_block_styler_pre_inline";
const POST_RULE_NAME = "markdown_block_styler_post_inline";

interface StylerEnvState {
  tableMeta: WeakMap<Token, TableAnalysisMeta>;
  calloutMeta: WeakMap<Token, AnalyzedCallout>;
  headingMeta: WeakMap<Token, string>;
  slugCounts: Map<string, number>;
}

interface InstalledRulesSnapshot {
  config: BlockStylerPluginOptions;
}

const INSTANCE_STATE_KEY = Symbol.for("@tidaltolabs/markdown-block-styler/installed");

function isRegistry(
  input: BlockStylerPluginOptions | BlockStylerRegistry,
): input is BlockStylerRegistry {
  return typeof (input as BlockStylerRegistry).toOptions === "function";
}

function defaultRenderToken(
  tokens: Token[],
  idx: number,
  options: MarkdownItOptions,
  _env: unknown,
  self: Renderer,
): string {
  return self.renderToken(tokens, idx, options);
}

function getOrCreateEnvState(env: unknown): StylerEnvState {
  if (env && typeof env === "object") {
    const rec = env as Record<symbol, StylerEnvState | undefined>;
    let state = rec[INSTANCE_STATE_KEY];
    if (!state) {
      state = {
        tableMeta: new WeakMap(),
        calloutMeta: new WeakMap(),
        headingMeta: new WeakMap(),
        slugCounts: new Map(),
      };
      rec[INSTANCE_STATE_KEY] = state;
    }
    return state;
  }
  return {
    tableMeta: new WeakMap(),
    calloutMeta: new WeakMap(),
    headingMeta: new WeakMap(),
    slugCounts: new Map(),
  };
}

function createHelpers(renderDefault: () => string): StylerHelpers {
  return {
    escapeHtml,
    escapeAttr,
    renderAttrs,
    renderDefault,
  };
}

function extractInlineText(token: Token): string {
  if (token.children && token.children.length > 0) {
    return token.children.map((ch) => extractInlineText(ch)).join("");
  }
  return token.content;
}

function defaultSlugify(text: string): string {
  const base = text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_-]+/gu, "-")
    .replace(/^-+|-+$/gu, "");
  return base || "section";
}

function mergeClassAttr(token: Token, cls: string | undefined): void {
  if (!cls) return;
  const trimmed = cls.trim();
  if (!trimmed) return;
  token.attrJoin("class", trimmed);
}

function applySafeAttrs(token: Token, attrs: SafeAttrs | undefined): void {
  if (!attrs) return;
  for (const [key, val] of Object.entries(attrs)) {
    if (val === null || val === undefined || val === false || /^on/iu.test(key.trim())) {
      continue;
    }
    token.attrSet(key.trim(), val === true ? "" : String(val));
  }
}

function matchFenceRule(rule: FenceRuleConfig, ctx: FenceContext): boolean {
  const { match } = rule;
  if (typeof match === "string") {
    return ctx.lang === match.trim().toLowerCase();
  }
  if (Array.isArray(match)) {
    return match.some((item) => ctx.lang === item.trim().toLowerCase());
  }
  if (match instanceof RegExp) {
    match.lastIndex = 0;
    return match.test(ctx.lang);
  }
  return match(ctx);
}

function renderWrapperOpen(spec: TagWrapperSpec, extraAllowed?: readonly string[]): string {
  const tag = resolveWrapperTag(spec.tag, extraAllowed);
  const attrs: SafeAttrs = {
    ...spec.attrs,
  };
  if (spec.className) {
    attrs["class"] = spec.className;
  }
  return `<${tag}${renderAttrs(attrs)}>`;
}

function renderWrapperClose(spec: TagWrapperSpec, extraAllowed?: readonly string[]): string {
  const tag = resolveWrapperTag(spec.tag, extraAllowed);
  return `</${tag}>`;
}

/**
 * 为 `markdown-it` 实例挂载 `@tidaltolabs/markdown-block-styler` 插件：
 * - 严格保留并串联既有 `md.renderer.rules` 中的前序处理函数（`prevRule`），与 `markdown-echarts` 注册顺序无关；
 * - 对同实例重复调用 `md.use(markdownBlockStyler, nextConfig)` 自动更新活动配置而不叠套外壳；
 * - 全流程可在 `html: false` 下运行，内置标签白名单与属性/文本安全转义。
 */
export function markdownBlockStyler(
  md: MarkdownIt,
  optionsOrRegistry: BlockStylerPluginOptions | BlockStylerRegistry = {},
): void {
  const initialConfig = isRegistry(optionsOrRegistry)
    ? optionsOrRegistry.toOptions()
    : optionsOrRegistry;

  const mdRecord = md as unknown as Record<symbol, InstalledRulesSnapshot | undefined>;
  const existingSnapshot = mdRecord[INSTANCE_STATE_KEY];
  if (existingSnapshot) {
    existingSnapshot.config = initialConfig;
    return;
  }

  const snapshot: InstalledRulesSnapshot = { config: initialConfig };
  mdRecord[INSTANCE_STATE_KEY] = snapshot;

  // 1A. Core（block 阶段之后、inline 解析之前）：识别 Callout 并直接裁剪首行 [!TYPE] 标记，交由后续 inline 阶段自然解析正文
  md.core.ruler.after("block", PRE_RULE_NAME, (state: StateCore) => {
    const cfg = snapshot.config;
    const calloutCfg = cfg.blockquotes;
    const enableCallouts = calloutCfg?.enableCallouts ?? true;
    if (!calloutCfg || !enableCallouts) return;

    const envState = getOrCreateEnvState(state.env);
    const extractCalloutTitle = calloutCfg.extractTitleElement ?? true;
    const calloutVariants = buildCalloutVariantMap(calloutCfg.variants);

    for (let i = 0; i < state.tokens.length; i += 1) {
      const tok = state.tokens[i]!;
      if (tok.type === "blockquote_open") {
        const analyzed = analyzeCalloutTokens(
          state.tokens,
          i,
          calloutVariants,
          extractCalloutTitle,
        );
        if (analyzed) {
          envState.calloutMeta.set(tok, analyzed);
        }
      }
    }
  });

  // 1B. Core（inline 阶段之后）：基于已解析的行内子 Token 提取纯文本标题 slug 与表格数值列对齐分析
  md.core.ruler.after("inline", POST_RULE_NAME, (state: StateCore) => {
    const cfg = snapshot.config;
    const envState = getOrCreateEnvState(state.env);
    const tokens = state.tokens;

    const headingRules: HeadingRuleConfig[] = cfg.headings
      ? Array.isArray(cfg.headings)
        ? cfg.headings
        : [cfg.headings]
      : [];

    for (let i = 0; i < tokens.length; i += 1) {
      const tok = tokens[i]!;

      if (cfg.tables && tok.type === "table_open") {
        const analyzed = analyzeTableTokens(tokens, i, cfg.tables);
        envState.tableMeta.set(tok, analyzed.meta);
        if (cfg.tables.injectTableMetaAttrs ?? true) {
          tok.attrSet("data-rows", String(analyzed.meta.rowCount));
          tok.attrSet("data-cols", String(analyzed.meta.colCount));
        }
        const applyAlign = (cells: Token[]) => {
          cells.forEach((cell, colIdx) => {
            cell.attrSet("data-align", analyzed.meta.resolvedAligns[colIdx]!);
          });
        };
        applyAlign(analyzed.headerCells);
        analyzed.bodyRowsCells.forEach(applyAlign);
        continue;
      }

      if (headingRules.length > 0 && tok.type === "heading_open") {
        const level = Number.parseInt(tok.tag.slice(1), 10) as HeadingLevel;
        const inlineTok = tokens[i + 1]!;
        const headingText = extractInlineText(inlineTok);
        envState.headingMeta.set(tok, headingText);
        const hCtx: HeadingContext = { level, text: headingText, token: tok, env: state.env };

        for (const rule of headingRules) {
          if (rule.levels && !rule.levels.includes(level)) continue;
          tok.attrSet("data-heading-level", String(level));
          const cls = typeof rule.className === "function" ? rule.className(hCtx) : rule.className;
          mergeClassAttr(tok, cls);
          const attrs = typeof rule.attrs === "function" ? rule.attrs(hCtx) : rule.attrs;
          applySafeAttrs(tok, attrs);

          if (rule.slugify && !tok.attrGet("id")) {
            const rawSlug =
              typeof rule.slugify === "function"
                ? rule.slugify(headingText, envState.slugCounts.size)
                : defaultSlugify(headingText);
            const seenCount = envState.slugCounts.get(rawSlug) ?? 0;
            envState.slugCounts.set(rawSlug, seenCount + 1);
            const uniqueSlug = seenCount === 0 ? rawSlug : `${rawSlug}-${seenCount}`;
            tok.attrSet("id", uniqueSlug);
          }
        }
      }
    }
  });

  // 2. 包装通用基础 Token（hr / bullet_list / ordered_list 等）与保留 prevRule
  const prevOpenHandlers = new Map<string, RenderRule>();
  const wrapSimpleRule = (
    ruleKey: string,
    getSpec: (
      cfg: BlockStylerPluginOptions,
      tokens: Token[],
      idx: number,
      env: unknown,
      prev: RenderRule,
      self: Renderer,
      options: MarkdownItOptions,
    ) => string | null,
  ) => {
    const prev = md.renderer.rules[ruleKey] ?? defaultRenderToken;
    prevOpenHandlers.set(ruleKey, prev);
    md.renderer.rules[ruleKey] = (tokens, idx, options, env, self) => {
      const custom = getSpec(snapshot.config, tokens, idx, env, prev, self, options);
      return custom !== null ? custom : prev(tokens, idx, options, env, self);
    };
  };

  // 2.1 heading_open / heading_close
  const prevHeadingOpen = md.renderer.rules.heading_open ?? defaultRenderToken;
  const prevHeadingClose = md.renderer.rules.heading_close ?? defaultRenderToken;

  md.renderer.rules.heading_open = (tokens, idx, options, env, self) => {
    const base = prevHeadingOpen(tokens, idx, options, env, self);
    const rulesConfig = snapshot.config.headings;
    if (!rulesConfig) return base;
    const ruleList = Array.isArray(rulesConfig) ? rulesConfig : [rulesConfig];
    const tok = tokens[idx]!;
    const level = Number.parseInt(tok.tag.slice(1), 10) as HeadingLevel;
    const text = getOrCreateEnvState(env).headingMeta.get(tok) ?? "";
    const ctx: HeadingContext = { level, text, token: tok, env };
    const helpers = createHelpers(() => prevHeadingOpen(tokens, idx, options, env, self));
    let prepend = "";
    for (const r of ruleList) {
      if (r.levels && !r.levels.includes(level)) continue;
      if (r.prependHtml) prepend += r.prependHtml(ctx, helpers);
    }
    return `${base}${prepend}`;
  };

  md.renderer.rules.heading_close = (tokens, idx, options, env, self) => {
    const base = prevHeadingClose(tokens, idx, options, env, self);
    const rulesConfig = snapshot.config.headings;
    if (!rulesConfig) return base;
    const ruleList = Array.isArray(rulesConfig) ? rulesConfig : [rulesConfig];
    const openTok = tokens[idx - 2]!;
    const closeTok = tokens[idx]!;
    const level = Number.parseInt(closeTok.tag.slice(1), 10) as HeadingLevel;
    const text = getOrCreateEnvState(env).headingMeta.get(openTok) ?? "";
    const ctx: HeadingContext = { level, text, token: closeTok, env };
    const helpers = createHelpers(() => prevHeadingClose(tokens, idx, options, env, self));
    let append = "";
    for (const r of ruleList) {
      if (r.levels && !r.levels.includes(level)) continue;
      if (r.appendHtml) append += r.appendHtml(ctx, helpers);
    }
    return `${append}${base}`;
  };

  // 2.2 table_open / table_close
  const prevTableOpen = md.renderer.rules.table_open ?? defaultRenderToken;
  const prevTableClose = md.renderer.rules.table_close ?? defaultRenderToken;
  const EMPTY_TABLE_META: TableAnalysisMeta = {
    rowCount: 0,
    colCount: 0,
    explicitAligns: [],
    resolvedAligns: [],
    numericColumns: [],
  };

  const resolveTableWrapper = (
    tCfg: NonNullable<BlockStylerPluginOptions["tables"]>,
    meta: TableAnalysisMeta,
  ): TagWrapperSpec | null => {
    const wrap = tCfg.wrapContainer ?? true;
    if (wrap === false) return null;
    if (wrap === true) return { tag: "div", className: "md-bs-table-wrap" };
    return typeof wrap === "function" ? wrap(meta) : wrap;
  };

  md.renderer.rules.table_open = (tokens, idx, options, env, self) => {
    const base = prevTableOpen(tokens, idx, options, env, self);
    const tCfg = snapshot.config.tables;
    if (!tCfg) return base;
    const tok = tokens[idx]!;
    const meta = getOrCreateEnvState(env).tableMeta.get(tok) ?? EMPTY_TABLE_META;
    const wrapper = resolveTableWrapper(tCfg, meta);
    const header = tCfg.headerHtml
      ? tCfg.headerHtml(meta, createHelpers(() => prevTableOpen(tokens, idx, options, env, self)))
      : "";
    if (!wrapper) return `${header}${base}`;
    return `${renderWrapperOpen(wrapper, snapshot.config.allowedWrapperTags)}${header}${base}`;
  };

  md.renderer.rules.table_close = (tokens, idx, options, env, self) => {
    const base = prevTableClose(tokens, idx, options, env, self);
    const tCfg = snapshot.config.tables;
    if (!tCfg) return base;
    const envState = getOrCreateEnvState(env);
    const closeLevel = tokens[idx]!.level;
    let meta: TableAnalysisMeta = EMPTY_TABLE_META;
    for (let j = idx - 1; j >= 0; j -= 1) {
      const candidate = tokens[j]!;
      if (candidate.type === "table_open" && candidate.level === closeLevel) {
        meta = envState.tableMeta.get(candidate) ?? EMPTY_TABLE_META;
        break;
      }
    }
    const wrapper = resolveTableWrapper(tCfg, meta);
    if (!wrapper) return base;
    return `${base}${renderWrapperClose(wrapper, snapshot.config.allowedWrapperTags)}`;
  };

  // 2.3 blockquote_open / blockquote_close（支持 Callout 转换）
  const prevQuoteOpen = md.renderer.rules.blockquote_open ?? defaultRenderToken;
  const prevQuoteClose = md.renderer.rules.blockquote_close ?? defaultRenderToken;

  md.renderer.rules.blockquote_open = (tokens, idx, options, env, self) => {
    const qCfg = snapshot.config.blockquotes;
    const tok = tokens[idx]!;
    if (!qCfg) return prevQuoteOpen(tokens, idx, options, env, self);

    const callout = getOrCreateEnvState(env).calloutMeta.get(tok);
    if (!callout) {
      mergeClassAttr(tok, qCfg.defaultClassName);
      return prevQuoteOpen(tokens, idx, options, env, self);
    }

    const baseCls = qCfg.calloutClassName ?? "md-bs-callout";
    const attrs: SafeAttrs = {
      class: [baseCls, callout.variant.className].filter(Boolean).join(" "),
      "data-callout": callout.type,
    };
    const extractTitle = qCfg.extractTitleElement ?? true;
    const titleHtml = extractTitle
      ? `<div class="md-bs-callout-title">${escapeHtml(callout.title)}</div>`
      : "";
    return `<div${renderAttrs(attrs)}>${titleHtml}`;
  };

  md.renderer.rules.blockquote_close = (tokens, idx, options, env, self) => {
    const qCfg = snapshot.config.blockquotes;
    if (!qCfg) return prevQuoteClose(tokens, idx, options, env, self);
    // 向后回溯成对 blockquote_open（按嵌套 level 匹配）
    const closeLevel = tokens[idx]!.level;
    for (let j = idx - 1; j >= 0; j -= 1) {
      const candidate = tokens[j]!;
      if (candidate.type === "blockquote_open" && candidate.level === closeLevel) {
        if (getOrCreateEnvState(env).calloutMeta.has(candidate)) {
          return "</div>";
        }
        break;
      }
    }
    return prevQuoteClose(tokens, idx, options, env, self);
  };

  // 2.4 fence 具名围栏路由器（严格保留 prevRule，按 priority 首条命中）
  const prevFence = md.renderer.rules.fence ?? defaultRenderToken;

  md.renderer.rules.fence = (tokens, idx, options, env, self) => {
    const fenceRules = snapshot.config.fences;
    if (!fenceRules || fenceRules.length === 0) {
      return prevFence(tokens, idx, options, env, self);
    }

    const token = tokens[idx]!;
    const parsed = parseFenceInfo(token.info);
    const ctx: FenceContext = {
      lang: parsed.lang,
      info: parsed.info,
      content: token.content,
      meta: parsed.meta,
      token,
      idx,
      env,
    };
    const renderDefault = () => prevFence(tokens, idx, options, env, self);
    const helpers = createHelpers(renderDefault);

    const ordered = sortFenceRules(fenceRules);
    for (const rule of ordered) {
      if (!matchFenceRule(rule, ctx)) continue;

      if (rule.mode === "passthrough") {
        return renderDefault();
      }

      if (rule.mode === "wrap") {
        const inner = renderDefault();
        const wrapResult =
          typeof rule.wrapper === "function" ? rule.wrapper(ctx, helpers) : rule.wrapper;
        const spec: TagWrapperSpec = {
          ...(wrapResult.tag !== undefined ? { tag: wrapResult.tag } : {}),
          ...(wrapResult.className !== undefined ? { className: wrapResult.className } : {}),
          ...(wrapResult.attrs !== undefined ? { attrs: wrapResult.attrs } : {}),
        };
        const headerHtml = "headerHtml" in wrapResult && wrapResult.headerHtml ? wrapResult.headerHtml : "";
        const footerHtml = "footerHtml" in wrapResult && wrapResult.footerHtml ? wrapResult.footerHtml : "";
        return (
          `${renderWrapperOpen(spec, snapshot.config.allowedWrapperTags)}` +
          `${headerHtml}${inner}${footerHtml}` +
          `${renderWrapperClose(spec, snapshot.config.allowedWrapperTags)}`
        );
      }

      // mode === "render"
      try {
        const customHtml = rule.render(ctx, helpers);
        if (customHtml !== null && customHtml !== undefined) {
          return customHtml;
        }
        return renderDefault();
      } catch (err) {
        if (rule.onError === "throw") {
          throw err;
        }
        return renderDefault();
      }
    }

    return renderDefault();
  };

  // 2.5 其他通用基础块级 Token 样式与属性钩子（如 hr / bullet_list_open / ordered_list_open）
  for (const hookKey of ["hr", "bullet_list_open", "ordered_list_open"]) {
    wrapSimpleRule(hookKey, (cfg, tokens, idx, env, prev, self, options) => {
      const hook = cfg.tokens?.[hookKey];
      if (!hook) return null;
      const tok = tokens[idx]!;
      mergeClassAttr(tok, hook.className);
      applySafeAttrs(tok, hook.attrs);
      return prev(tokens, idx, options, env, self);
    });
  }
}
