---
title: 变更记录
type: changelog
status: active
updated: 2026-12-11
related:
  - "[[ROADMAP]]"
---

# CHANGELOG · @tidaltolabs/markdown-block-styler

## [0.9.2] - 2026-12-26

### 变更
- 随 `markdown-kit v0.9.2` 全 15 仓严格锁步对齐发布（对齐 `@tidaltolabs/markdown-echarts@0.9.2`，无功能行为变更）。

## [0.9.1] - 2026-12-26

### 变更
- 随 `markdown-kit v0.9.1` 全 15 仓严格锁步对齐发布（`devDependencies` 对齐 `@tidaltolabs/markdown-echarts@^0.9.1`，无功能行为变更）。

## [0.9.0] - 2026-12-23

### 变更
- 随 `markdown-kit v0.9.0` 全 15 仓严格锁步对齐发布；同步升级 `@tidaltolabs/markdown-echarts` 至 `^0.9.0`。

## [0.8.2] - 2026-12-19

### 变更
- 随 `markdown-kit v0.8.2` 全 14 仓严格锁步对齐发布。

## [0.8.1] - 2026-12-19

- 全 14 仓锁步对齐 `v0.8.1`（无功能行为变更）。

## [0.8.0] - 2026-12-19

### 变更
- 随 `markdown-kit v0.8.0` 全仓锁步升版发布，对齐 L0 依赖至 `0.8.0`。

## [0.7.4] - 2026-12-18

- 将 `.md-bs-callout` 与 4 类 `[data-callout="tip|important|warning|caution"]` 规则统一提权为 `(0,2,0)` / `(0,3,0)`，兼容 `div`/`blockquote` 且在 `mountStaticStyle` 共存时严格高于主题 `blockquote` 规则；
- 补齐 `"sideEffects": ["./styles/*.css"]`，对齐 `@tidaltolabs/markdown-echarts@^0.7.4` 并全生态锁步升版至 `0.7.4`。

## [0.7.3] - 2026-12-18

- 将 `a.md-bs-heading-anchor.md-bs-heading-anchor`、`.md-bs-table-wrap.md-bs-table-wrap table`（补充 `border: 0;`）与 `.md-bs-fence-wrap.md-bs-fence-wrap pre` 优先级提升至 `(0, 2, 1)` 并重生成 `BLOCK_STYLER_CSS`，确保与全部 `markdown-themes` 组合挂载时零级联覆盖；
- 对齐上游 `@tidaltolabs/markdown-echarts@^0.7.3` 并随 `markdown-kit` 全生态锁步升版至 `0.7.3`。

## [0.7.2] - 2026-12-17

- 新增纯 ESM 样式字符串常量 `BLOCK_STYLER_CSS`（同时由主入口 `.` 与子路径 `./styles` 导出），消除浏览器集成与单测中的 `?raw` 构建器耦合，同时 100% 兼容原有 `./styles.css`；
- 对齐上游 `@tidaltolabs/markdown-echarts@^0.7.2` 并随 `markdown-kit` 全生态锁步升版至 `0.7.2`。

## [0.7.1] - 2026-12-17

- 同步对齐上游 L0 `0.7.1` 依赖并随 `markdown-kit` 全生态锁步升版至 `0.7.1`。

## [0.7.0] - 2026-12-17

- 修复 `table_close` 钩子使用空占位 meta 导致动态 `wrapContainer` 开闭标签不一致的问题，并在 `createCodeBlockWrapRule` 新增 `copyButtonText` 与 `copyAriaLabel` 国际化配置。
- 对齐 L0 `0.7.0` 依赖并全生态锁步统一升版至 `0.7.0`。

## [0.6.0] - 2026-12-15

- 随 `markdown-kit` 全生态锁步统一升级版本号至 `0.6.0`，开发测试依赖同步对齐 `@tidaltolabs/markdown-echarts@^0.6.0`。

## [0.1.1] - 2026-12-11

### 维护
- 切换发布流水线至 GitHub Actions npm OIDC Trusted Publishing 溯源发布并完成版本验证。

## [0.1.0] - 2026-12-06

### 新增
- 发布 `@tidaltolabs/markdown-block-styler` 初始正式版，标准 `markdown-it` 同构插件（零运行时第三方依赖）
- **可扩展自定义围栏系统**：提供 `createBlockStylerRegistry()`、`defineFenceRule()`、`defineFenceExtension()`、`createPassthroughFenceRule()` 与 `createCodeBlockWrapRule()`，支持按优先级匹配的 `passthrough`（透传给 `markdown-echarts` 等插件）、`wrap`（包语义容器及复制/语言头部）、`render`（完全自定义输出及空返回/异常自动降级）
- **标题增强（`headings`）**：按级别过滤、注入动态类名/属性、安全唯一化 `slugify` 与装饰性前置/后置锚点插槽
- **表格增强（`tables`）**：自适应滚动外框、`data-rows`/`data-cols` 属性注入及排除 ID/编号/年份列后的纯数值列自动 `data-align="right"` 右对齐
- **引用与 Callout（`blockquotes`）**：原生识别 `[!NOTE]`、`[!TIP]`、`[!IMPORTANT]`、`[!WARNING]`、`[!CAUTION]` 及自定义 Callout 变体并提取安全转义标题栏
- **安全契约与样式**：导出 `BLOCK_STYLER_SANITIZE_ALLOWLIST` 与可选零依赖 CSS 变量层 `@tidaltolabs/markdown-block-styler/styles.css`
