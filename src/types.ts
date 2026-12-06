import type MarkdownIt from "markdown-it";
import type { Options as MarkdownItOptions } from "markdown-it";
import type { RenderRule } from "markdown-it/lib/renderer.mjs";
import type StateCore from "markdown-it/lib/rules_core/state_core.mjs";
import type Token from "markdown-it/lib/token.mjs";

/** 受控 DOM 属性值类型 */
export type SafeAttrValue = string | number | boolean | null | undefined;

/** 受控 DOM 属性映射 */
export type SafeAttrs = Record<string, SafeAttrValue>;

/** 外层包装容器允许使用的安全语义 HTML 标签白名单 */
export type WrapperTagName = "div" | "section" | "figure" | "article" | "aside";

/** 标签外框包装描述 */
export interface TagWrapperSpec {
  /** 外层元素标签名（默认为 'div'） */
  tag?: WrapperTagName;
  className?: string;
  attrs?: SafeAttrs;
}

/** 渲染自定义块与装饰插槽时提供的安全 HTML 辅助工具集 */
export interface StylerHelpers {
  escapeHtml: (text: string) => string;
  escapeAttr: (value: string) => string;
  renderAttrs: (attrs: SafeAttrs) => string;
  /** 委托前序规则或默认渲染器生成当前 Token 的基础 HTML */
  renderDefault: () => string;
}

/** 围栏头 info 字符串解析后的结构化参数 */
export interface FenceInfoMeta {
  /** 去除主语言名称后的原始参数字符串 */
  raw: string;
  /** 解析出的键值参数与布尔旗标 */
  flags: Record<string, string | true>;
}

/** 传递给自定义围栏规则的上下文对象 */
export interface FenceContext {
  /** 小写主语言标识（例如 'echarts'、'mermaid'、'sql'） */
  lang: string;
  /** 原始完整 info 字符串 */
  info: string;
  /** 围栏体纯文本源码 */
  content: string;
  /** 预解析的 info 参数元数据 */
  meta: FenceInfoMeta;
  /** 当前 `markdown-it` 围栏 Token */
  token: Token;
  /** 当前 Token 在列表中的索引 */
  idx: number;
  /** `markdown-it` render 时传入的环境变量 env */
  env: unknown;
}

/** 自定义围栏匹配谓词 */
export type FenceMatcher =
  | string
  | string[]
  | RegExp
  | ((ctx: FenceContext) => boolean);

/** `wrap` 模式包装返回的扩展配置（可在内部 `<pre>` 前后插入头部/尾部插槽） */
export interface FenceWrapResult {
  tag?: WrapperTagName;
  className?: string;
  attrs?: SafeAttrs;
  headerHtml?: string;
  footerHtml?: string;
}

/** 自定义围栏规则公共字段 */
export interface FenceRuleBase {
  /** 规则名称，用于注册表去重覆盖或注销 */
  name?: string;
  /** 匹配优先级（数值越大越优先，同优先级按注册先后生效，默认 0） */
  priority?: number;
  /** 匹配规则 */
  match: FenceMatcher;
}

/** 透传模式：完全交还前序已注册的 `markdown-it` 插件（如 markdown-echarts）处理 */
export interface PassthroughFenceRule extends FenceRuleBase {
  mode: "passthrough";
}

/** 包裹模式：先由 `prevRule` 输出原始内容，再加外层容器及受控头/尾部插槽 */
export interface WrapFenceRule extends FenceRuleBase {
  mode: "wrap";
  wrapper: TagWrapperSpec | ((ctx: FenceContext, helpers: StylerHelpers) => FenceWrapResult);
}

/** 自定义渲染模式：完全接管输出，可设计 mermaid / kpi-card 等任意自定义围栏；返回 null/undefined 时回退 prevRule */
export interface RenderFenceRule extends FenceRuleBase {
  mode: "render";
  /** 当 render 抛错时的处理策略：'fallback'（默认回退 prevRule）或 'throw' */
  onError?: "fallback" | "throw";
  render: (ctx: FenceContext, helpers: StylerHelpers) => string | null | undefined;
}

/** 具名围栏规则配置联合类型 */
export type FenceRuleConfig =
  | PassthroughFenceRule
  | WrapFenceRule
  | RenderFenceRule;

/**
 * 模块化自定义围栏扩展定义：
 * 使用者可将一整组自定义围栏（例如 mermaid 容器、kpi 卡片、Callout 变体）打包通过 `registry.use(ext)` 接入。
 */
export interface BlockStylerExtension {
  name: string;
  fences?: FenceRuleConfig[];
  calloutVariants?: Record<string, CalloutVariant>;
}

/** 标题级别（1～6） */
export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** 标题装饰钩子上下文 */
export interface HeadingContext {
  level: HeadingLevel;
  text: string;
  token: Token;
  env: unknown;
}

