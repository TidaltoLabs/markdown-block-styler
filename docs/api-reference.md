# markdown-block-styler 完整 API 与参数参考

本文档列出 `@tidaltolabs/markdown-block-styler@0.1.1` 的核心插件函数、注册表构造器、全部规则配置项及安全/辅助函数。

---

## 1. 插件与注册表 (`plugin.ts`, `registry.ts`)

| 导出符号 | 精确签名 / 类型 | 说明 |
|---|---|---|
| `markdownBlockStyler` | `(md: MarkdownIt, options?: BlockStylerPluginOptions \| BlockStylerRegistry) => void` | `markdown-it` 插件入口（支持直接传静态配置或可复用动态注册表） |
| `createBlockStylerRegistry` | `(initial?: BlockStylerPluginOptions) => BlockStylerRegistry` | 返回支持 `.registerFence()` / `.unregisterFence()` / `.listFences()` / `.use()` / `.clone()` 的注册表 |
| `defineFenceRule` | `<T extends FenceRuleConfig>(rule: T) => T` | 强类型辅助声明单条围栏规则（`passthrough` \| `wrap` \| `render`） |
| `defineFenceExtension` | `(ext: BlockStylerExtension) => BlockStylerExtension` | 模块化组合一组围栏/Callout/Heading/Table 扩展包 |
| `createPassthroughFenceRule` | `(languages: string \| string[] \| RegExp, priority?: number, name?: string) => PassthroughFenceRule` | 快捷构建无损放行规则 |
| `createCodeBlockWrapRule` | `(options?: { match?: ...; priority?: number; name?: string; showCopyButton?: boolean; className?: string }) => WrapFenceRule` | 为普通高亮代码块包装顶部头部与复制触发按钮 |
| `BLOCK_STYLER_SANITIZE_ALLOWLIST` | `SanitizeAllowlist` | 预设容器标签与安全属性白名单（供 `sanitize-html` 合入） |

---

## 2. 块级增强规则配置 (`BlockStylerPluginOptions`)

- **`headings?: HeadingRuleConfig | HeadingRuleConfig[]`**：支持按层级配置自动生成 `id`（`slugify: true`）与 `prependHtml` / `appendHtml` 锚点插槽。
- **`tables?: TableStylerConfig`**：
  - `wrapContainer?: boolean | TagWrapperSpec | ((meta: TableAnalysisMeta) => TagWrapperSpec)`（默认 `true`）
  - `injectTableMetaAttrs?: boolean`（注入 `data-rows` / `data-cols`，默认 `true`）
  - `autoAlignNumericColumns?: boolean`（默认 `true`，配合 `idHeaderPattern` 排除 ID/年份列）
  - `headerHtml?: (meta: TableAnalysisMeta, helpers: StylerHelpers) => string`
- **`blockquotes?: BlockquoteStylerConfig`**：
  - `enableCallouts?: boolean`（默认 `true`，内置 `DEFAULT_CALLOUT_VARIANTS`：`note`, `tip`, `important`, `warning`, `caution` 等）
  - `calloutClassName?: string`（默认 `"md-bs-callout"`）、`extractTitleElement?: boolean`（默认 `true`）
- **`tokens?: Record<string, TokenStyleHook>`**：为任意原生 Token（如 `paragraph_open`, `blockquote_open`）追加 `className` 与安全属性。
- **`allowedWrapperTags?: WrapperTagName[]`**：允许的外层标签限制为 `"div" | "section" | "figure" | "article" | "aside"` 及其子集。

---

## 3. 安全转义与工具函数 (`escape.ts`, `callout-analyzer.ts`, `info-parser.ts`)

- `escapeHtml(text)`、`escapeAttr(value)`、`renderAttrs(attrs)`（自动拒绝危险 `on*=` 等不安全键）、`resolveWrapperTag(tag, allowed?)`
- `buildCalloutVariantMap`、`parseFenceInfo`