/** 标题增强规则配置 */
export interface HeadingRuleConfig {
  /** 仅匹配指定级别的标题；省略则匹配 1..6 全部 */
  levels?: HeadingLevel[];
  className?: string | ((ctx: HeadingContext) => string);
  attrs?: SafeAttrs | ((ctx: HeadingContext) => SafeAttrs);
  /** 自动为标题生成同文档唯一 id 属性 */
  slugify?: boolean | ((text: string, index: number) => string);
  /** 在标题文字前插入装饰 HTML */
  prependHtml?: (ctx: HeadingContext, helpers: StylerHelpers) => string;
  /** 在标题文字后插入装饰 HTML（如锚点链接） */
  appendHtml?: (ctx: HeadingContext, helpers: StylerHelpers) => string;
}

/** 表格列对齐 */
export type TableColumnAlign = "left" | "center" | "right";

/** Core 阶段预分析得到的整表结构元数据 */
export interface TableAnalysisMeta {
  rowCount: number;
  colCount: number;
  explicitAligns: (TableColumnAlign | null)[];
  resolvedAligns: TableColumnAlign[];
  numericColumns: boolean[];
}

/** 表格增强规则配置 */
export interface TableStylerConfig {
  /** 是否在 `<table>` 外包自适应滚动容器，默认 true */
  wrapContainer?: boolean | TagWrapperSpec | ((meta: TableAnalysisMeta) => TagWrapperSpec);
  /** 是否在 `<table>` 注入 `data-rows` / `data-cols`，默认 true */
  injectTableMetaAttrs?: boolean;
  /** 是否自动将无显式对齐且非 ID 列的纯数值列设为 right，默认 true */
  autoAlignNumericColumns?: boolean;
  /** 排除数值右对齐的表头正则（例如 ID、编号、年份） */
  idHeaderPattern?: RegExp;
  /** 纯数值单元格匹配正则 */
  numericCellPattern?: RegExp;
  /** 可选表格顶部元信息条 HTML 插槽 */
  headerHtml?: (meta: TableAnalysisMeta, helpers: StylerHelpers) => string;
}

/** Callout 提示块变体定义 */
export interface CalloutVariant {
  /** 类型键（大小写不敏感，统一规范为小写 data-callout） */
  type: string;
  /** 当源文档 `[!TYPE]` 后无自定义标题时展示的默认标题 */
  defaultTitle: string;
  className?: string;
}

/** 引用与 Callout 提示块增强配置 */
export interface BlockquoteStylerConfig {
  /** 是否启用 `[!TYPE]` 提示块识别，默认 true */
  enableCallouts?: boolean;
  /** 追加或覆盖默认 Callout 变体映射 */
  variants?: Record<string, CalloutVariant>;
  /** 普通引用的统一额外 className */
  defaultClassName?: string;
  /** Callout 容器的额外基础 className，默认 'md-bs-callout' */
  calloutClassName?: string;
  /** 是否将 `[!TYPE] 标题` 抽取为独立 `<div class="md-bs-callout-title">` 元素，默认 true */
  extractTitleElement?: boolean;
}

/** 通用基础 Token 样式钩子 */
export interface TokenStyleHook {
  className?: string;
  attrs?: SafeAttrs;
}

/** `markdown-block-styler` 插件总配置对象 */
export interface BlockStylerPluginOptions {
  headings?: HeadingRuleConfig | HeadingRuleConfig[];
  tables?: TableStylerConfig;
  blockquotes?: BlockquoteStylerConfig;
  fences?: FenceRuleConfig[];
  tokens?: Record<string, TokenStyleHook>;
  /** 允许外层容器使用的扩展安全标签白名单 */
  allowedWrapperTags?: WrapperTagName[];
}

/** 供下游 `sanitize-html` 消费的放行属性与标签白名单契约 */
export interface SanitizeAllowlist {
  allowedTags: readonly string[];
  allowedAttributes: Record<string, readonly string[]>;
}

/** 可独立构建、热组合、复用的块级渲染注册表实例 */
export interface BlockStylerRegistry {
  /** 注册或替换具名围栏规则 */
  registerFence: (rule: FenceRuleConfig) => BlockStylerRegistry;
  /** 按名称或索引注销具名围栏规则 */
  unregisterFence: (name: string) => boolean;
  /** 按优先级顺序获取当前所有具名围栏规则快照 */
  listFences: () => readonly FenceRuleConfig[];
  /** 挂载模块化自定义围栏/Callout 扩展包 */
  use: (extension: BlockStylerExtension) => BlockStylerRegistry;
  /** 克隆当前注册表并隔离后续修改 */
  clone: () => BlockStylerRegistry;
  /** 获取导出给插件挂载的标准配置快照 */
  toOptions: () => BlockStylerPluginOptions;
  /** 导出 `sanitize-html` 兼容清单 */
  getSanitizeAllowlist: () => SanitizeAllowlist;
}

export type MarkdownItRenderRule = RenderRule;
export type MarkdownItCoreState = StateCore;
export type MarkdownItInstance = MarkdownIt;
export type { MarkdownItOptions };
